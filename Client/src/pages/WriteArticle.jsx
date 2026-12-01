import { Edit, SquarePen } from "lucide-react";
import { useState } from "react";
import axios from "axios";
import { useAuth } from "@clerk/react";
import toast from "react-hot-toast";
import Markdown from "react-markdown";
import CopyButton from "../components/CopyButton";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const ARTICLE_LENGTHS = [
  { length: 800, min: 500, max: 800, text: "Short (500–800 words)" },
  { length: 1200, min: 800, max: 1200, text: "Medium (800–1200 words)" },
  { length: 1600, min: 1200, max: 1600, text: "Long (1200+ words)" },
];

const WriteArticle = () => {
  const [selectedLength, setSelectedLength] = useState(ARTICLE_LENGTHS[0]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState("");

  const { getToken } = useAuth();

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
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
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
          <SquarePen className="h-5 w-5 text-[#B45309]" />
          <h1 className="text-lg font-semibold">Article Writer</h1>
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
            <Edit className="h-4 w-4" />
          )}
          Generate Article
        </button>
      </form>

      <div className="flex min-h-96 max-h-[640px] w-full max-w-xl flex-1 flex-col rounded-md border border-[#E5E2DC] bg-white p-5">
        <div className="flex items-center justify-between border-b border-[#EEECE6] pb-3.5">
          <div className="flex items-center gap-2">
            <Edit className="h-4 w-4 text-[#B45309]" />
            <h2 className="text-lg font-semibold">Draft Output</h2>
          </div>
          {content && <CopyButton text={content} />}
        </div>

        {!content ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center text-sm text-[#7A776F]">
            <Edit className="h-8 w-8 text-[#B5B1A7]" />
            <p>Enter a topic and generate a Markdown article.</p>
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
