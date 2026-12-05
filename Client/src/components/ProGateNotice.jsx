import { Lock } from "lucide-react";
import { Show, useClerk } from "@clerk/react";

const ProGateNotice = ({ featureLabel = "this Pro module" }) => {
  const { openUserProfile } = useClerk();

  return (
    <Show
      when={{ plan: "premium" }}
      fallback={
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#E7D8AF] bg-[#FFFBEB] px-4 py-3 text-xs text-[#78350F]">
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 shrink-0 text-[#B45309]" />
            <span>
              <strong>Pro Plan Required:</strong> {featureLabel} runs on the
              Pro plan.
            </span>
          </div>
          <button
            type="button"
            onClick={() => openUserProfile()}
            className="rounded border border-[#D4D0C7] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#18181B] hover:border-[#18181B] cursor-pointer"
          >
            View Plans
          </button>
        </div>
      }
    >
      {null}
    </Show>
  );
};

export default ProGateNotice;
