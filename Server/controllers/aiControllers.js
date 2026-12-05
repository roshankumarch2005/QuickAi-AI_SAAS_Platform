import OpenAI from "openai";
import sql from "../config/db.js";
import { v2 as cloudinary } from "cloudinary";
import { clerkClient } from "@clerk/express";
import axios from "axios";
import fs from "fs/promises";
import { PDFParse } from "pdf-parse";
import {
  answerQuestionWithRag,
  deleteRagDocumentForUser,
  evaluateDocumentRag,
  indexPdfBufferForUser,
  listRagDocumentsForUser,
  summarizeIndexedDocument,
} from "../services/ragService.js";

const AI = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

const MODEL_NAME = "gemini-3.1-flash-lite";
const FREE_USAGE_LIMIT = 10;
const MAX_DOC_CHARS = 28000;
const STYLE_SYSTEM_RULE =
  "Write clear, structured Markdown. Never use em-dash (long dash) or double-hyphen punctuation anywhere; use commas, colons, or periods instead.";

async function cleanupTempFile(filePath) {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch {
    // Temp file already cleaned up
  }
}

async function extractPdfText(filePath) {
  let parser;
  try {
    const dataBuffer = await fs.readFile(filePath);
    parser = new PDFParse({ data: dataBuffer });
    const pdfData = await parser.getText();
    return (pdfData?.text || "").replace(/\s+\n/g, "\n").trim();
  } finally {
    if (parser) {
      try {
        await parser.destroy();
      } catch {
        // Ignore parser teardown error
      }
    }
  }
}

function requirePremiumPlan(req, res) {
  if (req.plan === "premium") return true;
  res.json({
    success: false,
    message: "This feature is only available on the Pro plan.",
  });
  return false;
}

async function incrementFreeUsageIfNeeded(userId, plan, freeUsage) {
  if (plan === "premium") return;
  const client =
    typeof clerkClient === "function" ? clerkClient() : clerkClient;
  await client.users.updateUser(userId, {
    privateMetadata: {
      free_usage: freeUsage + 1,
    },
  });
}

function handleAiError(res, error, isStreaming = false) {
  console.error(error);
  const msg =
    error.status === 429
      ? "Gemini free tier limit reached. Please wait 2 minutes and try again."
      : error.message || "Request failed.";

  if (isStreaming && res.headersSent) {
    res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
    res.end();
    return;
  }
  res.json({ success: false, message: msg });
}

async function streamCompletionToSse({
  res,
  messages,
  maxTokens,
  temperature = 0.7,
}) {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  const stream = await AI.chat.completions.create({
    model: MODEL_NAME,
    messages,
    temperature,
    max_tokens: maxTokens,
    stream: true,
  });

  let fullContent = "";
  for await (const chunk of stream) {
    const delta = chunk.choices?.[0]?.delta?.content || "";
    if (delta) {
      fullContent += delta;
      res.write(`data: ${JSON.stringify({ delta })}\n\n`);
    }
  }
  return fullContent;
}

async function saveCreation({ userId, prompt, content, type, publish = false }) {
  const [inserted] = await sql`
    INSERT INTO creations(user_id, prompt, content, type, publish)
    VALUES (${userId}, ${prompt}, ${content}, ${type}, ${publish})
    RETURNING id
  `;
  return inserted?.id || null;
}

