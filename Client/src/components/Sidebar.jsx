import { Show, useClerk, useUser } from "@clerk/react";
import {
  Eraser,
  FileText,
  Hash,
  House,
  Image,
  LogOut,
  Scissors,
  SquarePen,
  Users,
} from "lucide-react";
import { NavLink } from "react-router-dom";

const navItems = [
  { to: "/ai", label: "Dashboard", Icon: House },
  { to: "/ai/review-resume", label: "Review Resume", Icon: FileText },
  { to: "/ai/write-article", label: "Write Article", Icon: SquarePen },
  { to: "/ai/blog-titles", label: "Blog Titles", Icon: Hash },
  { to: "/ai/generate-images", label: "Generate Images", Icon: Image },
  { to: "/ai/remove-background", label: "Remove Background", Icon: Eraser },
  { to: "/ai/remove-object", label: "Remove Object", Icon: Scissors },
  { to: "/ai/community", label: "Community", Icon: Users },
];

const Sidebar = ({ sidebar, setSidebar }) => {
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();

  if (!user) return null;

  return (
    <aside
      className={`z-20 flex w-60 flex-col justify-between border-r border-[#E5E2DC] bg-[#F4F2ED] transition-all duration-300 ease-in-out max-sm:absolute max-sm:top-14 max-sm:bottom-0 ${
        sidebar ? "translate-x-0" : "max-sm:-translate-x-full"
      }`}
    >
      <div className="w-full py-5">
        <div className="px-4 pb-4">
          <div className="flex items-center gap-3 rounded-md border border-[#E2DFD7] bg-white px-3 py-2.5">
            <img
              src={user.imageUrl}
              alt={user.fullName || "User avatar"}
              className="h-9 w-9 rounded-md object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#161615]">
                {user.fullName}
              </p>
              <p className="font-mono-label text-[11px] text-[#5C5A54]">
                <Show when={{ plan: "premium" }} fallback={<span>Free Tier</span>}>
                  Pro Plan
                </Show>
              </p>
            </div>
          </div>
        </div>

        <p className="font-mono-label px-5 pb-2 text-[10px] uppercase tracking-wider text-[#7A776F]">
          Workspace
        </p>

        <nav className="space-y-1 px-3 text-sm font-medium text-[#4C4A44]">
          {navItems.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/ai"}
              onClick={() => setSidebar(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2 transition ${
                  isActive
                    ? "border border-[#D6D2C9] bg-white font-semibold text-[#14532D] shadow-2xs"
                    : "border border-transparent hover:bg-[#EAE7DF] hover:text-[#161615]"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-[#14532D]" : "text-[#6E6B63]"
                    }`}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="flex w-full items-center justify-between border-t border-[#E5E2DC] px-4 py-3.5">
        <button
          type="button"
          onClick={openUserProfile}
          className="text-left text-xs font-medium text-[#4C4A44] hover:text-[#161615] cursor-pointer"
        >
          Account &amp; Billing
        </button>
        <button
          type="button"
          onClick={signOut}
          aria-label="Sign out"
          className="rounded p-1.5 text-[#6E6B63] transition hover:bg-[#EAE7DF] hover:text-[#161615] cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
