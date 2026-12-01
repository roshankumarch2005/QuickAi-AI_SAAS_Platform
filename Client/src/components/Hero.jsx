import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useClerk, useUser } from "@clerk/react";
import { ArrowUpRight, Play } from "lucide-react";

const previewTabs = [
  {
    id: "resume",
    label: "Resume ATS",
    badge: "PDF PARSE + GEMINI",
    title: "ATS Review — EE23B009_Resume.pdf",
    lines: [
      "Overall Score: 8.5 / 10 — Strong quantified ML metrics.",
      "Strength: 3D medical segmentation benchmarks clearly cited.",
      "Action: Add latency and dataset size to full-stack bullets.",
    ],
  },
  {
    id: "article",
    label: "Article Draft",
    badge: "LONG-FORM MARKDOWN",
    title: "Latency Budgets in Edge Inference Pipelines",
    lines: [
      "Target length: 800–1200 words • Saved to Neon PostgreSQL",
      "1. Why tail latency dominates interactive surgical navigation",
      "2. Depthwise separable convolutions vs. standard 3D kernels",
    ],
  },
  {
    id: "media",
    label: "Media Ops",
    badge: "CLIPDROP + CLOUDINARY",
    title: "Background & Object Isolation Pipeline",
    lines: [
      "Upload -> Auth Check -> Cloudinary Transformation URL",
      "gen_remove: background clutter stripped in single request",
      "Published to Community showcase with persistent like state",
    ],
  },
];

const Hero = () => {
  const { user } = useUser();
  const { openSignIn } = useClerk();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(previewTabs[0]);

  return (
    <section className="border-b border-[#E5E2DC] bg-[#FAF9F6]">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-8 lg:grid-cols-12 lg:items-center lg:py-20">
        {/* Left editorial column */}
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded border border-[#DCD8CF] bg-[#F3F1EC] px-3 py-1 text-xs text-[#4C4A44]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#14532D]" />
            <span className="font-mono-label tracking-wide">
              PERN STACK · GEMINI 3.1 · CLIPDROP · CLOUDINARY
            </span>
          </div>

          <h1 className="font-serif-display mt-6 text-4xl leading-[1.08] tracking-tight text-[#161615] sm:text-5xl lg:text-[58px]">
            Write, edit, and ship visual assets from one calm workspace.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#5C5A54] sm:text-lg">
            QuickAI combines structured long-form writing, PDF resume critique,
            and image editing tools inside a single authenticated studio backed
            by PostgreSQL history.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => (user ? navigate("/ai") : openSignIn())}
              className="inline-flex items-center gap-2 rounded-md bg-[#14532D] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#0F3F22] cursor-pointer"
            >
              {user ? "Go to Workspace" : "Start creating"}
              <ArrowUpRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                window.open(
                  "https://drive.google.com/file/d/1b9ks3cvVoc_RcXoMTZR_rq5RePlqJDUi/view?usp=sharing",
                  "_blank",
                  "noopener,noreferrer",
                )
              }
              className="inline-flex items-center gap-2 rounded-md border border-[#D4D0C7] bg-white px-5 py-3 text-sm font-medium text-[#161615] transition hover:border-[#161615] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Watch walkthrough
            </button>
          </div>
        </div>

        {/* Right interactive workbench preview */}
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-lg border border-[#DCD8CF] bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-[#E5E2DC] bg-[#F4F2ED] px-4 py-2.5">
              <div className="flex items-center gap-1.5">
                {previewTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`rounded px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                      activeTab.id === tab.id
                        ? "bg-white text-[#161615] shadow-2xs border border-[#DCD8CF]"
                        : "text-[#5C5A54] hover:text-[#161615]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="font-mono-label hidden text-[10px] text-[#6B6860] sm:inline">
                PREVIEW
              </span>
            </div>

            <div className="p-5">
              <span className="font-mono-label inline-block rounded border border-[#CFE0D5] bg-[#EDF5F0] px-2 py-0.5 text-[11px] font-medium text-[#14532D]">
                {activeTab.badge}
              </span>
              <h2 className="mt-3 text-base font-semibold text-[#161615]">
                {activeTab.title}
              </h2>
              <div className="mt-4 space-y-2.5 border-t border-[#EEECE6] pt-4">
                {activeTab.lines.map((line) => (
                  <div
                    key={line}
                    className="flex items-start gap-2.5 text-sm text-[#4A4843]"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#14532D]" />
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Grounded architecture strip */}
      <div className="border-t border-[#E5E2DC] bg-[#F4F2ED]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-[#E5E2DC] px-4 sm:px-8 md:grid-cols-4">
          {[
            ["01", "Neon PostgreSQL", "Persistent creation logs"],
            ["02", "Clerk Billing", "Free quota & Pro tiers"],
            ["03", "Gemini 3.1 Lite", "Articles, titles & ATS"],
            ["04", "Clipdrop + Cloudinary", "Generation & transforms"],
          ].map(([num, title, sub]) => (
            <div key={num} className="px-4 py-4">
              <p className="font-mono-label text-[11px] text-[#6E6B63]">
                {num}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-[#161615]">
                {title}
              </p>
              <p className="text-xs text-[#5C5A54]">{sub}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;
