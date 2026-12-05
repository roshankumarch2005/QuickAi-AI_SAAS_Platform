import { useEffect, useMemo, useState } from "react";
import { Database, Gem, Layers, Search, Sparkle } from "lucide-react";
import { Show, useAuth } from "@clerk/react";
import CreationItem from "../components/CreationItem";
import axios from "axios";
import toast from "react-hot-toast";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const TYPE_FILTERS = [
  { id: "all", label: "All" },
  { id: "article", label: "Articles" },
  { id: "blog-title", label: "Titles" },
  { id: "image", label: "Images" },
  { id: "resume-review", label: "Resume Studio" },
  { id: "pdf-qa", label: "PDF Q&A" },
  { id: "code-review", label: "Code Reviews" },
];

const Dashboard = () => {
  const [creations, setCreations] = useState([]);
  const [ragDocCount, setRagDocCount] = useState(0);
  const [freeUsage, setFreeUsage] = useState(0);
  const [freeLimit, setFreeLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { getToken } = useAuth();

  useEffect(() => {
    let ignore = false;

    const loadDashboardData = async () => {
      try {
        const { data } = await axios.get("/api/user/get-user-creations", {
          headers: { Authorization: `Bearer ${await getToken()}` },
        });

        if (ignore) return;

        if (data.success) {
          setCreations(data.creations || []);
          setRagDocCount(data.ragDocCount ?? 0);
          setFreeUsage(data.freeUsage ?? 0);
          setFreeLimit(data.freeLimit ?? 10);
        } else {
          toast.error(data.message);
        }
      } catch (error) {
        if (!ignore) toast.error(error.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadDashboardData();
    return () => {
      ignore = true;
    };
  }, [getToken]);

  const handleDelete = async (id) => {
    try {
      const { data } = await axios.delete(`/api/user/creation/${id}`, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
      if (data.success) {
        setCreations((prev) => prev.filter((item) => item.id !== id));
        toast.success("Creation deleted");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleTogglePublish = async (id) => {
    try {
      const { data } = await axios.post(
        "/api/user/toggle-publish-creation",
        { id },
        { headers: { Authorization: `Bearer ${await getToken()}` } },
      );
      if (data.success) {
        setCreations((prev) =>
          prev.map((item) =>
            item.id === id ? { ...item, publish: data.publish } : item,
          ),
        );
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const filteredCreations = useMemo(() => {
    return creations.filter((item) => {
      const matchesType = activeFilter === "all" || item.type === activeFilter;
      const matchesQuery =
        !searchQuery.trim() ||
        item.prompt?.toLowerCase().includes(searchQuery.trim().toLowerCase());
      return matchesType && matchesQuery;
    });
  }, [creations, activeFilter, searchQuery]);

  const distinctModules = useMemo(
    () => new Set(creations.map((c) => c.type)).size,
    [creations],
  );

  return (
    <div className="h-full overflow-y-scroll p-6">
      <div className="mb-6">
        <h1 className="font-serif-display text-3xl text-[#18181B]">
          Workspace Overview
        </h1>
        <p className="text-sm text-[#5C5A54]">
          Review, export, publish, or clean up your saved generations across all
          studio modules.
        </p>
      </div>

      <div className="grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-md border border-[#E5E2DC] bg-white px-5 py-4">
          <div>
            <p className="text-xs font-medium text-[#5C5A54]">Total Outputs</p>
            <p className="mt-1 text-2xl font-semibold text-[#18181B]">
              {creations.length}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E2DC] bg-[#FAF9F7] text-[#B45309]">
            <Sparkle className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-[#E5E2DC] bg-white px-5 py-4">
          <div>
            <p className="text-xs font-medium text-[#5C5A54]">Active Plan</p>
            <p className="mt-1 text-2xl font-semibold text-[#18181B]">
              <Show when={{ plan: "premium" }} fallback={<span>Free</span>}>
                Pro
              </Show>
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E2DC] bg-[#FAF9F7] text-[#B45309]">
            <Gem className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-[#E5E2DC] bg-white px-5 py-4">
          <div>
            <p className="text-xs font-medium text-[#5C5A54]">Modules Used</p>
            <p className="mt-1 text-2xl font-semibold text-[#18181B]">
              {distinctModules}
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E2DC] bg-[#FAF9F7] text-[#1E3A8A]">
            <Layers className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-md border border-[#E5E2DC] bg-white px-5 py-4">
          <div>
            <p className="text-xs font-medium text-[#5C5A54]">
              <Show
                when={{ plan: "premium" }}
                fallback={<span>Free Credits Left</span>}
              >
                RAG Indexed PDFs
              </Show>
            </p>
            <p className="mt-1 text-2xl font-semibold text-[#18181B]">
              <Show
                when={{ plan: "premium" }}
                fallback={<span>{Math.max(0, freeLimit - freeUsage)} / {freeLimit}</span>}
              >
                {ragDocCount}
              </Show>
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E2DC] bg-[#FAF9F7] text-[#B45309]">
            <Database className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Filter & search controls */}
      <div className="mt-8 flex max-w-5xl flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {TYPE_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              onClick={() => setActiveFilter(filter.id)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                activeFilter === filter.id
                  ? "border-[#18181B] bg-[#18181B] text-white"
                  : "border-[#E5E2DC] bg-white text-[#5C5A54] hover:border-[#18181B]"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#8A877F]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by prompt..."
            className="w-full rounded-md border border-[#D4D0C7] bg-white py-1.5 pl-9 pr-3 text-sm text-[#18181B] outline-none focus:border-[#18181B]"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex h-64 items-center justify-center">
          <span className="h-9 w-9 animate-spin rounded-full border-2 border-[#18181B] border-t-transparent" />
        </div>
      ) : filteredCreations.length === 0 ? (
        <div className="mt-6 max-w-5xl rounded-md border border-dashed border-[#D4D0C7] bg-white p-10 text-center text-sm text-[#5C5A54]">
          No creations match the current filter. Try generating from any module in
          the sidebar.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {filteredCreations.map((item) => (
            <CreationItem
              key={item.id}
              item={item}
              onDelete={handleDelete}
              onTogglePublish={handleTogglePublish}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
