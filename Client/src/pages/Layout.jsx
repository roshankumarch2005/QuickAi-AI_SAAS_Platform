import { Outlet, useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";
import { useState } from "react";
import { ArrowLeft, Menu, X } from "lucide-react";
import Sidebar from "../components/Sidebar";
import { SignIn, useUser } from "@clerk/react";

const Layout = () => {
  const { user } = useUser();
  const navigate = useNavigate();
  const [sidebar, setSidebar] = useState(false);

  return user ? (
    <div className="flex h-screen flex-col items-start justify-start bg-[#FAF9F6]">
      <nav className="flex min-h-14 w-full items-center justify-between border-b border-[#E5E2DC] bg-white px-4 sm:px-8">
        <div className="flex items-center gap-4">
          <img
            src={assets.logo}
            alt="QuickAI logo"
            onClick={() => navigate("/")}
            className="h-7 cursor-pointer"
          />
          <button
            type="button"
            onClick={() => navigate("/")}
            className="hidden items-center gap-1 rounded border border-[#E5E2DC] px-2.5 py-1 text-xs font-medium text-[#5C5A54] transition hover:border-[#161615] hover:text-[#161615] sm:inline-flex cursor-pointer"
          >
            <ArrowLeft className="h-3 w-3" />
            Home
          </button>
        </div>

        {sidebar ? (
          <X
            className="h-6 w-6 cursor-pointer text-[#4C4A44] sm:hidden"
            onClick={() => setSidebar(false)}
          />
        ) : (
          <Menu
            onClick={() => setSidebar(true)}
            className="h-6 w-6 cursor-pointer text-[#4C4A44] sm:hidden"
          />
        )}
      </nav>
      <div className="flex h-[calc(100vh-56px)] w-full flex-1">
        <Sidebar sidebar={sidebar} setSidebar={setSidebar} />
        <div className="flex-1 overflow-hidden bg-[#FAF9F6]">
          <Outlet />
        </div>
      </div>
    </div>
  ) : (
    <div className="flex h-screen items-center justify-center bg-[#FAF9F6]">
      <SignIn />
    </div>
  );
};

export default Layout;
