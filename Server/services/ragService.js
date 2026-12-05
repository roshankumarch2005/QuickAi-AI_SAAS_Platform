import crypto from "crypto";
import OpenAI from "openai";
import { PDFParse } from "pdf-parse";
import sql from "../config/db.js";

const AI = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

const GEN_MODEL = "gemini-3.1-flash-lite";
const EMBED_MODEL = "gemini-embedding-001";
const EMBED_DIM = 768;
const MAX_CHUNKS_PER_DOC = 240;

let schemaReadyPromise = null;

export async function ensureRagSchema() {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await sql`CREATE EXTENSION IF NOT EXISTS vector`;
      await sql`
        CREATE TABLE IF NOT EXISTS rag_documents (
          id SERIAL PRIMARY KEY,
          user_id TEXT NOT NULL,
          title TEXT NOT NULL,
          file_hash TEXT NOT NULL,
          page_count INTEGER NOT NULL DEFAULT 1,
          chunk_count INTEGER NOT NULL DEFAULT 0,
          char_count INTEGER NOT NULL DEFAULT 0,
          embedding_model TEXT NOT NULL DEFAULT 'gemini-embedding-001',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (user_id, file_hash)
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS rag_chunks (
          id SERIAL PRIMARY KEY,
          doc_id INTEGER NOT NULL REFERENCES rag_documents(id) ON DELETE CASCADE,
          user_id TEXT NOT NULL,
          page_number INTEGER NOT NULL DEFAULT 1,
          chunk_index INTEGER NOT NULL DEFAULT 0,
          content TEXT NOT NULL,
          token_est INTEGER NOT NULL DEFAULT 0,
          embedding vector(768) NOT NULL,
          tsv tsvector GENERATED ALWAYS AS (to_tsvector('english', content)) STORED
        )
      `;
      await sql`CREATE INDEX IF NOT EXISTS idx_rag_chunks_user_doc ON rag_chunks (user_id, doc_id)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_rag_chunks_tsv ON rag_chunks USING GIN (tsv)`;
      await sql`CREATE INDEX IF NOT EXISTS idx_rag_chunks_vec ON rag_chunks USING hnsw (embedding vector_cosine_ops)`;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

export async function extractPdfPagesFromBuffer(buffer) {
  let parser;
  try {
    parser = new PDFParse({ data: buffer });
    const parsed = await parser.getText();
    const rawPages = Array.isArray(parsed?.pages) ? parsed.pages : [];
    const pages = rawPages
      .map((p) => ({
        pageNumber: Number(p.num) || 1,
        text: (p.text || "").replace(/\s+\n/g, "\n").replace(/[ \t]+/g, " ").trim(),
      }))
      .filter((p) => p.text.length > 0);

    const fullText = pages.map((p) => p.text).join("\n\n").trim();
    return {
      pages,
      totalPages: Number(parsed?.total) || pages.length || 1,
      fullText,
    };
  } finally {
    if (parser) {
      try {
        await parser.destroy();
      } catch {
        // Ignore teardown noise
      }
    }
  }
}

export function chunkPdfPages(
  pages,
  { targetChars = 1400, overlapChars = 220 } = {},
) {
  const chunks = [];
  let globalIndex = 0;

  for (const page of pages) {
    const text = page.text;
    let cursor = 0;

    while (cursor < text.length && chunks.length < MAX_CHUNKS_PER_DOC) {
      let end = Math.min(text.length, cursor + targetChars);

      // Prefer breaking on sentence or paragraph boundary when possible
      if (end < text.length) {
        const slice = text.slice(cursor, end);
        const lastPara = slice.lastIndexOf("\n");
        const lastPeriod = slice.lastIndexOf(". ");
        const breakAt = Math.max(lastPara, lastPeriod + 1);
        if (breakAt > targetChars * 0.55) {
          end = cursor + breakAt;
        }
      }

      const piece = text.slice(cursor, end).trim();
      if (piece.length >= 25) {
        chunks.push({
          pageNumber: page.pageNumber,
          chunkIndex: globalIndex++,
          content: piece,
          tokenEst: Math.ceil(piece.length / 4),
        });
      }

      if (end >= text.length) break;
      const nextCursor = end - overlapChars;
      cursor = nextCursor > cursor ? nextCursor : end;
    }

    if (chunks.length >= MAX_CHUNKS_PER_DOC) break;
  }

  return chunks;
}

function toPgVectorLiteral(values) {
  return `[${values.map((v) => Number(v).toFixed(6)).join(",")}]`;
}

async function embedBatch(texts, taskType = "RETRIEVAL_DOCUMENT") {
  const results = [];
  const batchSize = 50;

  for (let i = 0; i < texts.length; i += batchSize) {
    const slice = texts.slice(i, i + batchSize);
    const body = {
      requests: slice.map((t) => ({
        model: `models/${EMBED_MODEL}`,
        content: { parts: [{ text: t }] },
        taskType,
        outputDimensionality: EMBED_DIM,
      })),
    };

    let res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${EMBED_MODEL}:batchEmbedContents?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );

    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 1200));
      res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${EMBED_MODEL}:batchEmbedContents?key=${process.env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
    }

    const data = await res.json();
    if (!res.ok || !Array.isArray(data?.embeddings)) {
      throw new Error(
        data?.error?.message || `Embedding API failed (${res.status})`,
      );
    }

    for (const item of data.embeddings) {
      results.push(item.values);
    }
  }

  return results;
}

