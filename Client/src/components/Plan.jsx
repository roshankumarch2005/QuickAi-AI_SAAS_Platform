import { PricingTable } from "@clerk/react";

const Plan = () => {
  return (
    <section id="pricing" className="mx-auto max-w-4xl px-4 py-16 sm:px-8">
      <div className="text-center">
        <p className="font-mono-label text-xs uppercase tracking-wider text-[#B45309]">
          Plans
        </p>
        <h2 className="font-serif-display mt-2 text-3xl text-[#18181B] sm:text-4xl">
          Start free, upgrade when you need media tools.
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-[#5C5A54]">
          Article and blog title generation include a free allowance; Career
          Studio, PDF Hybrid RAG &amp; Eval, Code Reviewer, streaming/refine tools,
          and media utilities unlock on the Pro plan.
        </p>
      </div>
      <div className="mt-10">
        <PricingTable />
      </div>
    </section>
  );
};

export default Plan;
