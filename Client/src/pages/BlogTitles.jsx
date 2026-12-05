import { ArrowRight, Download, Hash } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/react";
import toast from "react-hot-toast";
import Markdown from "react-markdown";
import axios from "axios";
import CopyButton from "../components/CopyButton";
import { downloadTextFile } from "../utils/studioHelpers";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const BLOG_CATEGORIES = [
  "General",
  "Technology",
  "Business",
  "Health",
  "Lifestyle",
  "Education",
  "Travel",
  "Food",
];

function extractTitleLines(markdownText) {
  if (!markdownText) return [];
  return markdownText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^\d+[.)]\s+/.test(line))
    .map((line) =>
      line
        .replace(/^\d+[.)]\s+/, "")
        .replace(/^\*\*|\*\*$/g, "")
        .replace(/^"|"$/g, "")
        .trim(),
    )
    .filter(Boolean);
}

const BlogTitles = () => {
  const [selectedCategory, setSelectedCategory] = useState("General");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState("");

  const { getToken } = useAuth();
  const navigate = useNavigate();

  const parsedTitles = useMemo(() => extractTitleLines(content), [content]);

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    try {
      setLoading(true);
      const prompt = `Generate 10 creative and catchy blog title ideas
for the keyword "${input}" in the category "${selectedCategory}".
Return only the titles as a numbered list.
Each title must be unique and engaging.`;
      const { data } = await axios.post(
        "/api/ai/generate-blog-title",
        { prompt },
        { headers: { Authorization: `Bearer ${await getToken()}` } },
      );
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

  const draftFromTitle = (title) => {
    navigate("/ai/write-article", {
      state: {
        prefillTopic: title,
        category: selectedCategory,
      },
    });
  };

  return (
    <div className="flex h-full flex-wrap items-start gap-5 overflow-y-scroll p-6 text-[#18181B]">
      <form
        onSubmit={onSubmitHandler}
        className="w-full max-w-lg rounded-md border border-[#E5E2DC] bg-white p-5"
      >
        <div className="flex items-center gap-2.5 border-b border-[#EEECE6] pb-3.5">
          <Hash className="h-5 w-5 text-[#B45309]" />
          <h1 className="text-lg font-semibold">Blog Title Generator</h1>
        </div>

        <label className="mt-5 block text-sm font-medium text-[#3D3B37]">
          Keywords
        </label>
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          type="text"
          className="mt-2 w-full rounded-md border border-[#D4D0C7] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#18181B] focus:bg-white"
          placeholder="e.g., PostgreSQL indexing strategies..."
          required
        />

        <p className="mt-5 text-sm font-medium text-[#3D3B37]">Category</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {BLOG_CATEGORIES.map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => setSelectedCategory(item)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                selectedCategory === item
                  ? "border-[#18181B] bg-[#FFFBEB] text-[#B45309]"
                  : "border-[#E5E2DC] bg-white text-[#5C5A54] hover:border-[#18181B]"
              }`}
            >
              {item}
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
            <Hash className="h-4 w-4" />
          )}
          Generate Titles
        </button>
      </form>

      <div className="flex min-h-96 max-h-[660px] w-full max-w-xl flex-1 flex-col rounded-md border border-[#E5E2DC] bg-white p-5">
        <div className="flex items-center justify-between gap-2 border-b border-[#EEECE6] pb-3.5">
          <div className="flex items-center gap-2">
            <Hash className="h-4 w-4 text-[#B45309]" />
            <h2 className="text-lg font-semibold">Generated Titles</h2>
          </div>
          {content && (
            <div className="flex items-center gap-2">
              <CopyButton text={content} />
              <button
                type="button"
                onClick={() => downloadTextFile("quickai-titles.md", content)}
                className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#4C4A44] hover:border-[#18181B] hover:text-[#18181B] cursor-pointer"
              >
                <Download className="h-3 w-3" /> .md
              </button>
            </div>
          )}
        </div>

        {!content ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center text-sm text-[#7A776F]">
            <Hash className="h-8 w-8 text-[#B5B1A7]" />
            <p>Enter keywords and click Generate Titles to get headline ideas.</p>
          </div>
        ) : parsedTitles.length > 0 ? (
          <div className="mt-4 flex-1 space-y-2 overflow-y-scroll pr-1">
            <p className="font-mono-label text-[11px] text-[#6E6B63] mb-2">
              Click Draft Article on any title to continue writing
            </p>
            {parsedTitles.map((title, idx) => (
              <div
                key={`${idx}-${title.slice(0, 20)}`}
                className="flex items-center justify-between gap-3 rounded-md border border-[#E5E2DC] bg-[#FAF9F7] px-3.5 py-2.5"
              >
                <p className="text-sm font-medium text-[#18181B]">
                  <span className="font-mono-label mr-2 text-xs text-[#6E6B63]">
                    {idx + 1}.
                  </span>
                  {title}
                </p>
                <button
                  type="button"
                  onClick={() => draftFromTitle(title)}
                  className="inline-flex shrink-0 items-center gap-1 rounded border border-[#D4D0C7] bg-white px-2.5 py-1 text-xs font-semibold text-[#B45309] transition hover:border-[#18181B] cursor-pointer"
                >
                  Draft Article <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            ))}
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

export default BlogTitles;