export async function embedSingleQuery(queryText) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${EMBED_MODEL}:embedContent?key=${process.env.GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: `models/${EMBED_MODEL}`,
        content: { parts: [{ text: queryText }] },
        taskType: "RETRIEVAL_QUERY",
        outputDimensionality: EMBED_DIM,
      }),
    },
  );
  const data = await res.json();
  if (!res.ok || !Array.isArray(data?.embedding?.values)) {
    throw new Error(
      data?.error?.message || `Query embedding failed (${res.status})`,
    );
  }
  return data.embedding.values;
}

export async function indexPdfBufferForUser({ userId, title, buffer }) {
  await ensureRagSchema();

  const fileHash = crypto.createHash("sha256").update(buffer).digest("hex");
  const [existing] = await sql`
    SELECT id, title, page_count, chunk_count, char_count, embedding_model, created_at
    FROM rag_documents
    WHERE user_id = ${userId} AND file_hash = ${fileHash}
  `;

  const { pages, totalPages, fullText } = await extractPdfPagesFromBuffer(buffer);
  if (!fullText) {
    throw new Error("Could not extract selectable text from this PDF.");
  }

  if (existing) {
    return {
      document: existing,
      deduplicated: true,
      fullText,
      pages,
    };
  }

  const chunks = chunkPdfPages(pages);
  if (!chunks.length) {
    throw new Error("PDF did not contain enough text to index.");
  }

  const startEmbed = Date.now();
  const vectors = await embedBatch(
    chunks.map((c) => c.content),
    "RETRIEVAL_DOCUMENT",
  );
  const embedMs = Date.now() - startEmbed;

  const [docRow] = await sql`
    INSERT INTO rag_documents (user_id, title, file_hash, page_count, chunk_count, char_count, embedding_model)
    VALUES (${userId}, ${title}, ${fileHash}, ${totalPages}, ${chunks.length}, ${fullText.length}, ${EMBED_MODEL})
    RETURNING id, title, page_count, chunk_count, char_count, embedding_model, created_at
  `;

  for (let i = 0; i < chunks.length; i += 25) {
    const batch = chunks.slice(i, i + 25);
    await Promise.all(
      batch.map((c, idx) => {
        const vecLiteral = toPgVectorLiteral(vectors[i + idx]);
        return sql`
          INSERT INTO rag_chunks (doc_id, user_id, page_number, chunk_index, content, token_est, embedding)
          VALUES (${docRow.id}, ${userId}, ${c.pageNumber}, ${c.chunkIndex}, ${c.content}, ${c.tokenEst}, ${vecLiteral}::vector)
        `;
      }),
    );
  }

  return {
    document: docRow,
    deduplicated: false,
    embedMs,
    fullText,
    pages,
  };
}

export async function listRagDocumentsForUser(userId) {
  await ensureRagSchema();
  return sql`
    SELECT id, title, page_count, chunk_count, char_count, embedding_model, created_at
    FROM rag_documents
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
  `;
}

