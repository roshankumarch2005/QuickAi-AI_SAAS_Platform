import express from "express";
import { auth } from "../middlewares/auth.js";
import { upload } from "../config/multer.js";
import {
  analyzeDocumentPdf,
  generateArticle,
  generateBlogTitle,
  generateImage,
  refineText,
  removeImageBackground,
  removeImageObject,
  resumeReview,
  reviewCodeSnippet,
  suggestCoverPrompt,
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

export default aiRouter;
