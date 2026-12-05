import { useNavigate } from "react-router-dom";
import { AiToolsData } from "../assets/assets";
import { useClerk, useUser } from "@clerk/react";
import { ArrowRight } from "lucide-react";

const AiTools = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const { openSignIn } = useClerk();

  return (
    <section id="tools" className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5E2DC] pb-6 md:flex-row md:items-end">
        <div>
          <p className="font-mono-label text-xs uppercase tracking-wider text-[#B45309]">
            Studio Modules
          </p>
          <h2 className="font-serif-display mt-2 text-3xl text-[#18181B] sm:text-4xl">
            Eight focused tools, zero clutter.
          </h2>
        </div>
        <p className="max-w-md text-sm text-[#5C5A54]">
          Every generation is stored in your workspace history so you can
          revisit, copy, export, or publish outputs anytime.
        </p>
      </div>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {AiToolsData.map((tool) => (
          <button
            type="button"
            key={tool.title}
            onClick={() => (user ? navigate(tool.path) : openSignIn())}
            className="group flex flex-col justify-between rounded-lg border border-[#E5E2DC] bg-white p-6 text-left transition hover:border-[#18181B] cursor-pointer"
          >
            <div>
              <div className="flex items-center justify-between">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E2DC] bg-[#FAF9F7]"
                  style={{ color: tool.accent }}
                >
                  <tool.Icon className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-1.5">
                  {tool.proOnly && (
                    <span className="font-mono-label rounded border border-[#E7D8AF] bg-[#FFFBEB] px-1.5 py-0.5 text-[9px] font-semibold text-[#B45309]">
                      PRO
                    </span>
                  )}
                  <span className="font-mono-label rounded border border-[#E5E2DC] bg-[#FAF9F7] px-2 py-0.5 text-[10px] text-[#5C5A54]">
                    {tool.category}
                  </span>
                </div>
              </div>

              <h3 className="mt-5 text-lg font-semibold text-[#18181B]">
                {tool.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5C5A54]">
                {tool.description}
              </p>
            </div>

            <div className="mt-6 flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
              <span>Open module</span>
              <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};

export default AiTools;