export async function deleteRagDocumentForUser({ userId, docId }) {
  await ensureRagSchema();
  const [deleted] = await sql`
    DELETE FROM rag_documents
    WHERE id = ${docId} AND user_id = ${userId}
    RETURNING id
  `;
  return Boolean(deleted);
}

export async function rewriteFollowUpQuery(question, history = []) {
  if (!Array.isArray(history) || history.length === 0) {
    return question.trim();
  }
  const recent = history
    .slice(-4)
    .map((h) => `Q: ${h.q}\nA: ${(h.a || "").slice(0, 260)}`)
    .join("\n\n");

  try {
    const res = await AI.chat.completions.create({
      model: GEN_MODEL,
      messages: [
        {
          role: "system",
          content:
            "Rewrite the latest follow-up question into a standalone search query using context from prior turns. Output ONLY the rewritten query text, max 25 words.",
        },
        {
          role: "user",
          content: `Conversation:\n${recent}\n\nFollow-up question: ${question}`,
        },
      ],
      temperature: 0.1,
      max_tokens: 70,
    });
    return (res.choices[0]?.message?.content || question).trim();
  } catch {
    return question.trim();
  }
}

function buildSparseOrQuery(queryText) {
  const words = (queryText || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2)
    .slice(0, 12);
  return words.length ? words.join(" OR ") : queryText;
}

export async function hybridRetrieveChunks({
  userId,
  queryText,
  docIds = [],
  topK = 5,
  candidatePool = 16,
}) {
  await ensureRagSchema();

  const tEmbed0 = Date.now();
  const queryVec = await embedSingleQuery(queryText);
  const embedMs = Date.now() - tEmbed0;
  const vecLiteral = toPgVectorLiteral(queryVec);
  const sparseQuery = buildSparseOrQuery(queryText);

  const hasFilter = Array.isArray(docIds) && docIds.length > 0;
  const numericIds = hasFilter
    ? docIds.map((id) => Number(id)).filter(Boolean)
    : [];

  const tSearch0 = Date.now();
  const rows = hasFilter
    ? await sql`
        WITH dense AS (
          SELECT
            c.id,
            1 - (c.embedding <=> ${vecLiteral}::vector) AS cosine_sim,
            ROW_NUMBER() OVER (ORDER BY c.embedding <=> ${vecLiteral}::vector ASC) AS dense_rank
          FROM rag_chunks c
          WHERE c.user_id = ${userId} AND c.doc_id = ANY(${numericIds}::int[])
          ORDER BY c.embedding <=> ${vecLiteral}::vector ASC
          LIMIT ${candidatePool}
        ),
        sparse AS (
          SELECT
            c.id,
            ts_rank_cd(c.tsv, websearch_to_tsquery('english', ${sparseQuery})) AS fts_score,
            ROW_NUMBER() OVER (
              ORDER BY ts_rank_cd(c.tsv, websearch_to_tsquery('english', ${sparseQuery})) DESC
            ) AS sparse_rank
          FROM rag_chunks c
          WHERE c.user_id = ${userId}
            AND c.doc_id = ANY(${numericIds}::int[])
            AND c.tsv @@ websearch_to_tsquery('english', ${sparseQuery})
          ORDER BY fts_score DESC
          LIMIT ${candidatePool}
        ),
        fused AS (
          SELECT
            COALESCE(d.id, s.id) AS chunk_id,
            COALESCE(1.0 / (60 + d.dense_rank), 0) + COALESCE(1.0 / (60 + s.sparse_rank), 0) AS rrf_score,
            d.dense_rank,
            s.sparse_rank,
            d.cosine_sim,
            s.fts_score
          FROM dense d
          FULL OUTER JOIN sparse s ON d.id = s.id
        )
        SELECT
          c.id,
          c.doc_id,
          d.title AS doc_title,
          c.page_number,
          c.chunk_index,
          c.content,
          ROUND(COALESCE(f.cosine_sim, 1 - (c.embedding <=> ${vecLiteral}::vector))::numeric, 4)::float AS cosine_sim,
          ROUND(COALESCE(f.fts_score, 0)::numeric, 4)::float AS fts_score,
          f.dense_rank::int,
          f.sparse_rank::int,
          ROUND(f.rrf_score::numeric, 5)::float AS rrf_score
        FROM fused f
        JOIN rag_chunks c ON c.id = f.chunk_id
        JOIN rag_documents d ON d.id = c.doc_id
        ORDER BY f.rrf_score DESC
        LIMIT ${topK}
      `
    : await sql`
        WITH dense AS (
          SELECT
            c.id,
            1 - (c.embedding <=> ${vecLiteral}::vector) AS cosine_sim,
            ROW_NUMBER() OVER (ORDER BY c.embedding <=> ${vecLiteral}::vector ASC) AS dense_rank
          FROM rag_chunks c
          WHERE c.user_id = ${userId}
          ORDER BY c.embedding <=> ${vecLiteral}::vector ASC
          LIMIT ${candidatePool}
        ),
        sparse AS (
          SELECT
            c.id,
            ts_rank_cd(c.tsv, websearch_to_tsquery('english', ${sparseQuery})) AS fts_score,
            ROW_NUMBER() OVER (
              ORDER BY ts_rank_cd(c.tsv, websearch_to_tsquery('english', ${sparseQuery})) DESC
            ) AS sparse_rank
          FROM rag_chunks c
          WHERE c.user_id = ${userId}
            AND c.tsv @@ websearch_to_tsquery('english', ${sparseQuery})
          ORDER BY fts_score DESC
          LIMIT ${candidatePool}
        ),
        fused AS (
          SELECT
            COALESCE(d.id, s.id) AS chunk_id,
            COALESCE(1.0 / (60 + d.dense_rank), 0) + COALESCE(1.0 / (60 + s.sparse_rank), 0) AS rrf_score,
            d.dense_rank,
            s.sparse_rank,
            d.cosine_sim,
            s.fts_score
          FROM dense d
          FULL OUTER JOIN sparse s ON d.id = s.id
        )
        SELECT
          c.id,
          c.doc_id,
          d.title AS doc_title,
          c.page_number,
          c.chunk_index,
          c.content,
          ROUND(COALESCE(f.cosine_sim, 1 - (c.embedding <=> ${vecLiteral}::vector))::numeric, 4)::float AS cosine_sim,
          ROUND(COALESCE(f.fts_score, 0)::numeric, 4)::float AS fts_score,
          f.dense_rank::int,
          f.sparse_rank::int,
          ROUND(f.rrf_score::numeric, 5)::float AS rrf_score
        FROM fused f
        JOIN rag_chunks c ON c.id = f.chunk_id
        JOIN rag_documents d ON d.id = c.doc_id
        ORDER BY f.rrf_score DESC
        LIMIT ${topK}
      `;

  const searchMs = Date.now() - tSearch0;
  return {
    chunks: rows,
    embedMs,
    searchMs,
    candidatePool,
  };
}

