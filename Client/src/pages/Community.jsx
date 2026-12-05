import { useCallback, useEffect, useState } from "react";
import { useAuth, useUser } from "@clerk/react";
import { Download, Heart } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { downloadImageAsset } from "../utils/studioHelpers";

axios.defaults.baseURL = import.meta.env.VITE_BASE_URL;

const Community = () => {
  const [creations, setCreations] = useState([]);
  const { user } = useUser();
  const [loading, setLoading] = useState(true);
  const { getToken } = useAuth();

  const requestPublishedCreations = useCallback(async () => {
    const { data } = await axios.get("/api/user/get-published-creations", {
      headers: { Authorization: `Bearer ${await getToken()}` },
    });
    return data;
  }, [getToken]);

  const fetchCreations = useCallback(async () => {
    try {
      const data = await requestPublishedCreations();
      if (data.success) {
        setCreations(data.creations || []);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }, [requestPublishedCreations]);

  const imageLikeToggle = async (id) => {
    try {
      const { data } = await axios.post(
        "/api/user/toggle-like-creations",
        { id },
        {
          headers: { Authorization: `Bearer ${await getToken()}` },
        },
      );
      if (data.success) {
        toast.success(data.message);
        await fetchCreations();
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  useEffect(() => {
    if (!user) return;
    let ignore = false;

    const loadCreations = async () => {
      try {
        const data = await requestPublishedCreations();
        if (ignore) return;
        if (data.success) {
          setCreations(data.creations || []);
        } else {
          toast.error(data.message);
        }
      } catch (error) {
        if (!ignore) toast.error(error.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadCreations();
    return () => {
      ignore = true;
    };
  }, [user, requestPublishedCreations]);

  return !loading ? (
    <div className="flex h-full flex-col gap-4 overflow-y-scroll p-6">
      <div>
        <h1 className="font-serif-display text-3xl text-[#18181B]">
          Community Gallery
        </h1>
        <p className="text-sm text-[#5C5A54]">
          Public image generations shared by workspace members.
        </p>
      </div>

      {creations.length === 0 ? (
        <div className="rounded-md border border-dashed border-[#D4D0C7] bg-white p-10 text-center text-sm text-[#5C5A54]">
          No public generations published yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {creations.map((creation) => {
            const likes = creation.likes || [];
            const isLiked = user ? likes.includes(user.id) : false;

            return (
              <div
                key={creation.id}
                className="group overflow-hidden rounded-md border border-[#E5E2DC] bg-white"
              >
                <div className="aspect-square overflow-hidden bg-[#F3F1ED]">
                  <img
                    src={creation.content}
                    alt={creation.prompt || "Community AI generation"}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-[#EEECE6] p-3">
                  <p className="line-clamp-2 text-xs text-[#4C4A44]">
                    {creation.prompt}
                  </p>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        downloadImageAsset(
                          creation.content,
                          `quickai-community-${creation.id}.png`,
                        )
                      }
                      aria-label="Download image"
                      className="rounded border border-[#E5E2DC] p-1 text-[#5C5A54] transition hover:border-[#18181B] hover:text-[#18181B] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => imageLikeToggle(creation.id)}
                      className="flex shrink-0 items-center gap-1 rounded border border-[#E5E2DC] px-2 py-1 text-xs font-medium text-[#18181B] transition hover:border-[#18181B] cursor-pointer"
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          isLiked
                            ? "fill-[#DC2626] text-[#DC2626]"
                            : "text-[#6E6B63]"
                        }`}
                      />
                      <span>{likes.length}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  ) : (
    <div className="flex h-full items-center justify-center">
      <span className="h-9 w-9 animate-spin rounded-full border-2 border-[#18181B] border-t-transparent" />
    </div>
  );
};

export default Community;
