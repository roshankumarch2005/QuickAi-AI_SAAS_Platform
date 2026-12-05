import { Code2, Download } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@clerk/react";
import axios from "axios";
import toast from "react-hot-toast";
import Markdown from "react-markdown";
import CopyButton from "../components/CopyButton";
import ProGateNotice from "../components/ProGateNotice";
import { downloadTextFile, useIsProPlan } from "../utils/studioHelpers";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const LANGUAGES = [
  "Auto",
  "JavaScript / React",
  "TypeScript",
  "Python",
  "C / C++",
  "SQL",
];

const FOCUS_MODES = [
  { id: "review", label: "Bug & Edge-Case Review" },
  { id: "refactor", label: "Clean Refactor" },
  { id: "explain", label: "Explain Step-by-Step" },
  { id: "tests", label: "Unit Tests" },
];

const CodeReviewer = () => {
  const [language, setLanguage] = useState("Auto");
  const [focus, setFocus] = useState("review");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState("");

  const { getToken } = useAuth();
  const isPro = useIsProPlan();

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const { data } = await axios.post(
        "/api/ai/code-review",
        { code, language, focus },
        { headers: { Authorization: `Bearer ${await getToken()}` } },
      );

      if (data.success) {
        setContent(data.content);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full overflow-y-scroll p-6 text-[#18181B]">
      <div className="max-w-6xl">
        <ProGateNotice featureLabel="Code Reviewer & Refactorer" />
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <form
          onSubmit={onSubmitHandler}
          className="w-full max-w-lg rounded-md border border-[#E5E2DC] bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2.5 border-b border-[#EEECE6] pb-3.5">
            <div className="flex items-center gap-2.5">
              <Code2 className="h-5 w-5 text-[#B45309]" />
              <h1 className="text-lg font-semibold">Code Reviewer &amp; Refactorer</h1>
            </div>
            <span className="font-mono-label rounded border border-[#E7D8AF] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-medium text-[#B45309]">
              PRO
            </span>
          </div>

          <div className="mt-4">
            <label className="block text-sm font-medium text-[#3D3B37]">
              Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#D4D0C7] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#18181B]"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <p className="mt-4 text-sm font-medium text-[#3D3B37]">Analysis Mode</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {FOCUS_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setFocus(m.id)}
                className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  focus === m.id
                    ? "border-[#18181B] bg-[#FFFBEB] text-[#B45309]"
                    : "border-[#E5E2DC] bg-white text-[#5C5A54] hover:border-[#18181B]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <label className="mt-4 block text-sm font-medium text-[#3D3B37]">
            Source Snippet
          </label>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={10}
            placeholder="Paste function, component, query, or algorithm here..."
            className="font-mono-label mt-2 mb-5 w-full rounded-md border border-[#D4D0C7] bg-[#FAF9F7] p-3 text-xs leading-relaxed outline-none focus:border-[#18181B] focus:bg-white"
            required
          />

          <button
            disabled={loading || !isPro}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#27272A] disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Code2 className="h-4 w-4" />
            )}
            Analyze Code
          </button>
        </form>

        <div className="flex min-h-96 max-h-[700px] w-full max-w-2xl flex-1 flex-col rounded-md border border-[#E5E2DC] bg-white p-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#EEECE6] pb-3.5">
            <div className="flex items-center gap-2">
              <Code2 className="h-4 w-4 text-[#B45309]" />
              <h2 className="text-lg font-semibold">Review Output</h2>
            </div>
            {content && (
              <div className="flex items-center gap-2">
                <CopyButton text={content} />
                <button
                  type="button"
                  onClick={() => downloadTextFile("quickai-code-review.md", content)}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#4C4A44] hover:border-[#18181B] cursor-pointer"
                >
                  <Download className="h-3 w-3" /> .md
                </button>
              </div>
            )}
          </div>

          {!content ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center text-sm text-[#7A776F]">
              <Code2 className="h-8 w-8 text-[#B5B1A7]" />
              <p>
                Paste a snippet to find edge-case bugs, complexity bottlenecks,
                clean refactors, or test cases.
              </p>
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
    </div>
  );
};

export default CodeReviewer;
