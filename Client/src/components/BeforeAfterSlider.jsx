import { useState } from "react";

const BeforeAfterSlider = ({ beforeUrl, afterUrl, afterAlt = "Processed image" }) => {
  const [position, setPosition] = useState(50);
  const [viewMode, setViewMode] = useState("split"); // split | final

  if (!beforeUrl || viewMode === "final") {
    return (
      <div className="space-y-3">
        {beforeUrl && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode("split")}
              className="rounded border border-[#D4D0C7] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#18181B] hover:border-[#18181B] cursor-pointer"
            >
              Show Before / After Slider
            </button>
          </div>
        )}
        <img
          src={afterUrl}
          alt={afterAlt}
          className="w-full rounded-md border border-[#E5E2DC]"
        />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono-label text-[11px] text-[#5C5A54]">
          Drag slider to compare original vs processed
        </span>
        <button
          type="button"
          onClick={() => setViewMode("final")}
          className="rounded border border-[#D4D0C7] bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#4C4A44] hover:border-[#18181B] cursor-pointer"
        >
          Final Only
        </button>
      </div>

      <div className="relative w-full overflow-hidden rounded-md border border-[#E5E2DC] bg-[#F3F1ED] select-none">
        <img
          src={afterUrl}
          alt={afterAlt}
          className="block w-full h-auto"
        />

        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <img
            src={beforeUrl}
            alt="Original upload"
            className="block w-full h-full object-cover"
          />
        </div>

        <div
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[#18181B]"
          style={{ left: `${position}%` }}
        >
          <div className="absolute top-1/2 -left-3 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded border border-[#18181B] bg-white text-[10px] font-semibold text-[#18181B] shadow-xs">
            ::
          </div>
        </div>

        <span className="font-mono-label pointer-events-none absolute top-2.5 left-2.5 rounded border border-[#E5E2DC] bg-white/90 px-2 py-0.5 text-[10px] font-medium text-[#18181B]">
          BEFORE
        </span>
        <span className="font-mono-label pointer-events-none absolute top-2.5 right-2.5 rounded border border-[#E5E2DC] bg-white/90 px-2 py-0.5 text-[10px] font-medium text-[#B45309]">
          AFTER
        </span>

        <input
          type="range"
          min={0}
          max={100}
          value={position}
          aria-label="Before and after comparison position"
          onChange={(e) => setPosition(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
    </div>
  );
};

export default BeforeAfterSlider;
