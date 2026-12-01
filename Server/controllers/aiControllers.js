import OpenAI from "openai";
import sql from "../config/db.js";
import { v2 as cloudinary } from "cloudinary";
import { clerkClient } from "@clerk/express";
import axios from "axios";
import fs from "fs/promises";
import { PDFParse } from "pdf-parse";

const AI = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

const FREE_USAGE_LIMIT = 10;

async function cleanupTempFile(filePath) {
  if (!filePath) return;
  try {
    await fs.unlink(filePath);
  } catch {
    // Ignore cleanup errors when file was already moved or deleted
  }
}

async function incrementFreeUsageIfNeeded(userId, plan, freeUsage) {
  if (plan === "premium") return;
  const client =
    typeof clerkClient === "function" ? clerkClient() : clerkClient;
  await client.users.updateUser(userId, {
    privateMetadata: {
      free_usage: freeUsage + 1,
    },
  });
}

function handleAiError(res, error) {
  console.error(error);
  if (error.status === 429) {
    return res.json({
      success: false,
      message:
        "Gemini free tier limit reached. Please wait 2 minutes and try again.",
    });
  }
  return res.json({ success: false, message: error.message });
}

// Generate Article or Blog Titles with shared quota + persistence flow
async function generateTextCreation({ req, res, type, maxTokens }) {
  try {
    const { userId } = await req.auth();
    const { prompt } = req.body;
    const plan = req.plan;
    const freeUsage = req.free_usage ?? 0;

    if (!prompt?.trim()) {
      return res.json({ success: false, message: "Prompt is required." });
    }

    if (plan !== "premium" && freeUsage >= FREE_USAGE_LIMIT) {
      return res.json({
        success: false,
        message: "Limit reached. Upgrade to continue.",
      });
    }

    const response = await AI.chat.completions.create({
      model: "gemini-3.1-flash-lite",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: maxTokens,
    });

    const content = response.choices[0].message.content;

    await sql`INSERT INTO creations(user_id, prompt, content, type)
      VALUES (${userId}, ${prompt}, ${content}, ${type})`;

    await incrementFreeUsageIfNeeded(userId, plan, freeUsage);

    res.json({ success: true, content });
  } catch (error) {
    handleAiError(res, error);
  }
}

// Generate Article
export const generateArticle = async (req, res) => {
  const length = Number(req.body.length) || 800;
  return generateTextCreation({
    req,
    res,
    type: "article",
    maxTokens: Math.ceil(length * 3),
  });
};

// AI Blog Title Generator
export const generateBlogTitle = async (req, res) => {
  return generateTextCreation({
    req,
    res,
    type: "blog-title",
    maxTokens: 1800,
  });
};

// Generate Image Using AI (Clipdrop + Cloudinary)
export const generateImage = async (req, res) => {
  try {
    const { userId } = await req.auth();
    const { prompt, publish } = req.body;
    const plan = req.plan;

    if (plan !== "premium") {
      return res.json({
        success: false,
        message: "This feature is only available for premium subscriptions",
      });
    }

    if (!prompt?.trim()) {
      return res.json({ success: false, message: "Prompt is required." });
    }

    const formData = new FormData();
    formData.append("prompt", prompt);
    const { data } = await axios.post(
      "https://clipdrop-api.co/text-to-image/v1",
      formData,
      {
        headers: { "x-api-key": process.env.CLIPDROP_API_KEY },
        responseType: "arraybuffer",
      },
    );

    const base64Image = `data:image/png;base64,${Buffer.from(data, "binary").toString("base64")}`;
    const { secure_url } = await cloudinary.uploader.upload(base64Image);

    await sql`INSERT INTO creations(user_id, prompt, content, type, publish)
      VALUES (${userId}, ${prompt}, ${secure_url}, 'image', ${publish ?? false})`;

    res.json({ success: true, content: secure_url });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  }
};

