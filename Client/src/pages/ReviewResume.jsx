import { Download, FileText } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@clerk/react";
import toast from "react-hot-toast";
import axios from "axios";
import Markdown from "react-markdown";
import CopyButton from "../components/CopyButton";
import ProGateNotice from "../components/ProGateNotice";
import { downloadTextFile, useIsProPlan } from "../utils/studioHelpers";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const CAREER_MODES = [
  { id: "ats", label: "ATS & JD Match" },
  { id: "cover-letter", label: "Cover Letter" },
  { id: "interview-prep", label: "Interview Prep" },
];

const ReviewResume = () => {
  const [resumeFile, setResumeFile] = useState(null);
  const [extractedText, setExtractedText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [actionMode, setActionMode] = useState("ats");
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState("");

  const { getToken } = useAuth();
  const isPro = useIsProPlan();

  const runCareerAction = async (requestedMode = actionMode) => {
    if (!resumeFile && !extractedText) {
      return toast.error("Please select a PDF resume first");
    }
    try {
      setLoading(true);
      const formData = new FormData();
      if (resumeFile) {
        formData.append("resume", resumeFile);
      } else {
        formData.append("resumeText", extractedText);
      }
      formData.append("actionMode", requestedMode);
      if (jobDescription.trim()) {
        formData.append("jobDescription", jobDescription.trim());
      }

      const { data } = await axios.post("/api/ai/resume-review", formData, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (data.success) {
        setContent(data.content);
        if (data.extractedText) {
          setExtractedText(data.extractedText);
        }
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || error.message);
    } finally {
      setLoading(false);
    }
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    await runCareerAction(actionMode);
  };

  const handleModeSwitch = async (nextMode) => {
    setActionMode(nextMode);
    if ((resumeFile || extractedText) && content && !loading) {
      await runCareerAction(nextMode);
    }
  };

  return (
    <div className="h-full overflow-y-scroll p-6 text-[#18181B]">
      <div className="max-w-6xl">
        <ProGateNotice featureLabel="Resume Reviewer & Career Studio (JD Match, Cover Letter, Interview Prep)" />
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <form
          onSubmit={onSubmitHandler}
          className="w-full max-w-lg rounded-md border border-[#E5E2DC] bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2.5 border-b border-[#EEECE6] pb-3.5">
            <div className="flex items-center gap-2.5">
              <FileText className="h-5 w-5 text-[#B45309]" />
              <h1 className="text-lg font-semibold">Resume Career Studio</h1>
            </div>
            <span className="font-mono-label rounded border border-[#E7D8AF] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-medium text-[#B45309]">
              PRO
            </span>
          </div>

          <p className="mt-4 text-sm font-medium text-[#3D3B37]">Workflow Mode</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {CAREER_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModeSwitch(m.id)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  actionMode === m.id
                    ? "border-[#18181B] bg-[#FFFBEB] text-[#B45309]"
                    : "border-[#E5E2DC] bg-white text-[#5C5A54] hover:border-[#18181B]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <label className="mt-5 block text-sm font-medium text-[#3D3B37]">
            Upload PDF Resume
          </label>
          <input
            accept="application/pdf"
            onChange={(event) => {
              const file = event.target.files?.[0] || null;
              setResumeFile(file);
              if (file) setExtractedText("");
            }}
            type="file"
            className="mt-2 w-full rounded-md border border-[#D4D0C7] bg-[#FAF9F7] px-3 py-2 text-sm text-[#4C4A44] outline-none focus:border-[#18181B]"
            required={!extractedText}
          />
          <p className="mt-1.5 text-xs text-[#6E6B63]">
            PDF up to 5MB. Once uploaded, switch between ATS, Cover Letter, and
            Interview Prep without re-uploading.
          </p>

          <label className="mt-4 block text-sm font-medium text-[#3D3B37]">
            Target Job Description or Role (Optional)
          </label>
          <textarea
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            rows={4}
            placeholder="Paste job requirements or target role for keyword matching, STAR bullet rewrites, and tailored prep..."
            className="mt-2 mb-5 w-full rounded-md border border-[#D4D0C7] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#18181B] focus:bg-white"
          />

          <button
            disabled={loading || !isPro}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#27272A] disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            {actionMode === "cover-letter"
              ? "Generate Tailored Cover Letter"
              : actionMode === "interview-prep"
              ? "Generate Mock Interview Prep"
              : "Run ATS & JD Analysis"}
          </button>
        </form>

        <div className="flex min-h-96 max-h-[680px] w-full max-w-xl flex-1 flex-col rounded-md border border-[#E5E2DC] bg-white p-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#EEECE6] pb-3.5">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#B45309]" />
              <h2 className="text-lg font-semibold">
                {actionMode === "cover-letter"
                  ? "Tailored Cover Letter"
                  : actionMode === "interview-prep"
                  ? "Interview Prep Guide"
                  : "ATS & Job Match Analysis"}
              </h2>
            </div>
            {content && (
              <div className="flex items-center gap-2">
                <CopyButton text={content} />
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(`quickai-${actionMode}.md`, content)
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#4C4A44] hover:border-[#18181B] hover:text-[#18181B] cursor-pointer"
                >
                  <Download className="h-3 w-3" /> .md
                </button>
              </div>
            )}
          </div>

          {!content ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center text-sm text-[#7A776F]">
              <FileText className="h-8 w-8 text-[#B5B1A7]" />
              <p>
                Upload a PDF resume (and optional job description) to unlock ATS
                scoring, STAR rewrites, cover letter drafting, and interview prep.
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

export default ReviewResume;
