import { useState } from "react";
import toast from "react-hot-toast";
import { Check, Copy } from "lucide-react";

const CopyButton = ({ text, stopPropagation = false }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e) => {
    if (stopPropagation) e.stopPropagation();
    navigator.clipboard.writeText(text || "");
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="Copy output"
      className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E2DC] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#4C4A44] transition hover:border-[#161615] hover:text-[#161615] cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#14532D]" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
};

export default CopyButton;
