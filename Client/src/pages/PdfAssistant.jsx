import {
  Activity,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Database,
  Download,
  Play,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import axios from "axios";
import toast from "react-hot-toast";
import Markdown from "react-markdown";
import CopyButton from "../components/CopyButton";
import ProGateNotice from "../components/ProGateNotice";
import { downloadTextFile, useIsProPlan } from "../utils/studioHelpers";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const PDF_MODES = [
  { id: "summary", label: "Executive Summary" },
  { id: "takeaways", label: "Key Takeaways" },
  { id: "quiz", label: "Study Flashcards" },
];

const PdfAssistant = () => {
  const { getToken } = useAuth();
  const isPro = useIsProPlan();

  const [documents, setDocuments] = useState([]);
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [activeDocId, setActiveDocId] = useState(null);
  const [loadingDocs, setLoadingDocs] = useState(false);

  const [pdfFile, setPdfFile] = useState(null);
  const [indexing, setIndexing] = useState(false);
  const [indexNotice, setIndexNotice] = useState("");

  const [rightTab, setRightTab] = useState("rag"); // rag | notes | eval
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [qaThread, setQaThread] = useState([]);
  const [expandedCitationsIdx, setExpandedCitationsIdx] = useState(null);

  const [summaryMode, setSummaryMode] = useState("summary");
  const [summarizing, setSummarizing] = useState(false);
  const [summaryContent, setSummaryContent] = useState("");
  const [summaryTitle, setSummaryTitle] = useState("");

  const [evaluating, setEvaluating] = useState(false);
  const [evalReport, setEvalReport] = useState(null);

  useEffect(() => {
    if (!isPro) return;
    let ignore = false;

    const loadDocuments = async () => {
      try {
        const token = await getToken();
        const { data } = await axios.get("/api/ai/rag/documents", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (ignore) return;
        if (data.success) {
          const docs = data.documents || [];
          setDocuments(docs);
          if (docs.length > 0) {
            setActiveDocId((prev) => prev || docs[0].id);
            setSelectedDocIds((prev) => (prev.length ? prev : [docs[0].id]));
          }
        }
      } catch {
        // Quiet on initial load if server is warming up
      } finally {
        if (!ignore) setLoadingDocs(false);
      }
    };

    loadDocuments();
    return () => {
      ignore = true;
    };
  }, [getToken, isPro]);

  const handleIndexPdf = async (e) => {
    e.preventDefault();
    if (!pdfFile) return toast.error("Select a PDF file first");
    try {
      setIndexing(true);
      setIndexNotice("");
      const formData = new FormData();
      formData.append("document", pdfFile);
      formData.append("title", pdfFile.name);

      const token = await getToken();
      const { data } = await axios.post("/api/ai/rag/index", formData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (data.success && data.document) {
        const doc = data.document;
        setDocuments((prev) =>
          prev.some((d) => d.id === doc.id) ? prev : [doc, ...prev],
        );
        setActiveDocId(doc.id);
        setSelectedDocIds((prev) =>
          prev.includes(doc.id) ? prev : [doc.id, ...prev],
        );
        setPdfFile(null);
        setIndexNotice(
          data.deduplicated
            ? `Loaded existing index for ${doc.title} (${doc.chunk_count} chunks)`
            : `Indexed ${doc.title}: ${doc.page_count} pgs, ${doc.chunk_count} chunks (${doc.embedding_model}, 768d) in ${data.embedMs}ms`,
        );
        toast.success(
          data.deduplicated
            ? "Already indexed in Knowledge Base"
            : "PDF embedded into Neon pgvector",
        );
      } else {
        toast.error(data.message || "Failed to index PDF");
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message);
    } finally {
      setIndexing(false);
    }
  };

  const toggleDocSelection = (docId) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId)
        ? prev.filter((id) => id !== docId)
        : [...prev, docId],
    );
    setActiveDocId(docId);
  };

  const handleDeleteDoc = async (docId) => {
    try {
      const token = await getToken();
      const { data } = await axios.delete(`/api/ai/rag/document/${docId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (data.success) {
        setDocuments((prev) => prev.filter((d) => d.id !== docId));
        setSelectedDocIds((prev) => prev.filter((id) => id !== docId));
        if (activeDocId === docId) setActiveDocId(null);
        if (evalReport?.docId === docId) setEvalReport(null);
        toast.success("Removed from Knowledge Base");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleAskRag = async (e) => {
    e.preventDefault();
    if (!question.trim() || asking) return;
    if (documents.length === 0) {
      return toast.error("Index at least one PDF document first");
    }

    try {
      setAsking(true);
      setRightTab("rag");
      const token = await getToken();
      const scopeIds =
        selectedDocIds.length > 0
          ? selectedDocIds
          : documents.map((d) => d.id);

      const { data } = await axios.post(
        "/api/ai/rag/query",
        {
          question: question.trim(),
          docIds: scopeIds,
          history: qaThread.slice(-4).map((t) => ({ q: t.q, a: t.a })),
        },
        { headers: { Authorization: `Bearer ${token}` } },
      );

      if (data.success) {
        const entry = {
          q: question.trim(),
          a: data.answer,
          abstained: Boolean(data.abstained),
          rewrittenQuery: data.rewrittenQuery,
          citations: data.citations || [],
          metrics: data.metrics || null,
        };
        setQaThread((prev) => [...prev, entry]);
        setExpandedCitationsIdx(qaThread.length);
        setQuestion("");
      } else {
        toast.error(data.message || "RAG query failed");
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message);
    } finally {
      setAsking(false);
    }
  };

  const handleSummarize = async (requestedMode = summaryMode) => {
    const targetId = activeDocId || selectedDocIds[0] || documents[0]?.id;
    if (!targetId) {
      return toast.error("Index or select a PDF document first");
    }
    try {
      setSummaryMode(requestedMode);
      setSummarizing(true);
      setRightTab("notes");
      const token = await getToken();
      const { data } = await axios.post(
        "/api/ai/rag/summarize",
        { docId: targetId, mode: requestedMode },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (data.success) {
        setSummaryContent(data.content);
        setSummaryTitle(`${data.title} (${requestedMode})`);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message);
    } finally {
      setSummarizing(false);
    }
  };

  const handleEvaluateRag = async () => {
    const targetId = activeDocId || selectedDocIds[0] || documents[0]?.id;
    if (!targetId) {
      return toast.error("Select an indexed PDF to evaluate");
    }
    try {
      setEvaluating(true);
      setRightTab("eval");
      const token = await getToken();
      const { data } = await axios.post(
        "/api/ai/rag/evaluate",
        { docId: targetId },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (data.success) {
        setEvalReport(data.report);
      } else {
        toast.error(data.message || "Evaluation failed");
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="h-full overflow-y-scroll p-6 text-[#18181B]">
      <div className="max-w-6xl">
        <ProGateNotice featureLabel="Hybrid RAG Knowledge Base (pgvector + Gemini Embeddings + Eval)" />
      </div>

      <div className="flex flex-wrap items-start gap-5">
        {/* Left Sidebar: Upload/Index + Knowledge Base Selector + Quick Doc Actions */}
        <div className="w-full max-w-md space-y-4">
          <form
            onSubmit={handleIndexPdf}
            className="rounded-md border border-[#E5E2DC] bg-white p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#EEECE6] pb-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-[#B45309]" />
                <h1 className="text-base font-semibold">
                  Knowledge Base Indexer
                </h1>
              </div>
              <span className="font-mono-label rounded border border-[#E7D8AF] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-medium text-[#B45309]">
                PGVECTOR · RRF
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#3D3B37]">
                Upload PDF Document (up to 10MB)
              </label>
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                className="mt-1.5 w-full rounded-md border border-[#D4D0C7] bg-[#FAF9F7] px-3 py-2 text-xs text-[#4C4A44] outline-none focus:border-[#18181B]"
              />
              <p className="mt-1 text-[11px] text-[#6E6B63]">
                Splits pages into overlapping windows, computes 768d embeddings
                (`gemini-embedding-001`), and indexes HNSW + GIN full-text search.
              </p>
            </div>

            <button
              type="submit"
              disabled={indexing || !isPro || !pdfFile}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#27272A] disabled:opacity-50 cursor-pointer"
            >
              {indexing ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {indexing ? "Chunking & Embedding..." : "Index PDF to Knowledge Base"}
            </button>

            {indexNotice && (
              <p className="font-mono-label rounded border border-[#E7D8AF] bg-[#FFFBEB] px-3 py-2 text-[11px] text-[#78350F]">
                {indexNotice}
              </p>
            )}
          </form>

          {/* Document Scope Card */}
          <div className="rounded-md border border-[#E5E2DC] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#EEECE6] pb-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C5A54]">
                Indexed PDFs ({documents.length})
              </p>
              <span className="font-mono-label text-[11px] text-[#B45309]">
                {selectedDocIds.length > 0
                  ? `${selectedDocIds.length} active`
                  : "All active"}
              </span>
            </div>

            {loadingDocs ? (
              <p className="text-xs text-[#6E6B63]">Loading indexed documents...</p>
            ) : documents.length === 0 ? (
              <p className="text-xs text-[#6E6B63]">
                No PDFs indexed yet. Upload one above to run Hybrid RAG search or
                benchmarks.
              </p>
            ) : (
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {documents.map((doc) => {
                  const checked = selectedDocIds.includes(doc.id);
                  const isActive = activeDocId === doc.id;
                  return (
                    <div
                      key={doc.id}
                      onClick={() => setActiveDocId(doc.id)}
                      className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs cursor-pointer transition ${
                        isActive
                          ? "border-[#18181B] bg-[#FAF9F7]"
                          : "border-[#E5E2DC] bg-white hover:border-[#C8C3B8]"
                      }`}
                    >
                      <label
                        className="flex min-w-0 flex-1 items-start gap-2 cursor-pointer"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDocSelection(doc.id)}
                          className="mt-0.5 accent-[#18181B]"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#18181B]">
                            {doc.title}
                          </p>
                          <p className="font-mono-label text-[10px] text-[#6E6B63]">
                            {doc.page_count} pgs · {doc.chunk_count} chunks
                          </p>
                        </div>
                      </label>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteDoc(doc.id);
                        }}
                        aria-label="Delete indexed document"
                        className="rounded p-1 text-[#7A776F] hover:bg-red-50 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick Document Tools on Active PDF */}
            <div className="border-t border-[#EEECE6] pt-3 space-y-2">
              <p className="font-mono-label text-[10px] uppercase tracking-wider text-[#6E6B63]">
                Generate From Active PDF
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PDF_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    disabled={summarizing || !isPro || !documents.length}
                    onClick={() => handleSummarize(m.id)}
                    className="rounded border border-[#D4D0C7] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#18181B] hover:border-[#18181B] disabled:opacity-45 cursor-pointer"
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Workspace: RAG Chat + Notes + Evaluation Benchmark */}
        <div className="flex min-h-[540px] max-h-[720px] w-full max-w-2xl flex-1 flex-col rounded-md border border-[#E5E2DC] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEECE6] pb-3">
            <div className="flex items-center gap-1.5">
              {[
                { id: "rag", label: "RAG Chat & Citations", Icon: BookOpen },
                { id: "notes", label: "Summary / Notes", Icon: Database },
                { id: "eval", label: "RAG Eval Benchmark", Icon: Activity },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRightTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    rightTab === id
                      ? "border-[#18181B] bg-[#18181B] text-white"
                      : "border-[#E5E2DC] bg-[#FAF9F7] text-[#5C5A54] hover:border-[#18181B]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {rightTab === "rag" && (
            <>
              <div className="mt-4 flex-1 space-y-4 overflow-y-scroll pr-1 text-sm">
                {qaThread.length === 0 ? (
                  <div className="flex h-72 flex-col items-center justify-center gap-2 text-center text-sm text-[#7A776F]">
                    <BookOpen className="h-8 w-8 text-[#B5B1A7]" />
                    <p className="max-w-md">
                      Ask grounded questions across one or multiple indexed PDFs.
                      Every response runs query rewriting + pgvector cosine + GIN
                      full-text Reciprocal Rank Fusion and shows cited chunks.
                    </p>
                  </div>
                ) : (
                  qaThread.map((item, idx) => {
                    const showCitations = expandedCitationsIdx === idx;
                    return (
                      <div
                        key={idx}
                        className="rounded-md border border-[#E5E2DC] bg-[#FAF9F7] p-4 space-y-2.5"
                      >
                        <div className="space-y-1">
                          <p className="font-semibold text-[#18181B]">
                            Q: {item.q}
                          </p>
                          {item.rewrittenQuery &&
                            item.rewrittenQuery !== item.q && (
                              <p className="font-mono-label text-[10px] text-[#6E6B63]">
                                Rewritten search query: {item.rewrittenQuery}
                              </p>
                            )}
                        </div>

                        <div
                          className={`reset-tw text-sm ${
                            item.abstained ? "text-[#78350F]" : ""
                          }`}
                        >
                          <Markdown>{item.a}</Markdown>
                        </div>

                        {item.metrics && (
                          <div className="border-t border-[#E5E2DC] pt-2.5 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono-label text-[10px] text-[#5C5A54]">
                                Embed {item.metrics.embedMs}ms · Hybrid DB{" "}
                                {item.metrics.searchMs}ms · Gen{" "}
                                {item.metrics.generateMs}ms · Top Sim{" "}
                                {item.metrics.topSimilarity} · FTS Hits{" "}
                                {item.metrics.hybridHits}/{item.metrics.chunksRetrieved}
                              </span>
                              {item.citations.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedCitationsIdx(
                                      showCitations ? null : idx,
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded border border-[#D4D0C7] bg-white px-2 py-0.5 text-[11px] font-medium text-[#18181B] cursor-pointer"
                                >
                                  {showCitations ? (
                                    <>
                                      Hide Context <ChevronUp className="h-3 w-3" />
                                    </>
                                  ) : (
                                    <>
                                      Retrieved Context ({item.citations.length}){" "}
                                      <ChevronDown className="h-3 w-3" />
                                    </>
                                  )}
                                </button>
                              )}
                            </div>

                            {showCitations && item.citations.length > 0 && (
                              <div className="space-y-2 pt-1">
                                {item.citations.map((c) => (
                                  <div
                                    key={c.chunkId}
                                    className="rounded border border-[#E5E2DC] bg-white p-2.5 text-xs space-y-1"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono-label text-[10px] text-[#6E6B63]">
                                      <span className="font-semibold text-[#B45309]">
                                        #{c.rank} · {c.docTitle} · Page {c.pageNumber}
                                      </span>
                                      <span>
                                        cos={c.cosineSim} · fts={c.ftsScore} · rrf=
                                        {c.rrfScore}
                                      </span>
                                    </div>
                                    <p className="text-[#4C4A44] leading-relaxed">
                                      {c.excerpt}...
                                    </p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleAskRag}
                className="mt-4 flex gap-2 border-t border-[#EEECE6] pt-3"
              >
                <input
                  type="text"
                  value={question}
                  disabled={asking || !isPro}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask across selected PDFs (follow-ups supported)..."
                  className="flex-1 rounded-md border border-[#D4D0C7] bg-[#FAF9F7] px-3 py-2 text-xs outline-none focus:border-[#18181B] focus:bg-white disabled:opacity-55"
                />
                <button
                  type="submit"
                  disabled={asking || !isPro || !question.trim()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#18181B] px-3.5 py-2 text-xs font-medium text-white disabled:opacity-50 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  {asking ? "Retrieving..." : "Ask RAG"}
                </button>
              </form>
            </>
          )}

          {rightTab === "notes" && (
            <div className="mt-4 flex flex-1 flex-col overflow-hidden">
              {summarizing ? (
                <div className="flex flex-1 items-center justify-center gap-2 text-sm text-[#5C5A54]">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-[#18181B] border-t-transparent" />
                  Sampling document chunks and drafting notes...
                </div>
              ) : !summaryContent ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-sm text-[#7A776F]">
                  <p>
                    Click Executive Summary, Key Takeaways, or Study Flashcards on
                    the left to generate structured notes across all pages.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#EEECE6]">
                    <p className="truncate text-xs font-semibold text-[#5C5A54]">
                      {summaryTitle}
                    </p>
                    <div className="flex items-center gap-2">
                      <CopyButton text={summaryContent} />
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile("quickai-rag-notes.md", summaryContent)
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#4C4A44] hover:border-[#18181B] cursor-pointer"
                      >
                        <Download className="h-3 w-3" /> .md
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex-1 overflow-y-scroll text-sm">
                    <div className="reset-tw">
                      <Markdown>{summaryContent}</Markdown>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {rightTab === "eval" && (
            <div className="mt-4 flex flex-1 flex-col overflow-y-scroll space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E5E2DC] bg-[#FAF9F7] p-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#18181B]">
                    Automated Retrieval Evaluation (Hybrid RRF vs Dense-Only)
                  </h2>
                  <p className="mt-0.5 text-xs text-[#5C5A54]">
                    Generates synthetic fact probes from evenly spaced chunks in
                    your active PDF and scores Hit Rate@5 and MRR@5 live.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={evaluating || !isPro || !documents.length}
                  onClick={handleEvaluateRag}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#18181B] px-3.5 py-2 text-xs font-medium text-white disabled:opacity-50 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  {evaluating ? "Evaluating..." : "Run RAG Eval"}
                </button>
              </div>

              {evalReport && (
                <div className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-md border border-[#E5E2DC] bg-white p-3.5">
                      <p className="font-mono-label text-[10px] uppercase text-[#6E6B63]">
                        Hit Rate@5 (Hybrid vs Dense)
                      </p>
                      <p className="mt-1 text-xl font-semibold text-[#18181B]">
                        {evalReport.hybridHitRate5}%{" "}
                        <span className="text-xs font-normal text-[#6E6B63]">
                          vs {evalReport.denseHitRate5}%
                        </span>
                      </p>
                    </div>
                    <div className="rounded-md border border-[#E5E2DC] bg-white p-3.5">
                      <p className="font-mono-label text-[10px] uppercase text-[#6E6B63]">
                        MRR@5 (Hybrid vs Dense)
                      </p>
                      <p className="mt-1 text-xl font-semibold text-[#B45309]">
                        {evalReport.hybridMrr5}{" "}
                        <span className="text-xs font-normal text-[#6E6B63]">
                          vs {evalReport.denseMrr5}
                        </span>
                      </p>
                    </div>
                    <div className="rounded-md border border-[#E5E2DC] bg-white p-3.5">
                      <p className="font-mono-label text-[10px] uppercase text-[#6E6B63]">
                        Avg DB Search Latency
                      </p>
                      <p className="mt-1 text-xl font-semibold text-[#18181B]">
                        {evalReport.avgSearchMs} ms
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-md border border-[#E5E2DC]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E5E2DC] bg-[#F3F1ED] text-[#5C5A54]">
                        <tr>
                          <th className="px-3 py-2 font-medium">Probe Question</th>
                          <th className="px-3 py-2 font-medium">Page</th>
                          <th className="px-3 py-2 font-medium">Hybrid Rank</th>
                          <th className="px-3 py-2 font-medium">Dense Rank</th>
                          <th className="px-3 py-2 font-medium">Sim</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EEECE6]">
                        {evalReport.cases.map((c, idx) => (
                          <tr key={idx} className="bg-white">
                            <td className="px-3 py-2 text-[#18181B]">
                              {c.question}
                            </td>
                            <td className="font-mono-label px-3 py-2 text-[#5C5A54]">
                              p.{c.targetPage}
                            </td>
                            <td className="font-mono-label px-3 py-2 font-semibold text-[#B45309]">
                              {c.hybridRank ? `#${c.hybridRank}` : "Miss"}
                            </td>
                            <td className="font-mono-label px-3 py-2 text-[#5C5A54]">
                              {c.denseRank ? `#${c.denseRank}` : "Miss"}
                            </td>
                            <td className="font-mono-label px-3 py-2 text-[#5C5A54]">
                              {c.topSimilarity}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PdfAssistant;
