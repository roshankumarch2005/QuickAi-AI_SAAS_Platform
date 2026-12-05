import { BookOpen, Download, Send } from "lucide-react";
import { useState } from "react";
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
  const [pdfFile, setPdfFile] = useState(null);
  const [documentText, setDocumentText] = useState("");
  const [fileTitle, setFileTitle] = useState("");
  const [mode, setMode] = useState("summary");
  const [question, setQuestion] = useState("");
  const [qaThread, setQaThread] = useState([]);
  const [loading, setLoading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [content, setContent] = useState("");

  const { getToken } = useAuth();
  const isPro = useIsProPlan();

  const runDocumentAnalysis = async (requestedMode = mode, followUpQ = "") => {
    if (!pdfFile && !documentText) {
      return toast.error("Upload a PDF document first");
    }
    try {
      if (requestedMode === "qa") {
        setAsking(true);
      } else {
        setLoading(true);
      }

      const formData = new FormData();
      if (pdfFile && !documentText) {
        formData.append("document", pdfFile);
      } else if (pdfFile && requestedMode !== "qa") {
        formData.append("document", pdfFile);
      } else {
        formData.append("documentText", documentText);
      }
      formData.append("mode", requestedMode);
      if (fileTitle || pdfFile?.name) {
        formData.append("fileTitle", fileTitle || pdfFile?.name || "PDF Document");
      }
      if (followUpQ) {
        formData.append("question", followUpQ);
      }

      const { data } = await axios.post("/api/ai/pdf-qa", formData, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (data.success) {
        if (data.documentText) setDocumentText(data.documentText);
        if (data.fileTitle) setFileTitle(data.fileTitle);
        setPdfFile(null);

        if (requestedMode === "qa") {
          setQaThread((prev) => [
            ...prev,
            { q: followUpQ, a: data.content },
          ]);
          setQuestion("");
        } else {
          setContent(data.content);
        }
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message);
    } finally {
      setLoading(false);
      setAsking(false);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    await runDocumentAnalysis(mode);
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    await runDocumentAnalysis("qa", question.trim());
  };

  return (
    <div className="h-full overflow-y-scroll p-6 text-[#18181B]">
      <div className="max-w-6xl">
        <ProGateNotice featureLabel="PDF & Notes Summarizer + Q&A" />
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <form
          onSubmit={onSubmit}
          className="w-full max-w-lg rounded-md border border-[#E5E2DC] bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2.5 border-b border-[#EEECE6] pb-3.5">
            <div className="flex items-center gap-2.5">
              <BookOpen className="h-5 w-5 text-[#B45309]" />
              <h1 className="text-lg font-semibold">PDF &amp; Notes Q&amp;A</h1>
            </div>
            <span className="font-mono-label rounded border border-[#E7D8AF] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-medium text-[#B45309]">
              PRO
            </span>
          </div>

          <label className="mt-5 block text-sm font-medium text-[#3D3B37]">
            Upload Research Paper, Notes, or Report (PDF)
          </label>
          <input
            accept="application/pdf"
            type="file"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              setPdfFile(file);
              if (file) {
                setDocumentText("");
                setFileTitle(file.name);
                setQaThread([]);
              }
            }}
            className="mt-2 w-full rounded-md border border-[#D4D0C7] bg-[#FAF9F7] px-3 py-2 text-sm text-[#4C4A44] outline-none focus:border-[#18181B]"
            required={!documentText}
          />
          <p className="mt-1.5 text-xs text-[#6E6B63]">
            PDF up to 10MB. Extracted text stays loaded in this session for
            instant follow-up questions.
          </p>

          <p className="mt-5 text-sm font-medium text-[#3D3B37]">Output Format</p>
          <div className="mt-2 mb-6 flex flex-wrap gap-2">
            {PDF_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  mode === m.id
                    ? "border-[#18181B] bg-[#FFFBEB] text-[#B45309]"
                    : "border-[#E5E2DC] bg-white text-[#5C5A54] hover:border-[#18181B]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <button
            disabled={loading || !isPro}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#27272A] disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <BookOpen className="h-4 w-4" />
            )}
            Analyze Document
          </button>
        </form>

        <div className="flex min-h-96 max-h-[700px] w-full max-w-2xl flex-1 flex-col rounded-md border border-[#E5E2DC] bg-white p-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#EEECE6] pb-3.5">
            <div className="min-w-0">
              <h2 className="truncate text-lg font-semibold">
                {fileTitle || "Document Analysis"}
              </h2>
            </div>
            {content && (
              <div className="flex items-center gap-2">
                <CopyButton text={content} />
                <button
                  type="button"
                  onClick={() => downloadTextFile("quickai-pdf-notes.md", content)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#4C4A44] hover:border-[#18181B] cursor-pointer"
                >
                  <Download className="h-3 w-3" /> .md
                </button>
              </div>
            )}
          </div>

          {!content && qaThread.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center text-sm text-[#7A776F]">
              <BookOpen className="h-8 w-8 text-[#B5B1A7]" />
              <p>
                Upload any PDF to generate summaries, key notes, study flashcards,
                and grounded Q&amp;A.
              </p>
            </div>
          ) : (
            <div className="mt-4 flex-1 space-y-5 overflow-y-scroll pr-1 text-sm">
              {content && (
                <div className="reset-tw">
                  <Markdown>{content}</Markdown>
                </div>
              )}

              {qaThread.length > 0 && (
                <div className="border-t border-[#E5E2DC] pt-4 space-y-3">
                  <p className="font-mono-label text-[11px] uppercase tracking-wider text-[#B45309]">
                    Follow-Up Questions
                  </p>
                  {qaThread.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-md border border-[#E5E2DC] bg-[#FAF9F7] p-3.5 space-y-2"
                    >
                      <p className="font-semibold text-[#18181B]">Q: {item.q}</p>
                      <div className="reset-tw text-sm">
                        <Markdown>{item.a}</Markdown>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {(documentText || pdfFile) && (
            <form
              onSubmit={handleAsk}
              className="mt-4 flex gap-2 border-t border-[#EEECE6] pt-3"
            >
              <input
                type="text"
                value={question}
                disabled={asking || !isPro}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask a specific question about this PDF..."
                className="flex-1 rounded-md border border-[#D4D0C7] bg-[#FAF9F7] px-3 py-2 text-xs outline-none focus:border-[#18181B] focus:bg-white disabled:opacity-55"
              />
              <button
                type="submit"
                disabled={asking || !isPro || !question.trim()}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#18181B] px-3.5 py-2 text-xs font-medium text-white disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {asking ? "Asking..." : "Ask"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default PdfAssistant;
