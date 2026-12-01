import { useState } from "react";
import Markdown from "react-markdown";
import toast from "react-hot-toast";
import { Check, ChevronDown, ChevronUp, Copy } from "lucide-react";

const CreationItem = ({ item }) => {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(item.content || "");
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      onClick={() => setExpanded(!expanded)}
      className="max-w-5xl cursor-pointer rounded-md border border-[#E5E2DC] bg-white p-4 text-sm transition hover:border-[#C8C3B8]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-medium text-[#161615]">{item.prompt}</h2>
          <p className="font-mono-label mt-1 text-xs text-[#6E6B63]">
            {item.type} · {new Date(item.created_at).toLocaleDateString()}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="font-mono-label rounded border border-[#CFE0D5] bg-[#EDF5F0] px-2.5 py-0.5 text-[11px] font-medium text-[#14532D]">
            {item.type}
          </span>
          {item.type !== "image" && (
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy output"
              className="rounded border border-[#E5E2DC] p-1 text-[#5C5A54] transition hover:border-[#161615] hover:text-[#161615]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#14532D]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-[#6E6B63]" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#6E6B63]" />
          )}
        </div>
      </div>

      {expanded && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-4 border-t border-[#EEECE6] pt-4"
        >
          {item.type === "image" ? (
            <img
              src={item.content}
              alt={item.prompt || "Generated asset"}
              className="w-full max-w-md rounded border border-[#E5E2DC]"
            />
          ) : (
            <div className="max-h-96 overflow-y-auto text-sm text-[#2F2E2B]">
              <div className="reset-tw">
                <Markdown>{item.content}</Markdown>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CreationItem;