export async function answerQuestionWithRag({
  userId,
  question,
  docIds = [],
  history = [],
}) {
  const rewrittenQuery = await rewriteFollowUpQuery(question, history);
  const retrieval = await hybridRetrieveChunks({
    userId,
    queryText: rewrittenQuery,
    docIds,
    topK: 5,
    candidatePool: 16,
  });

  const chunks = retrieval.chunks;
  const topSimilarity = chunks.length
    ? Math.max(...chunks.map((c) => Number(c.cosine_sim) || 0))
    : 0;
  const hybridHits = chunks.filter((c) => c.sparse_rank != null).length;

  // Abstain if no relevant context meets similarity threshold and no keyword hit exists
  if (!chunks.length || (topSimilarity < 0.34 && hybridHits === 0)) {
    return {
      answer:
        "No matching passages were found in the selected Knowledge Base documents (top vector similarity below threshold). Try rephrasing your question or selecting additional PDFs.",
      abstained: true,
      rewrittenQuery,
      citations: [],
      metrics: {
        embedMs: retrieval.embedMs,
        searchMs: retrieval.searchMs,
        generateMs: 0,
        chunksRetrieved: chunks.length,
        candidatePool: retrieval.candidatePool,
        topSimilarity,
        hybridHits,
      },
    };
  }

  const contextBlock = chunks
    .map(
      (c, i) =>
        `[Source ${i + 1} | ${c.doc_title} | Page ${c.page_number}]\n${c.content}`,
    )
    .join("\n\n---\n\n");

  const tGen0 = Date.now();
  const completion = await AI.chat.completions.create({
    model: GEN_MODEL,
    messages: [
      {
        role: "system",
        content: `You are QuickAI Grounded Document Assistant.
Answer strictly from the provided source passages below.
Cite supporting facts inline using [doc_title, p.X] format matching the source metadata.
If the sources do not contain enough evidence for part of the answer, state that gap explicitly instead of guessing.
Never use em-dash (long dash) or double-hyphen punctuation anywhere; use commas, colons, or periods instead.`,
      },
      {
        role: "user",
        content: `Retrieved Context:\n${contextBlock}\n\nQuestion: ${question.trim()}`,
      },
    ],
    temperature: 0.25,
    max_tokens: 1500,
  });
  const generateMs = Date.now() - tGen0;

  return {
    answer: completion.choices[0]?.message?.content || "",
    abstained: false,
    rewrittenQuery,
    citations: chunks.map((c, idx) => ({
      rank: idx + 1,
      chunkId: c.id,
      docId: c.doc_id,
      docTitle: c.doc_title,
      pageNumber: c.page_number,
      chunkIndex: c.chunk_index,
      cosineSim: c.cosine_sim,
      ftsScore: c.fts_score,
      denseRank: c.dense_rank,
      sparseRank: c.sparse_rank,
      rrfScore: c.rrf_score,
      excerpt: c.content.slice(0, 320),
    })),
    metrics: {
      embedMs: retrieval.embedMs,
      searchMs: retrieval.searchMs,
      generateMs,
      chunksRetrieved: chunks.length,
      candidatePool: retrieval.candidatePool,
      topSimilarity,
      hybridHits,
    },
  };
}

