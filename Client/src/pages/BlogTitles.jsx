import { Hash } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@clerk/react";
import toast from "react-hot-toast";
import Markdown from "react-markdown";
import axios from "axios";
import CopyButton from "../components/CopyButton";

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

const BlogTitles = () => {
  const [selectedCategory, setSelectedCategory] = useState("General");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState("");

  const { getToken } = useAuth();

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

  return (
    <div className="flex h-full flex-wrap items-start gap-5 overflow-y-scroll p-6 text-[#161615]">
      <form
        onSubmit={onSubmitHandler}
        className="w-full max-w-lg rounded-md border border-[#E5E2DC] bg-white p-5"
      >
        <div className="flex items-center gap-2.5 border-b border-[#EEECE6] pb-3.5">
          <Hash className="h-5 w-5 text-[#14532D]" />
          <h1 className="text-lg font-semibold">Blog Title Generator</h1>
        </div>

        <label className="mt-5 block text-sm font-medium text-[#3D3B37]">
          Keywords
        </label>
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          type="text"
          className="mt-2 w-full rounded-md border border-[#D4D0C7] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#14532D] focus:bg-white"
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
                  ? "border-[#14532D] bg-[#EDF5F0] text-[#14532D]"
                  : "border-[#E5E2DC] bg-white text-[#5C5A54] hover:border-[#161615]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <button
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-[#14532D] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#0F3F22] disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <Hash className="h-4 w-4" />
          )}
          Generate Titles
        </button>
      </form>

      <div className="flex min-h-96 max-h-[640px] w-full max-w-xl flex-1 flex-col rounded-md border border-[#E5E2DC] bg-white p-5">
        <div className="flex items-center justify-between border-b border-[#EEECE6] pb-3.5">
          <div className="flex items-center gap-2">
            <Hash className="h-4 w-4 text-[#14532D]" />
            <h2 className="text-lg font-semibold">Generated Titles</h2>
          </div>
          {content && <CopyButton text={content} />}
        </div>

        {!content ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center text-sm text-[#7A776F]">
            <Hash className="h-8 w-8 text-[#B5B1A7]" />
            <p>Pick a category and topic to generate 10 headline options.</p>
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
