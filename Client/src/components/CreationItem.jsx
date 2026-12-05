import { useState } from "react";
import Markdown from "react-markdown";
import toast from "react-hot-toast";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Globe,
  Lock,
  Trash2,
} from "lucide-react";
import { downloadImageAsset, downloadTextFile } from "../utils/studioHelpers";

const CreationItem = ({ item, onDelete, onTogglePublish }) => {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleCopy = (e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(item.content || "");
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = (e) => {
    e.stopPropagation();
    if (item.type === "image") {
      downloadImageAsset(item.content, `quickai-${item.id || "image"}.png`);
    } else {
      downloadTextFile(`quickai-${item.type}-${item.id || "note"}.md`, item.content || "");
    }
  };

  const handleTogglePublishClick = async (e) => {
    e.stopPropagation();
    if (!onTogglePublish || busy) return;
    setBusy(true);
    await onTogglePublish(item.id);
    setBusy(false);
  };

  const handleDeleteClick = async (e) => {
    e.stopPropagation();
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    if (!onDelete || busy) return;
    setBusy(true);
    await onDelete(item.id);
    setBusy(false);
  };

  return (
    <div
      onClick={() => setExpanded(!expanded)}
      className="max-w-5xl cursor-pointer rounded-md border border-[#E5E2DC] bg-white p-4 text-sm transition hover:border-[#C8C3B8]"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-medium text-[#18181B]">{item.prompt}</h2>
          <p className="font-mono-label mt-1 text-xs text-[#6E6B63]">
            {item.type} · {new Date(item.created_at).toLocaleDateString()}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <span className="font-mono-label rounded border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[11px] font-medium text-[#B45309]">
            {item.type}
          </span>

          {item.type === "image" && onTogglePublish && (
            <button
              type="button"
              disabled={busy}
              onClick={handleTogglePublishClick}
              title={item.publish ? "Published to Community (click to make private)" : "Private (click to publish to Community)"}
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                item.publish
                  ? "border-[#18181B] bg-[#FAF9F7] text-[#18181B]"
                  : "border-[#E5E2DC] bg-white text-[#5C5A54] hover:border-[#18181B]"
              }`}
            >
              {item.publish ? (
                <>
                  <Globe className="h-3 w-3 text-[#B45309]" /> Public
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3" /> Private
                </>
              )}
            </button>
          )}

          {item.type !== "image" && (
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy output"
              className="rounded border border-[#E5E2DC] p-1 text-[#5C5A54] transition hover:border-[#18181B] hover:text-[#18181B] cursor-pointer"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#B45309]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={handleDownload}
            aria-label="Download output"
            className="rounded border border-[#E5E2DC] p-1 text-[#5C5A54] transition hover:border-[#18181B] hover:text-[#18181B] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
          </button>

          {onDelete && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDeleteClick}
              aria-label="Delete creation"
              className={`inline-flex items-center gap-1 rounded border p-1 text-[11px] transition cursor-pointer ${
                confirmDelete
                  ? "border-red-600 bg-red-50 px-2 font-medium text-red-700"
                  : "border-[#E5E2DC] text-[#5C5A54] hover:border-red-400 hover:text-red-700"
              }`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {confirmDelete && <span>Confirm</span>}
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
