import { Download, Eraser, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import toast from "react-hot-toast";
import axios from "axios";
import BeforeAfterSlider from "../components/BeforeAfterSlider";
import ProGateNotice from "../components/ProGateNotice";
import { downloadImageAsset, useIsProPlan } from "../utils/studioHelpers";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const RemoveBackground = () => {
  const [input, setInput] = useState(null);
  const [beforePreview, setBeforePreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState("");

  const { getToken } = useAuth();
  const isPro = useIsProPlan();

  useEffect(() => {
    return () => {
      if (beforePreview) URL.revokeObjectURL(beforePreview);
    };
  }, [beforePreview]);

  const handleFileChange = (file) => {
    setInput(file || null);
    if (beforePreview) URL.revokeObjectURL(beforePreview);
    setBeforePreview(file ? URL.createObjectURL(file) : "");
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("image", input);

      const { data } = await axios.post(
        "/api/ai/remove-image-background",
        formData,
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
        <ProGateNotice featureLabel="Background Removal" />
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <form
          onSubmit={onSubmitHandler}
          className="w-full max-w-lg rounded-md border border-[#E5E2DC] bg-white p-5"
        >
          <div className="flex items-center justify-between gap-2.5 border-b border-[#EEECE6] pb-3.5">
            <div className="flex items-center gap-2.5">
              <Eraser className="h-5 w-5 text-[#B45309]" />
              <h1 className="text-lg font-semibold">Background Removal</h1>
            </div>
            <span className="font-mono-label rounded border border-[#E7D8AF] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-medium text-[#B45309]">
              PRO
            </span>
          </div>

          <label className="mt-5 block text-sm font-medium text-[#3D3B37]">
            Upload Image
          </label>
          <input
            accept="image/*"
            onChange={(event) => handleFileChange(event.target.files?.[0])}
            type="file"
            className="mt-2 w-full rounded-md border border-[#D4D0C7] bg-[#FAF9F7] px-3 py-2 text-sm text-[#4C4A44] outline-none focus:border-[#18181B]"
            required
          />
          <p className="mt-1.5 mb-6 text-xs text-[#6E6B63]">
            Supports JPG, PNG, and WebP images.
          </p>

          <button
            disabled={loading || !isPro}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[#18181B] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#27272A] disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            ) : (
              <Eraser className="h-4 w-4" />
            )}
            Remove Background
          </button>
        </form>

        <div className="flex min-h-96 max-h-[680px] w-full max-w-xl flex-1 flex-col rounded-md border border-[#E5E2DC] bg-white p-5">
          <div className="flex items-center justify-between gap-2 border-b border-[#EEECE6] pb-3.5">
            <div className="flex items-center gap-2">
              <Eraser className="h-4 w-4 text-[#B45309]" />
              <h2 className="text-lg font-semibold">Processed Image</h2>
            </div>
            {content && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadImageAsset(content, "quickai-no-bg.png")}
                  className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#4C4A44] hover:border-[#18181B] cursor-pointer"
                >
                  <Download className="h-3 w-3" /> PNG
                </button>
                <a
                  href={content}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-[#E5E2DC] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#4C4A44] hover:border-[#18181B]"
                >
                  Open full <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
          </div>

          {!content ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2.5 text-center text-sm text-[#7A776F]">
              <Eraser className="h-8 w-8 text-[#B5B1A7]" />
              <p>Upload an image to isolate its foreground subject.</p>
            </div>
          ) : (
            <div className="mt-4 overflow-auto">
              <BeforeAfterSlider
                beforeUrl={beforePreview}
                afterUrl={content}
                afterAlt="Background removed result"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RemoveBackground;
