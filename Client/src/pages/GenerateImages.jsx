import { ExternalLink, Image as ImageIcon } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import axios from "axios";
import { useAuth } from "@clerk/react";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const IMAGE_STYLES = [
  "Realistic",
  "Editorial Photo",
  "Ghibli style",
  "Anime style",
  "Cartoon style",
  "Fantasy style",
  "3D style",
  "Minimalist",
];

const GenerateImages = () => {
  const [selectedStyle, setSelectedStyle] = useState("Realistic");
  const [input, setInput] = useState("");
  const [publish, setPublish] = useState(false);
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState("");

  const { getToken } = useAuth();

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    try {
      setLoading(true);
      const prompt = `Create a highly detailed image of ${input}. Art style: ${selectedStyle}. Clean composition and high visual clarity.`;

      const { data } = await axios.post(
        "/api/ai/generate-image",
        { prompt, publish },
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
          <ImageIcon className="h-5 w-5 text-[#14532D]" />
          <h1 className="text-lg font-semibold">Image Generator</h1>
        </div>

        <label className="mt-5 block text-sm font-medium text-[#3D3B37]">
          Prompt Description
        </label>
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          rows={4}
          className="mt-2 w-full rounded-md border border-[#D4D0C7] bg-[#FAF9F6] px-3 py-2 text-sm outline-none focus:border-[#14532D] focus:bg-white"
          placeholder="Describe the scene, lighting, and subject..."
          required
        />

        <p className="mt-4 text-sm font-medium text-[#3D3B37]">Style</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {IMAGE_STYLES.map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => setSelectedStyle(item)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                selectedStyle === item
                  ? "border-[#14532D] bg-[#EDF5F0] text-[#14532D]"
                  : "border-[#E5E2DC] bg-white text-[#5C5A54] hover:border-[#161615]"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <label className="my-5 flex cursor-pointer items-center gap-2.5 text-sm text-[#3D3B37]">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-[#D4D0C7] accent-[#14532D]"
            checked={publish}
            onChange={(event) => setPublish(event.target.checked)}
          />
          <span>Publish result to Community showcase</span>
        </label>

        <button
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-[#14532D] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#0F3F22] disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
          ) : (
            <ImageIcon className="h-4 w-4" />
          )}
          Generate Image
        </button>
      </form>

      <div className="flex min-h-96 w-full max-w-xl flex-1 flex-col rounded-md border border-[#E5E2DC] bg-white p-5">
        <div className="flex items-center justify-between border-b border-[#EEECE6] pb-3.5">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#14532D]" />
            <h2 className="text-lg font-semibold">Generated Asset</h2>
          </div>
          {content && (
            <a
              href={content}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#4C4A44] hover:border-[#161615] hover:text-[#161615]"
            >
              Open full <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        {!content ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center text-sm text-[#7A776F]">
            <ImageIcon className="h-8 w-8 text-[#B5B1A7]" />
            <p>Choose a style and generate an image via Clipdrop.</p>
          </div>
        ) : (
          <div className="mt-4">
            <img
              src={content}
              alt={input || "Generated asset"}
              className="w-full rounded-md border border-[#E5E2DC]"
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default GenerateImages;