// Generate Article or Blog Titles with optional Pro streaming
async function generateTextCreation({ req, res, type, maxTokens }) {
  const wantStream = Boolean(req.body?.stream);
  try {
    const { userId } = await req.auth();
    const { prompt } = req.body;
    const plan = req.plan;
    const freeUsage = req.free_usage ?? 0;

    if (!prompt?.trim()) {
      return res.json({ success: false, message: "Prompt is required." });
    }

    if (wantStream && plan !== "premium") {
      return res.json({
        success: false,
        message: "Live streaming output requires the Pro plan.",
      });
    }

    if (plan !== "premium" && freeUsage >= FREE_USAGE_LIMIT) {
      return res.json({
        success: false,
        message: "Limit reached. Upgrade to continue.",
      });
    }

    const messages = [
      { role: "system", content: STYLE_SYSTEM_RULE },
      { role: "user", content: prompt },
    ];

    if (wantStream) {
      const content = await streamCompletionToSse({
        res,
        messages,
        maxTokens,
      });
      const creationId = await saveCreation({ userId, prompt, content, type });
      res.write(
        `data: ${JSON.stringify({ done: true, content, creationId })}\n\n`,
      );
      res.end();
      return;
    }

    const response = await AI.chat.completions.create({
      model: MODEL_NAME,
      messages,
      temperature: 0.7,
      max_tokens: maxTokens,
    });

    const content = response.choices[0].message.content;
    const creationId = await saveCreation({ userId, prompt, content, type });
    await incrementFreeUsageIfNeeded(userId, plan, freeUsage);

    res.json({ success: true, content, creationId });
  } catch (error) {
    handleAiError(res, error, wantStream);
  }
}

export const generateArticle = async (req, res) => {
  const length = Number(req.body.length) || 800;
  return generateTextCreation({
    req,
    res,
    type: "article",
    maxTokens: Math.ceil(length * 3),
  });
};

export const generateBlogTitle = async (req, res) => {
  return generateTextCreation({
    req,
    res,
    type: "blog-title",
    maxTokens: 1800,
  });
};

// Refine an existing generated draft (Pro only, supports SSE streaming)
export const refineText = async (req, res) => {
  const wantStream = Boolean(req.body?.stream);
  try {
    if (!requirePremiumPlan(req, res)) return;
    const { userId } = await req.auth();
    const { content, mode, customInstruction = "", topic = "" } = req.body;

    if (!content?.trim()) {
      return res.json({ success: false, message: "Source text is required." });
    }

    const modeMap = {
      shorten:
        "Tighten this text by ~35% while keeping all key points, examples, and structure.",
      technical:
        "Rewrite with sharper engineering depth, precise terminology, and concrete trade-offs.",
      linkedin:
        "Convert this into a crisp, authentic LinkedIn post (strong hook, scannable takeaways, concise CTA, zero buzzword fluff).",
      grammar:
        "Polish grammar, flow, clarity, and sentence transitions without altering technical meaning.",
      custom:
        customInstruction.trim() ||
        "Improve clarity, rhythm, and structure cleanly.",
    };

    const instruction = modeMap[mode] || modeMap.custom;
    const messages = [
      { role: "system", content: STYLE_SYSTEM_RULE },
      {
        role: "user",
        content: `Task: ${instruction}\n\nSource Draft:\n${content.slice(0, MAX_DOC_CHARS)}`,
      },
    ];

    if (wantStream) {
      const refined = await streamCompletionToSse({
        res,
        messages,
        maxTokens: 2400,
      });
      await saveCreation({
        userId,
        prompt: `Refined (${mode || "edit"}): ${topic || content.slice(0, 60)}`,
        content: refined,
        type: "article",
      });
      res.write(`data: ${JSON.stringify({ done: true, content: refined })}\n\n`);
      res.end();
      return;
    }

    const response = await AI.chat.completions.create({
      model: MODEL_NAME,
      messages,
      temperature: 0.6,
      max_tokens: 2400,
    });
    const refined = response.choices[0].message.content;
    await saveCreation({
      userId,
      prompt: `Refined (${mode || "edit"}): ${topic || content.slice(0, 60)}`,
      content: refined,
      type: "article",
    });

    res.json({ success: true, content: refined });
  } catch (error) {
    handleAiError(res, error, wantStream);
  }
};

