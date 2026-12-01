import { assets } from "../assets/assets";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useClerk, UserButton, useUser } from "@clerk/react";

const Navbar = () => {
  const navigate = useNavigate();
  const { user } = useUser();
  const { openSignIn } = useClerk();

  return (
    <header className="sticky top-0 z-20 w-full border-b border-[#E5E2DC] bg-[#FAF9F6]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-8">
        <img
          src={assets.logo}
          alt="QuickAI logo"
          className="h-8 cursor-pointer"
          onClick={() => navigate("/")}
        />

        <nav className="hidden items-center gap-7 text-sm font-medium text-[#5C5A54] md:flex">
          <a href="#tools" className="transition hover:text-[#161615]">
            Tools
          </a>
          <a href="#feedback" className="transition hover:text-[#161615]">
            Reviews
          </a>
          <a href="#pricing" className="transition hover:text-[#161615]">
            Pricing
          </a>
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <button
                type="button"
                onClick={() => navigate("/ai")}
                className="flex items-center gap-1.5 rounded-md bg-[#14532D] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#0F3F22] cursor-pointer"
              >
                Open Studio <ArrowRight className="h-4 w-4" />
              </button>
              <UserButton />
            </>
          ) : (
            <button
              type="button"
              onClick={openSignIn}
              className="flex items-center gap-2 rounded-md bg-[#14532D] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#0F3F22] cursor-pointer"
            >
              Sign in <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
