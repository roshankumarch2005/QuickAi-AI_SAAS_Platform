import sql from "../config/db.js";

export const getUserCreations = async (req, res) => {
  try {
    const { userId } = await req.auth();
    const creations =
      await sql`SELECT * FROM creations WHERE user_id = ${userId} ORDER BY created_at DESC`;

    let ragDocCount = 0;
    try {
      const [row] =
        await sql`SELECT COUNT(*)::int AS cnt FROM rag_documents WHERE user_id = ${userId}`;
      ragDocCount = row?.cnt || 0;
    } catch {
      ragDocCount = 0;
    }

    res.json({
      success: true,
      creations,
      plan: req.plan,
      freeUsage: req.free_usage ?? 0,
      freeLimit: 10,
      ragDocCount,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getPublishedCreations = async (req, res) => {
  try {
    const creations =
      await sql`SELECT * FROM creations WHERE publish = true ORDER BY created_at DESC`;
    res.json({ success: true, creations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const toggleLikeCreation = async (req, res) => {
  try {
    const { userId } = await req.auth();
    const { id } = req.body;

    if (!id) {
      return res
        .status(400)
        .json({ success: false, message: "Creation ID is required" });
    }

    const [creation] = await sql`SELECT * FROM creations WHERE id = ${id}`;

    if (!creation) {
      return res
        .status(404)
        .json({ success: false, message: "Creation not found" });
    }

    const currentLikes = creation.likes || [];
    const userIdStr = userId.toString();
    const hasLiked = currentLikes.includes(userIdStr);

    const updatedLikes = hasLiked
      ? currentLikes.filter((uid) => uid !== userIdStr)
      : [...currentLikes, userIdStr];
    const message = hasLiked ? "Creation Unliked" : "Creation Liked";

    await sql`UPDATE creations SET likes = ${updatedLikes} WHERE id = ${id}`;

    res.json({ success: true, message });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const togglePublishCreation = async (req, res) => {
  try {
    const { userId } = await req.auth();
    const { id } = req.body;

    if (!id) {
      return res
        .status(400)
        .json({ success: false, message: "Creation ID is required" });
    }

    const [updated] = await sql`
      UPDATE creations
      SET publish = NOT COALESCE(publish, false)
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING id, publish
    `;

    if (!updated) {
      return res
        .status(404)
        .json({ success: false, message: "Creation not found" });
    }

    res.json({
      success: true,
      publish: updated.publish,
      message: updated.publish ? "Published to Community" : "Moved to Private",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteUserCreation = async (req, res) => {
  try {
    const { userId } = await req.auth();
    const { id } = req.params;

    if (!id) {
      return res
        .status(400)
        .json({ success: false, message: "Creation ID is required" });
    }

    const [deleted] = await sql`
      DELETE FROM creations
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING id
    `;

    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Creation not found" });
    }

    res.json({ success: true, message: "Creation deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