// Derive a visual prompt from a written article to hand off into Image Generator (Pro only)
export const suggestCoverPrompt = async (req, res) => {
  try {
    if (!requirePremiumPlan(req, res)) return;
    const { topic = "", excerpt = "" } = req.body;
    if (!topic.trim() && !excerpt.trim()) {
      return res.json({
        success: false,
        message: "Provide an article topic or excerpt first.",
      });
    }

    const response = await AI.chat.completions.create({
      model: MODEL_NAME,
      messages: [
        {
          role: "system",
          content:
            "Output ONLY a concise 1-2 sentence visual scene description suitable as a text-to-image editorial cover prompt. No quotes, no markdown, no text-in-image instructions, no em-dashes.",
        },
        {
          role: "user",
          content: `Topic: ${topic}\nExcerpt: ${excerpt.slice(0, 1200)}`,
        },
      ],
      temperature: 0.7,
      max_tokens: 180,
    });

    const imagePrompt = (response.choices[0].message.content || "").trim();
    res.json({ success: true, imagePrompt });
  } catch (error) {
    handleAiError(res, error);
  }
};

// Generate Image Using AI (Clipdrop + Cloudinary, Pro only)
export const generateImage = async (req, res) => {
  try {
    const { userId } = await req.auth();
    const { prompt, publish } = req.body;
    if (!requirePremiumPlan(req, res)) return;

    if (!prompt?.trim()) {
      return res.json({ success: false, message: "Prompt is required." });
    }

    const formData = new FormData();
    formData.append("prompt", prompt);
    const { data } = await axios.post(
      "https://clipdrop-api.co/text-to-image/v1",
      formData,
      {
        headers: { "x-api-key": process.env.CLIPDROP_API_KEY },
        responseType: "arraybuffer",
      },
    );

    const base64Image = `data:image/png;base64,${Buffer.from(data, "binary").toString("base64")}`;
    const { secure_url } = await cloudinary.uploader.upload(base64Image);

    await saveCreation({
      userId,
      prompt,
      content: secure_url,
      type: "image",
      publish: Boolean(publish),
    });

    res.json({ success: true, content: secure_url });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

// Remove Image Background (Pro only)
export const removeImageBackground = async (req, res) => {
  const image = req.file;
  try {
    const { userId } = await req.auth();
    if (!requirePremiumPlan(req, res)) return;

    if (!image) {
      return res.json({ success: false, message: "Please upload an image." });
    }

    const { secure_url } = await cloudinary.uploader.upload(image.path, {
      transformation: [
        {
          effect: "background_removal",
          background_removal: "remove_the_background",
        },
      ],
    });

    await saveCreation({
      userId,
      prompt: "Remove background from image",
      content: secure_url,
      type: "image",
    });

    res.json({ success: true, content: secure_url });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  } finally {
    await cleanupTempFile(image?.path);
  }
};

// Remove Image Object (Pro only)
export const removeImageObject = async (req, res) => {
  const image = req.file;
  try {
    const { userId } = await req.auth();
    const objectName = req.body?.object?.trim();
    if (!requirePremiumPlan(req, res)) return;

    if (!image) {
      return res.json({ success: false, message: "Please upload an image." });
    }

    if (!objectName || /\s/.test(objectName)) {
      return res.json({
        success: false,
        message: "Please provide a single object name to remove.",
      });
    }

    const { public_id } = await cloudinary.uploader.upload(image.path);

    const imageUrl = cloudinary.url(public_id, {
      transformation: [{ effect: `gen_remove:${objectName}` }],
      resource_type: "image",
    });

    await saveCreation({
      userId,
      prompt: `Remove ${objectName} from image`,
      content: imageUrl,
      type: "image",
    });

    res.json({ success: true, content: imageUrl });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  } finally {
    await cleanupTempFile(image?.path);
  }
};

// Upgraded Resume Career Studio: ATS review, JD Match + Bullet Rewriter, Cover Letter, Interview Prep (Pro only)
export const resumeReview = async (req, res) => {
  const resume = req.file;
  try {
    const { userId } = await req.auth();
    if (!requirePremiumPlan(req, res)) return;

    const actionMode = (req.body?.actionMode || "ats").trim();
    const jobDescription = (req.body?.jobDescription || "").trim();
    let extractedText = (req.body?.resumeText || "").trim();

    if (resume) {
      if (resume.size > 5 * 1024 * 1024) {
        return res.json({
          success: false,
          message: "Resume file size exceeds allowed size (5MB)",
        });
      }
      extractedText = await extractPdfText(resume.path);
    }

    if (!extractedText) {
      return res.json({
        success: false,
        message: "Please upload a readable PDF resume.",
      });
    }

    const clippedResume = extractedText.slice(0, MAX_DOC_CHARS);
    const jdBlock = jobDescription
      ? `\n\nTarget Job Description / Role:\n${jobDescription.slice(0, 8000)}`
      : "";

    let prompt = "";
    let historyPrompt = "Review the uploaded resume";

    if (actionMode === "cover-letter") {
      historyPrompt = jobDescription
        ? `Cover Letter: ${jobDescription.slice(0, 70)}`
        : "Cover Letter from uploaded resume";
      prompt = `You are a sharp career advisor and hiring manager.
Write a tailored, authentic cover letter grounded strictly in the candidate's actual resume experience${jobDescription ? " and aligned to the target job description" : ""}.
Keep it concise (3 to 4 focused paragraphs, ready to copy, no generic placeholders unless strictly needed).

Resume Content:
${clippedResume}${jdBlock}`;
    } else if (actionMode === "interview-prep") {
      historyPrompt = jobDescription
        ? `Interview Prep: ${jobDescription.slice(0, 70)}`
        : "Mock Interview Prep from uploaded resume";
      prompt = `You are an experienced technical and behavioral interviewer.
Based strictly on the candidate's resume${jobDescription ? " and target job description" : ""}, produce:

# Top 5 Likely Interview Questions
List 5 specific questions probing their projects, trade-offs, or gaps.

# Strong Answer Outlines
For each question, give concrete bullet points referencing metrics/projects from their resume using STAR framing.

# Questions to Ask the Interviewer
List 3 thoughtful closing questions.

Resume Content:
${clippedResume}${jdBlock}`;
    } else {
      historyPrompt = jobDescription
        ? `ATS & JD Match: ${jobDescription.slice(0, 70)}`
        : "Review the uploaded resume";
      prompt = `You are an expert technical recruiter and ATS resume reviewer.
Analyze the resume and respond in Markdown format.

# Overall Score
Give an ATS score out of 10${jobDescription ? " and a Job Description Fit score out of 100%" : ""}.

${
  jobDescription
    ? `# Keyword Match Breakdown
- **Matched Skills & Keywords:** list matches found in resume
- **Missing or Under-Represented Keywords:** list important JD requirements absent or weak

# Rewritten Achievement Bullets
Pick 3 weak or vague bullets from the resume and rewrite them using measurable STAR impact phrasing aligned to the JD.
`
    : ""
}
# Strengths
List concrete strengths as bullet points.

# Gaps & Weaknesses
List weaknesses or missing proof points as bullet points.

# ATS & Formatting Recommendations
Provide concise, actionable improvements.

Resume Content:
${clippedResume}${jdBlock}`;
    }

    const response = await AI.chat.completions.create({
      model: MODEL_NAME,
      messages: [
        { role: "system", content: STYLE_SYSTEM_RULE },
        { role: "user", content: prompt },
      ],
      temperature: 0.65,
      max_tokens: 2200,
    });

    const content = response.choices[0].message.content;

    await saveCreation({
      userId,
      prompt: historyPrompt,
      content,
      type: "resume-review",
    });

    res.json({
      success: true,
      content,
      extractedText: clippedResume,
    });
  } catch (error) {
    handleAiError(res, error);
  } finally {
    await cleanupTempFile(resume?.path);
  }
};

// PDF & Notes Summarizer + Follow-up Q&A (Pro only)
export const analyzeDocumentPdf = async (req, res) => {
  const docFile = req.file;
  try {
    const { userId } = await req.auth();
    if (!requirePremiumPlan(req, res)) return;

    const mode = (req.body?.mode || "summary").trim();
    const question = (req.body?.question || "").trim();
    const fileTitle = (req.body?.fileTitle || docFile?.originalname || "PDF Document").trim();
    let docText = (req.body?.documentText || "").trim();

    if (docFile) {
      if (docFile.size > 10 * 1024 * 1024) {
        return res.json({
          success: false,
          message: "PDF size must be 10MB or less.",
        });
      }
      docText = await extractPdfText(docFile.path);
    }

    if (!docText) {
      return res.json({
        success: false,
        message: "Please upload a PDF document with selectable text.",
      });
    }

    const clippedDoc = docText.slice(0, MAX_DOC_CHARS);

    let taskPrompt = "";
    let historyPrompt = `${fileTitle}: ${mode}`;

    if (mode === "qa") {
      if (!question) {
        return res.json({
          success: false,
          message: "Enter a question to ask about the document.",
        });
      }
      historyPrompt = `${fileTitle} | Q: ${question.slice(0, 90)}`;
      taskPrompt = `Answer the user's question grounded strictly in the provided document text. If the document does not mention something, state that clearly instead of guessing.\n\nQuestion: ${question}`;
    } else if (mode === "takeaways") {
      taskPrompt =
        "Extract clean structured Markdown notes: Core Thesis, Key Takeaways (5-8 bullets), Important Definitions/Data Points, and Open Questions.";
    } else if (mode === "quiz") {
      taskPrompt =
        "Create 6 active-recall study questions / flashcards based on this document, followed by a collapsible-style Answer Key section at the bottom.";
    } else {
      taskPrompt =
        "Write an Executive Summary in Markdown: Overview (1 short paragraph), Section-by-Section Highlights, and Key Actionable Insights.";
    }

    const response = await AI.chat.completions.create({
      model: MODEL_NAME,
      messages: [
        { role: "system", content: STYLE_SYSTEM_RULE },
        {
          role: "user",
          content: `${taskPrompt}\n\nDocument (${fileTitle}):\n${clippedDoc}`,
        },
      ],
      temperature: 0.4,
      max_tokens: 2000,
    });

    const content = response.choices[0].message.content;

    await saveCreation({
      userId,
      prompt: historyPrompt,
      content,
      type: "pdf-qa",
    });

    res.json({
      success: true,
      content,
      documentText: clippedDoc,
      fileTitle,
    });
  } catch (error) {
    handleAiError(res, error);
  } finally {
    await cleanupTempFile(docFile?.path);
  }
};

// Code Reviewer, Refactorer & Explainer (Pro only)
export const reviewCodeSnippet = async (req, res) => {
  try {
    const { userId } = await req.auth();
    if (!requirePremiumPlan(req, res)) return;

    const { code = "", language = "Auto", focus = "review" } = req.body;
    if (!code.trim()) {
      return res.json({
        success: false,
        message: "Paste a code snippet to analyze.",
      });
    }

    const focusInstructions = {
      review:
        "Audit for bugs, race conditions, null/boundary edge cases, and time/space complexity. Then provide a cleaner fixed version in a Markdown code block.",
      refactor:
        "Refactor this code for clarity, maintainability, shallow nesting, and idiomatic practices. Include complexity notes and the refactored snippet.",
      explain:
        "Explain clearly how this code executes step by step, highlight non-obvious state transitions, and state time and space complexity.",
      tests:
        "Identify critical edge cases and write clean, practical unit test cases covering happy paths and failure boundaries.",
    };

    const instruction = focusInstructions[focus] || focusInstructions.review;
    const response = await AI.chat.completions.create({
      model: MODEL_NAME,
      messages: [
        { role: "system", content: STYLE_SYSTEM_RULE },
        {
          role: "user",
          content: `Language: ${language}\nTask: ${instruction}\n\nCode:\n\`\`\`\n${code.slice(0, 16000)}\n\`\`\``,
        },
      ],
      temperature: 0.35,
      max_tokens: 2200,
    });

    const content = response.choices[0].message.content;
    const firstLine = code.trim().split("\n")[0].slice(0, 70);

    await saveCreation({
      userId,
      prompt: `Code (${language}, ${focus}): ${firstLine}`,
      content,
      type: "code-review",
    });

    res.json({ success: true, content });
  } catch (error) {
    handleAiError(res, error);
  }
};

// Index a PDF into Neon pgvector for Hybrid RAG retrieval (Pro only)
export const indexRagDocument = async (req, res) => {
  const docFile = req.file;
  try {
    const { userId } = await req.auth();
    if (!requirePremiumPlan(req, res)) return;

    if (!docFile) {
      return res.json({
        success: false,
        message: "Please select a PDF file to index.",
      });
    }
    if (docFile.size > 10 * 1024 * 1024) {
      return res.json({
        success: false,
        message: "PDF size must be 10MB or less.",
      });
    }

    const buffer = await fs.readFile(docFile.path);
    const title = (req.body?.title || docFile.originalname || "Untitled.pdf").trim();
    const indexed = await indexPdfBufferForUser({ userId, title, buffer });

    res.json({
      success: true,
      document: indexed.document,
      deduplicated: indexed.deduplicated,
      embedMs: indexed.embedMs || 0,
    });
  } catch (error) {
    handleAiError(res, error);
  } finally {
    await cleanupTempFile(docFile?.path);
  }
};

export const getRagDocuments = async (req, res) => {
  try {
    const { userId } = await req.auth();
    if (!requirePremiumPlan(req, res)) return;
    const documents = await listRagDocumentsForUser(userId);
    res.json({ success: true, documents });
  } catch (error) {
    handleAiError(res, error);
  }
};

export const removeRagDocument = async (req, res) => {
  try {
    const { userId } = await req.auth();
    if (!requirePremiumPlan(req, res)) return;
    const ok = await deleteRagDocumentForUser({
      userId,
      docId: Number(req.params.id),
    });
    if (!ok) {
      return res
        .status(404)
        .json({ success: false, message: "Document not found." });
    }
    res.json({ success: true, message: "Document removed from knowledge base." });
  } catch (error) {
    handleAiError(res, error);
  }
};

export const summarizeRagDocument = async (req, res) => {
  try {
    const { userId } = await req.auth();
    if (!requirePremiumPlan(req, res)) return;
    const { docId, mode = "summary" } = req.body;
    if (!docId) {
      return res.json({
        success: false,
        message: "Select an indexed PDF document first.",
      });
    }

    const result = await summarizeIndexedDocument({
      userId,
      docId: Number(docId),
      mode,
    });

    await saveCreation({
      userId,
      prompt: `${result.title} (${mode})`,
      content: result.content,
      type: "pdf-qa",
    });

    res.json({ success: true, content: result.content, title: result.title });
  } catch (error) {
    handleAiError(res, error);
  }
};

export const queryRagKnowledgeBase = async (req, res) => {
  try {
    const { userId } = await req.auth();
    if (!requirePremiumPlan(req, res)) return;
    const { question = "", docIds = [], history = [] } = req.body;

    if (!question.trim()) {
      return res.json({
        success: false,
        message: "Enter a question to query the knowledge base.",
      });
    }

    const result = await answerQuestionWithRag({
      userId,
      question: question.trim(),
      docIds,
      history,
    });

    if (!result.abstained && result.answer) {
      await saveCreation({
        userId,
        prompt: `RAG Q: ${question.trim().slice(0, 90)}`,
        content: result.answer,
        type: "pdf-qa",
      });
    }

    res.json({ success: true, ...result });
  } catch (error) {
    handleAiError(res, error);
  }
};

export const evaluateRagPipeline = async (req, res) => {
  try {
    const { userId } = await req.auth();
    if (!requirePremiumPlan(req, res)) return;
    const { docId } = req.body;
    if (!docId) {
      return res.json({
        success: false,
        message: "Select an indexed PDF document to evaluate.",
      });
    }

    const report = await evaluateDocumentRag({
      userId,
      docId: Number(docId),
    });

    res.json({ success: true, report });
  } catch (error) {
    handleAiError(res, error);
  }
};
