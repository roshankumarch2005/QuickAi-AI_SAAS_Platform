import express from "express";
import { auth } from "../middlewares/auth.js";
import { upload } from "../config/multer.js";
import {
  analyzeDocumentPdf,
  evaluateRagPipeline,
  generateArticle,
  generateBlogTitle,
  generateImage,
  getRagDocuments,
  indexRagDocument,
  queryRagKnowledgeBase,
  refineText,
  removeImageBackground,
  removeImageObject,
  removeRagDocument,
  resumeReview,
  reviewCodeSnippet,
  suggestCoverPrompt,
  summarizeRagDocument,
} from "../controllers/aiControllers.js";

const aiRouter = express.Router();

aiRouter.post("/generate-article", auth, generateArticle);
aiRouter.post("/generate-blog-title", auth, generateBlogTitle);
aiRouter.post("/refine-text", auth, refineText);
aiRouter.post("/suggest-cover-prompt", auth, suggestCoverPrompt);
aiRouter.post("/generate-image", auth, generateImage);
aiRouter.post(
  "/remove-image-background",
  auth,
  upload.single("image"),
  removeImageBackground,
);
aiRouter.post(
  "/remove-image-object",
  auth,
  upload.single("image"),
  removeImageObject,
);
aiRouter.post("/resume-review", auth, upload.single("resume"), resumeReview);
aiRouter.post("/pdf-qa", auth, upload.single("document"), analyzeDocumentPdf);
aiRouter.post("/code-review", auth, reviewCodeSnippet);

// Hybrid RAG Knowledge Base routes (Pro only)
aiRouter.get("/rag/documents", auth, getRagDocuments);
aiRouter.post("/rag/index", auth, upload.single("document"), indexRagDocument);
aiRouter.delete("/rag/document/:id", auth, removeRagDocument);
aiRouter.post("/rag/summarize", auth, summarizeRagDocument);
aiRouter.post("/rag/query", auth, queryRagKnowledgeBase);
aiRouter.post("/rag/evaluate", auth, evaluateRagPipeline);

export default aiRouter;
