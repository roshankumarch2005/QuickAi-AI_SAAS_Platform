import { FileText } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@clerk/react";
import toast from "react-hot-toast";
import axios from "axios";
import Markdown from "react-markdown";
import CopyButton from "../components/CopyButton";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const ReviewResume = () => {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState("");

  const { getToken } = useAuth();

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("resume", input);

      const { data } = await axios.post("/api/ai/resume-review", formData, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });

      if (data.success) {
        setContent(data.content);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full flex-wrap items-start gap-5 overflow-y-scroll p-6 text-[#18181B]">
      <form
        onSubmit={onSubmitHandler}
        className="w-full max-w-lg rounded-md border border-[#E5E2DC] bg-white p-5"
      >
        <div className="flex items-center gap-2.5 border-b border-[#EEECE6] pb-3.5">
          <FileText className="h-5 w-5 text-[#B45309]" />
          <h1 className="text-lg font-semibold">Resume Reviewer</h1>
        </div>

        <label className="mt-5 block text-sm font-medium text-[#3D3B37]">
          Upload PDF Resume
        </label>
        <input
          accept="application/pdf"
          onChange={(event) => setInput(event.target.files[0])}
          type="file"
          className="mt-2 w-full rounded-md border border-[#D4D0C7] bg-[#FAF9F7] px-3 py-2 text-sm text-[#4C4A44] outline-none focus:border-[#18181B]"
          required
        />
        <p className="mt-1.5 mb-6 text-xs text-[#6E6B63]">
          PDF format up to 5MB. Extracts text via pdf-parse and generates ATS
          recommendations.
        </p>

        <button
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#27272A] disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <FileText className="h-4 w-4" />
          )}
          Review Resume
        </button>
      </form>

      <div className="flex min-h-96 max-h-[640px] w-full max-w-xl flex-1 flex-col rounded-md border border-[#E5E2DC] bg-white p-5">
        <div className="flex items-center justify-between border-b border-[#EEECE6] pb-3.5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#B45309]" />
            <h2 className="text-lg font-semibold">ATS Analysis</h2>
          </div>
          {content && <CopyButton text={content} />}
        </div>

        {!content ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center text-sm text-[#7A776F]">
            <FileText className="h-8 w-8 text-[#B5B1A7]" />
            <p>Upload a PDF resume to receive structured ATS feedback.</p>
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

export default ReviewResume;