export async function summarizeIndexedDocument({ userId, docId, mode = "summary" }) {
  await ensureRagSchema();
  const [doc] = await sql`
    SELECT id, title, page_count, chunk_count
    FROM rag_documents
    WHERE id = ${docId} AND user_id = ${userId}
  `;
  if (!doc) {
    throw new Error("Indexed document not found.");
  }

  const allChunks = await sql`
    SELECT page_number, chunk_index, content
    FROM rag_chunks
    WHERE doc_id = ${docId} AND user_id = ${userId}
    ORDER BY chunk_index ASC
  `;
  if (!allChunks.length) {
    throw new Error("No indexed chunks found for this document.");
  }

  // Evenly sample up to 18 representative chunks across the full document span
  const maxSample = 18;
  const sampled =
    allChunks.length <= maxSample
      ? allChunks
      : Array.from({ length: maxSample }, (_, idx) => {
          const pick = Math.floor((idx * (allChunks.length - 1)) / (maxSample - 1));
          return allChunks[pick];
        });

  const combined = sampled
    .map((c) => `[Page ${c.page_number}]\n${c.content}`)
    .join("\n\n");

  const instructions = {
    summary:
      "Write a structured Executive Summary in Markdown: Overview (1 short paragraph), Section-by-Section Highlights citing page numbers like [p.X], and Key Conclusions.",
    takeaways:
      "Extract clean structured Markdown notes: Core Thesis, 6 to 8 Key Takeaways with [p.X] references, Important Terms, and Open Questions.",
    quiz:
      "Create 6 active-recall study questions/flashcards grounded across the document pages, followed by an Answer Key section referencing [p.X].",
  };

  const completion = await AI.chat.completions.create({
    model: GEN_MODEL,
    messages: [
      {
        role: "system",
        content:
          "Write structured Markdown. Never use em-dash (long dash) or double-hyphen punctuation anywhere; use commas, colons, or periods.",
      },
      {
        role: "user",
        content: `${instructions[mode] || instructions.summary}\n\nDocument: ${doc.title} (${doc.page_count} pages sampled cleanly)\n\n${combined.slice(0, 26000)}`,
      },
    ],
    temperature: 0.35,
    max_tokens: 2000,
  });

  return {
    title: doc.title,
    content: completion.choices[0]?.message?.content || "",
  };
}

