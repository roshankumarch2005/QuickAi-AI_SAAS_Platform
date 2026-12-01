import { useState } from "react";
import toast from "react-hot-toast";
import { assets } from "../assets/assets";

const Footer = () => {
  const [email, setEmail] = useState("");

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success("Subscribed to release notes.");
    setEmail("");
  };

  return (
    <footer className="border-t border-[#E5E2DC] bg-[#F3F1ED] text-[#5C5A54]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
        <div className="flex flex-col justify-between gap-10 border-b border-[#DCD8CF] pb-8 md:flex-row">
          <div className="max-w-sm">
            <img className="h-8" src={assets.logo} alt="QuickAI logo" />
            <p className="mt-4 text-sm leading-relaxed">
              A full-stack AI content and media workspace powered by PostgreSQL,
              Clerk, Gemini, Clipdrop, and Cloudinary.
            </p>
          </div>

          <div className="flex flex-col gap-10 sm:flex-row sm:gap-16">
            <div>
              <h3 className="text-sm font-semibold text-[#18181B]">Workspace</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>
                  <a href="#tools" className="hover:text-[#18181B]">
                    Tools
                  </a>
                </li>
                <li>
                  <a href="#feedback" className="hover:text-[#18181B]">
                    Feedback
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-[#18181B]">
                    Pricing
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#18181B]">
                Product Updates
              </h3>
              <p className="mt-2 max-w-xs text-sm">
                Occasional changelog notes on new prompts and image pipelines.
              </p>
              <form onSubmit={handleSubscribe} className="mt-4 flex gap-2">
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-9 w-full max-w-56 rounded-md border border-[#D4D0C7] bg-white px-3 text-sm text-[#18181B] placeholder-[#8A877F] outline-none focus:border-[#18181B]"
                  type="email"
                  placeholder="you@domain.com"
                  required
                />
                <button
                  type="submit"
                  className="h-9 rounded-md bg-[#18181B] px-4 text-sm font-medium text-white transition hover:bg-[#27272A] cursor-pointer"
                >
                  Join
                </button>
              </form>
            </div>
          </div>
        </div>

        <p className="pt-6 text-xs text-[#6E6B63]">
          © {new Date().getFullYear()} QuickAI · Built by Roshan Kumar
          Chellagonda
        </p>
      </div>
    </footer>
  );
};

export default Footer;