// Remove Image Background
export const removeImageBackground = async (req, res) => {
  const image = req.file;
  try {
    const { userId } = await req.auth();
    const plan = req.plan;

    if (plan !== "premium") {
      return res.json({
        success: false,
        message: "This feature is only available for premium subscriptions",
      });
    }

    if (!image) {
      return res.json({ success: false, message: "Please upload an image." });
    }

    const { secure_url } = await cloudinary.uploader.upload(image.path, {
      transformation: [
        {
          effect: "background_removal",
          background_removal: "remove_the_background",
        },
      ],
    });

    await sql`INSERT INTO creations(user_id, prompt, content, type)
      VALUES (${userId}, 'Remove background from image', ${secure_url}, 'image')`;

    res.json({ success: true, content: secure_url });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  } finally {
    await cleanupTempFile(image?.path);
  }
};

// Remove Image Object
export const removeImageObject = async (req, res) => {
  const image = req.file;
  try {
    const { userId } = await req.auth();
    const objectName = req.body?.object?.trim();
    const plan = req.plan;

    if (plan !== "premium") {
      return res.json({
        success: false,
        message: "This feature is only available for premium subscriptions",
      });
    }

    if (!image) {
      return res.json({ success: false, message: "Please upload an image." });
    }

    if (!objectName || /\s/.test(objectName)) {
      return res.json({
        success: false,
        message: "Please provide a single object name to remove.",
      });
    }

    const { public_id } = await cloudinary.uploader.upload(image.path);

    const imageUrl = cloudinary.url(public_id, {
      transformation: [{ effect: `gen_remove:${objectName}` }],
      resource_type: "image",
    });

    await sql`INSERT INTO creations(user_id, prompt, content, type)
      VALUES (${userId}, ${`Remove ${objectName} from image`}, ${imageUrl}, 'image')`;

    res.json({ success: true, content: imageUrl });
  } catch (error) {
    console.error(error);
    res.json({ success: false, message: error.message });
  } finally {
    await cleanupTempFile(image?.path);
  }
};

// Review Resume
export const resumeReview = async (req, res) => {
  const resume = req.file;
  let parser;
  try {
    const { userId } = await req.auth();
    const plan = req.plan;

    if (plan !== "premium") {
      return res.json({
        success: false,
        message: "This feature is only available for premium subscriptions",
      });
    }

    if (!resume) {
      return res.json({
        success: false,
        message: "Please upload a resume",
      });
    }

    if (resume.size > 5 * 1024 * 1024) {
      return res.json({
        success: false,
        message: "Resume file size exceeds allowed size (5MB)",
      });
    }

    const dataBuffer = await fs.readFile(resume.path);

    parser = new PDFParse({ data: dataBuffer });
    const pdfData = await parser.getText();

    if (!pdfData?.text?.trim()) {
      return res.json({
        success: false,
        message: "Could not extract text from the uploaded PDF",
      });
    }

    const prompt = `You are an expert technical recruiter and ATS resume reviewer.

Analyze the resume and provide your response in Markdown format.

# Overall Score
Give a score out of 10.

# Strengths
List strengths as bullet points.

# Weaknesses
List weaknesses as bullet points.

# Missing Skills or Sections
List missing items as bullet points.

# ATS Optimization Suggestions
Provide ATS-specific recommendations.

# Final Recommendations
Provide actionable improvements.

Resume Content:

${pdfData.text}
`;

    const response = await AI.chat.completions.create({
      model: "gemini-3.1-flash-lite",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 1800,
    });

    const content = response.choices[0].message.content;

    await sql`INSERT INTO creations(user_id, prompt, content, type)
      VALUES (${userId}, 'Review the uploaded resume', ${content}, 'resume-review')`;

    res.json({ success: true, content });
  } catch (error) {
    handleAiError(res, error);
  } finally {
    if (parser) {
      try {
        await parser.destroy();
      } catch {
        // Ignore parser teardown error
      }
    }
    await cleanupTempFile(resume?.path);
  }
};
