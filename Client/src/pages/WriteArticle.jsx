import { ArrowRight, Download, SquarePen, Wand2 } from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { useAuth } from "@clerk/react";
import toast from "react-hot-toast";
import Markdown from "react-markdown";
import CopyButton from "../components/CopyButton";
import {
  downloadTextFile,
  streamAiRequest,
  useIsProPlan,
} from "../utils/studioHelpers";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const ARTICLE_LENGTHS = [
  { length: 800, min: 500, max: 800, text: "Short (500 to 800 words)" },
  { length: 1200, min: 800, max: 1200, text: "Medium (800 to 1200 words)" },
  { length: 1600, min: 1200, max: 1600, text: "Long (1200+ words)" },
];

const REFINE_MODES = [
  { id: "shorten", label: "Shorten" },
  { id: "technical", label: "More Technical" },
  { id: "linkedin", label: "LinkedIn Post" },
  { id: "grammar", label: "Polish Flow" },
];

const WriteArticle = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [selectedLength, setSelectedLength] = useState(ARTICLE_LENGTHS[0]);
  const [input, setInput] = useState(location.state?.prefillTopic || "");
  const [loading, setLoading] = useState(false);
  const [refining, setRefining] = useState(false);
  const [creatingCover, setCreatingCover] = useState(false);
  const [customInstruction, setCustomInstruction] = useState("");
  const [content, setContent] = useState("");

  const { getToken } = useAuth();
  const isPro = useIsProPlan();

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    try {
      setLoading(true);
      const prompt = `Write a complete article about "${input}".
Requirements:
- The article must be between ${selectedLength.min} to ${selectedLength.max} words
- Write the full article from introduction to conclusion
- Do not cut off mid sentence
- Complete the article fully
- Use simple clear sentences`;

      const token = await getToken();
      if (isPro) {
        setContent("");
        const streamed = await streamAiRequest({
          path: "/api/ai/generate-article",
          body: { prompt, length: selectedLength.length },
          token,
          onDelta: (accumulated) => setContent(accumulated),
        });
        setContent(streamed);
      } else {
        const { data } = await axios.post(
          "/api/ai/generate-article",
          { prompt, length: selectedLength.length },
          { headers: { Authorization: `Bearer ${token}` } },
        );

        if (data.success) {
          setContent(data.content);
        } else {
          toast.error(data.message);
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefine = async (mode, customText = "") => {
    if (!content.trim() || refining) return;
    if (!isPro) {
      return toast.error("Refine actions require the Pro plan.");
    }
    try {
      setRefining(true);
      const token = await getToken();
      const sourceText = content;
      const refined = await streamAiRequest({
        path: "/api/ai/refine-text",
        body: {
          content: sourceText,
          mode,
          customInstruction: customText,
          topic: input,
        },
        token,
        onDelta: (accumulated) => setContent(accumulated),
      });
      setContent(refined);
      if (mode === "custom") setCustomInstruction("");
      toast.success("Draft updated and saved");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setRefining(false);
    }
  };

  const handleCoverHandoff = async () => {
    if (!isPro) {
      return toast.error("Cover image workflow requires the Pro plan.");
    }
    try {
      setCreatingCover(true);
      const token = await getToken();
      const { data } = await axios.post(
        "/api/ai/suggest-cover-prompt",
        { topic: input, excerpt: content.slice(0, 1000) },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (data.success && data.imagePrompt) {
        navigate("/ai/generate-images", {
          state: { prefillPrompt: data.imagePrompt },
        });
      } else {
        toast.error(data.message || "Could not prepare cover prompt");
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setCreatingCover(false);
    }
  };

  return (
    <div className="flex h-full flex-wrap items-start gap-5 overflow-y-scroll p-6 text-[#18181B]">
      <form
        onSubmit={onSubmitHandler}
        className="w-full max-w-lg rounded-md border border-[#E5E2DC] bg-white p-5"
      >
        <div className="flex items-center justify-between gap-2.5 border-b border-[#EEECE6] pb-3.5">
          <div className="flex items-center gap-2.5">
            <SquarePen className="h-5 w-5 text-[#B45309]" />
            <h1 className="text-lg font-semibold">Article Writer</h1>
          </div>
          {isPro && (
            <span className="font-mono-label rounded border border-[#E7D8AF] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-medium text-[#B45309]">
              LIVE STREAM + REFINE
            </span>
          )}
        </div>

        <label className="mt-5 block text-sm font-medium text-[#3D3B37]">
          Article Topic
        </label>
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          type="text"
          className="mt-2 w-full rounded-md border border-[#D4D0C7] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#18181B] focus:bg-white"
          placeholder="e.g., Latency trade-offs in edge AI inference..."
          required
        />

        <p className="mt-5 text-sm font-medium text-[#3D3B37]">Target Length</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {ARTICLE_LENGTHS.map((item) => (
            <button
              type="button"
              key={item.text}
              onClick={() => setSelectedLength(item)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                selectedLength.text === item.text
                  ? "border-[#18181B] bg-[#FFFBEB] text-[#B45309]"
                  : "border-[#E5E2DC] bg-white text-[#5C5A54] hover:border-[#18181B]"
              }`}
            >
              {item.text}
            </button>
          ))}
        </div>

        <button
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#27272A] disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <SquarePen className="h-4 w-4" />
          )}
          Generate Article
        </button>
      </form>

      <div className="flex min-h-96 max-h-[700px] w-full max-w-2xl flex-1 flex-col rounded-md border border-[#E5E2DC] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEECE6] pb-3.5">
          <div className="flex items-center gap-2">
            <SquarePen className="h-4 w-4 text-[#B45309]" />
            <h2 className="text-lg font-semibold">Generated Article</h2>
          </div>
          {content && (
            <div className="flex flex-wrap items-center gap-2">
              <CopyButton text={content} />
              <button
                type="button"
                onClick={() => downloadTextFile("quickai-article.md", content)}
                className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#4C4A44] hover:border-[#18181B] hover:text-[#18181B] cursor-pointer"
              >
                <Download className="h-3 w-3" /> .md
              </button>
              {isPro && (
                <button
                  type="button"
                  disabled={creatingCover}
                  onClick={handleCoverHandoff}
                  className="inline-flex items-center gap-1 rounded-md border border-[#D4D0C7] bg-[#FFFBEB] px-2.5 py-1 text-xs font-semibold text-[#B45309] hover:border-[#18181B] disabled:opacity-50 cursor-pointer"
                >
                  {creatingCover ? "Preparing..." : "Create Cover Image"}
                  <ArrowRight className="h-3 w-3" />
                </button>
              )}
            </div>
          )}
        </div>

        {content && !loading && (
          <div className="mt-3 rounded-md border border-[#E5E2DC] bg-[#FAF9F7] p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-label text-[10px] uppercase tracking-wider text-[#5C5A54]">
                Pro Quick Refine
              </span>
              {!isPro && (
                <span className="font-mono-label text-[10px] text-[#B45309]">
                  PRO PLAN ONLY
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {REFINE_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  disabled={refining || !isPro}
                  onClick={() => handleRefine(m.id)}
                  className="rounded border border-[#D4D0C7] bg-white px-2.5 py-1 text-xs font-medium text-[#18181B] hover:border-[#18181B] disabled:opacity-45 cursor-pointer"
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customInstruction}
                disabled={refining || !isPro}
                onChange={(e) => setCustomInstruction(e.target.value)}
                placeholder={
                  isPro
                    ? "Custom refinement (e.g., Add Python example)..."
                    : "Upgrade to Pro to run inline article refinements"
                }
                className="flex-1 rounded border border-[#D4D0C7] bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#18181B] disabled:opacity-60"
              />
              <button
                type="button"
                disabled={refining || !isPro || !customInstruction.trim()}
                onClick={() => handleRefine("custom", customInstruction)}
                className="inline-flex items-center gap-1 rounded bg-[#18181B] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-45 cursor-pointer"
              >
                <Wand2 className="h-3 w-3" />
                {refining ? "Refining..." : "Apply"}
              </button>
            </div>
          </div>
        )}

        {!content ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center text-sm text-[#7A776F]">
            <SquarePen className="h-8 w-8 text-[#B5B1A7]" />
            <p>Enter a topic and click Generate Article to begin.</p>
          </div>
        ) : (
          <div className="mt-4 flex-1 overflow-y-scroll text-sm">
            <div className="reset-tw">
              <Markdown>{content}</Markdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WriteArticle;
