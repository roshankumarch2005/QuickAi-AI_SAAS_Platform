import { Show, useClerk, useUser } from "@clerk/react";
import {
  BookOpen,
  Code2,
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
  { to: "/ai", label: "Dashboard", Icon: House, pro: false },
  { to: "/ai/review-resume", label: "Resume Studio", Icon: FileText, pro: true },
  { to: "/ai/write-article", label: "Write Article", Icon: SquarePen, pro: false },
  { to: "/ai/blog-titles", label: "Blog Titles", Icon: Hash, pro: false },
  { to: "/ai/pdf-qa", label: "PDF & Notes Q&A", Icon: BookOpen, pro: true },
  { to: "/ai/code-review", label: "Code Reviewer", Icon: Code2, pro: true },
  { to: "/ai/generate-images", label: "Generate Images", Icon: Image, pro: true },
  { to: "/ai/remove-background", label: "Remove Background", Icon: Eraser, pro: true },
  { to: "/ai/remove-object", label: "Remove Object", Icon: Scissors, pro: true },
  { to: "/ai/community", label: "Community", Icon: Users, pro: false },
];

const Sidebar = ({ sidebar, setSidebar }) => {
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();

  if (!user) return null;

  return (
    <aside
      className={`z-20 flex w-60 flex-col justify-between border-r border-[#E5E2DC] bg-[#F3F1ED] transition-all duration-300 ease-in-out max-sm:absolute max-sm:top-14 max-sm:bottom-0 ${
        sidebar ? "translate-x-0" : "max-sm:-translate-x-full"
      }`}
    >
      <div className="w-full overflow-y-auto py-5">
        <div className="px-4 pb-4">
          <div className="flex items-center gap-3 rounded-md border border-[#E2DFD7] bg-white px-3 py-2.5">
            <img
              src={user.imageUrl}
              alt={user.fullName || "User avatar"}
              className="h-9 w-9 rounded-md object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#18181B]">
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
          {navItems.map(({ to, label, Icon, pro }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/ai"}
              onClick={() => setSidebar(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-2 rounded-md px-3 py-2 transition ${
                  isActive
                    ? "border border-[#D6D2C9] bg-white font-semibold text-[#B45309] shadow-2xs"
                    : "border border-transparent hover:bg-[#EAE7DF] hover:text-[#18181B]"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3 truncate">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? "text-[#B45309]" : "text-[#6E6B63]"
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </span>
                  {pro && (
                    <span className="font-mono-label rounded border border-[#E7D8AF] bg-[#FFFBEB] px-1.5 py-0.5 text-[9px] font-medium text-[#B45309]">
                      PRO
                    </span>
                  )}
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
          className="text-left text-xs font-medium text-[#4C4A44] hover:text-[#18181B] cursor-pointer"
        >
          Account &amp; Billing
        </button>

        <LogOut
          onClick={signOut}
          title="Sign out"
          className="h-4 w-4 cursor-pointer text-[#6E6B63] transition hover:text-[#18181B]"
        />
      </div>
    </aside>
  );
};

export default Sidebar;
