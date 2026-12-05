import { Download, ExternalLink, Image as ImageIcon } from "lucide-react";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import axios from "axios";
import { useAuth } from "@clerk/react";
import ProGateNotice from "../components/ProGateNotice";
import { downloadImageAsset, useIsProPlan } from "../utils/studioHelpers";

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
  const location = useLocation();
  const [selectedStyle, setSelectedStyle] = useState("Editorial Photo");
  const [input, setInput] = useState(location.state?.prefillPrompt || "");
  const [publish, setPublish] = useState(false);
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState("");

  const { getToken } = useAuth();
  const isPro = useIsProPlan();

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
    <div className="h-full overflow-y-scroll p-6 text-[#18181B]">
      <div className="max-w-6xl">
        <ProGateNotice featureLabel="Clipdrop Image Generation" />
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <form
          onSubmit={onSubmitHandler}
          className="w-full max-w-lg rounded-md border border-[#E5E2DC] bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2.5 border-b border-[#EEECE6] pb-3.5">
            <div className="flex items-center gap-2.5">
              <ImageIcon className="h-5 w-5 text-[#B45309]" />
              <h1 className="text-lg font-semibold">Image Generator</h1>
            </div>
            <span className="font-mono-label rounded border border-[#E7D8AF] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-medium text-[#B45309]">
              PRO
            </span>
          </div>

          <label className="mt-5 block text-sm font-medium text-[#3D3B37]">
            Prompt Description
          </label>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={4}
            className="mt-2 w-full rounded-md border border-[#D4D0C7] bg-[#FAF9F7] px-3 py-2 text-sm outline-none focus:border-[#18181B] focus:bg-white"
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
                    ? "border-[#18181B] bg-[#FFFBEB] text-[#B45309]"
                    : "border-[#E5E2DC] bg-white text-[#5C5A54] hover:border-[#18181B]"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <label className="my-5 flex cursor-pointer items-center gap-2.5 text-sm text-[#3D3B37]">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-[#D4D0C7] accent-[#18181B]"
              checked={publish}
              onChange={(event) => setPublish(event.target.checked)}
            />
            <span>Publish result to Community showcase</span>
          </label>

          <button
            disabled={loading || !isPro}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#27272A] disabled:opacity-50 cursor-pointer"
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
          <div className="flex items-center justify-between gap-2 border-b border-[#EEECE6] pb-3.5">
            <div className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-[#B45309]" />
              <h2 className="text-lg font-semibold">Generated Asset</h2>
            </div>
            {content && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadImageAsset(content, "quickai-generated.png")}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#4C4A44] hover:border-[#18181B] hover:text-[#18181B] cursor-pointer"
                >
                  <Download className="h-3 w-3" /> PNG
                </button>
                <a
                  href={content}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#4C4A44] hover:border-[#18181B] hover:text-[#18181B]"
                >
                  Open full <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>

          {!content ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center text-sm text-[#7A776F]">
              <ImageIcon className="h-8 w-8 text-[#B5B1A7]" />
              <p>
                Describe what you want to generate and choose a style preset.
              </p>
            </div>
          ) : (
            <div className="mt-4 overflow-auto">
              <img
                src={content}
                alt="Generated asset preview"
                className="w-full rounded-md border border-[#E5E2DC]"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GenerateImages;