export async function evaluateDocumentRag({ userId, docId }) {
  await ensureRagSchema();
  const [doc] = await sql`
    SELECT id, title, page_count, chunk_count
    FROM rag_documents
    WHERE id = ${docId} AND user_id = ${userId}
  `;
  if (!doc) {
    throw new Error("Indexed document not found.");
  }

  const allChunks = await sql`
    SELECT id, page_number, chunk_index, content
    FROM rag_chunks
    WHERE doc_id = ${docId} AND user_id = ${userId}
    ORDER BY chunk_index ASC
  `;
  if (!allChunks.length) {
    throw new Error("Document has no chunks to evaluate.");
  }

  const sampleCount = Math.min(5, allChunks.length);
  const sampled = Array.from({ length: sampleCount }, (_, i) => {
    const idx =
      sampleCount === 1
        ? 0
        : Math.floor((i * (allChunks.length - 1)) / (sampleCount - 1));
    return allChunks[idx];
  });

  // Generate one specific test question + ground-truth snippet per sampled chunk in a single JSON call
  const evalPrompt = sampled
    .map(
      (c) =>
        `CHUNK_ID=${c.id} (Page ${c.page_number}):\n${c.content.slice(0, 900)}`,
    )
    .join("\n\n---\n\n");

  const qaGenRes = await AI.chat.completions.create({
    model: GEN_MODEL,
    messages: [
      {
        role: "system",
        content:
          'You create retrieval evaluation benchmarks. For each provided chunk, generate one specific fact-based question answerable ONLY from that chunk. Return ONLY valid JSON matching: {"questions": [{"chunkId": number, "question": string}]}.',
      },
      { role: "user", content: evalPrompt },
    ],
    temperature: 0.2,
    max_tokens: 900,
    response_format: { type: "json_object" },
  }).catch(() => null);

  const rawText = (qaGenRes?.choices?.[0]?.message?.content || "")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  let pairs = [];
  try {
    const parsed = JSON.parse(rawText);
    pairs = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.items)
      ? parsed.items
      : Array.isArray(parsed?.questions)
      ? parsed.questions
      : [];
  } catch {
    pairs = [];
  }

  if (!pairs.length) {
    pairs = sampled.map((c) => ({
      chunkId: c.id,
      question: `What key information appears on page ${c.page_number} regarding "${c.content.split(/\s+/).slice(0, 8).join(" ")}"?`,
      expectedFact: c.content.slice(0, 120),
    }));
  }

  const cases = [];
  let hybridHits = 0;
  let denseHits = 0;
  let hybridRrfSum = 0;
  let denseRrfSum = 0;
  let totalSearchMs = 0;

  for (const item of pairs.slice(0, sampleCount)) {
    const targetChunk =
      sampled.find((s) => s.id === Number(item.chunkId)) || sampled[cases.length];
    const query = (item.question || "").trim();
    if (!query || !targetChunk) continue;

    const retrieval = await hybridRetrieveChunks({
      userId,
      queryText: query,
      docIds: [doc.id],
      topK: 10,
      candidatePool: 16,
    });

    totalSearchMs += retrieval.searchMs;
    const topFiveHybrid = retrieval.chunks.slice(0, 5);
    const rankHybridIdx = topFiveHybrid.findIndex(
      (c) => c.id === targetChunk.id,
    );
    const hybridRank = rankHybridIdx >= 0 ? rankHybridIdx + 1 : null;

    const denseMatched = retrieval.chunks.find(
      (c) => c.id === targetChunk.id && c.dense_rank && c.dense_rank <= 5,
    );
    const denseRank = denseMatched?.dense_rank || null;

    if (hybridRank) {
      hybridHits += 1;
      hybridRrfSum += 1 / hybridRank;
    }
    if (denseRank) {
      denseHits += 1;
      denseRrfSum += 1 / denseRank;
    }

    cases.push({
      question: query,
      targetPage: targetChunk.page_number,
      hybridRank,
      denseRank,
      topSimilarity: retrieval.chunks[0]?.cosine_sim || 0,
      searchMs: retrieval.searchMs,
    });
  }

  const count = cases.length || 1;
  return {
    docId: doc.id,
    docTitle: doc.title,
    chunksTotal: doc.chunk_count,
    queriesEvaluated: cases.length,
    hybridHitRate5: Math.round((hybridHits / count) * 100),
    denseHitRate5: Math.round((denseHits / count) * 100),
    hybridMrr5: Number((hybridRrfSum / count).toFixed(3)),
    denseMrr5: Number((denseRrfSum / count).toFixed(3)),
    avgSearchMs: Math.round(totalSearchMs / count),
    cases,
  };
}
