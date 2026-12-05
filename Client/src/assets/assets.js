import logo from "./logo.svg";
import {
  BookOpen,
  Code2,
  SquarePen,
  Hash,
  Image,
  Eraser,
  Scissors,
  FileText,
} from "lucide-react";

export const assets = {
  logo,
};

export const AiToolsData = [
  {
    title: "Resume Career Studio",
    category: "CAREER",
    proOnly: true,
    description:
      "ATS scoring, optional job-description keyword matching, STAR bullet rewrites, tailored cover letters, and mock interview prep.",
    Icon: FileText,
    accent: "#B45309",
    path: "/ai/review-resume",
  },
  {
    title: "Article Writer",
    category: "WRITING",
    proOnly: false,
    description:
      "Draft long-form articles cleanly in Markdown, with live streaming, inline refinements, and cover prompt handoff on Pro.",
    Icon: SquarePen,
    accent: "#18181B",
    path: "/ai/write-article",
  },
  {
    title: "Blog Title Generator",
    category: "IDEATION",
    proOnly: false,
    description:
      "Generate ten headline angles across niches and jump straight into Article Writer from any selected title.",
    Icon: Hash,
    accent: "#92400E",
    path: "/ai/blog-titles",
  },
  {
    title: "PDF Hybrid RAG",
    category: "RAG · VECTOR",
    proOnly: true,
    description:
      "Index multi-page PDFs into Neon pgvector (768d), query with Hybrid RRF + citations, and benchmark Hit@5 & MRR@5.",
    Icon: BookOpen,
    accent: "#B45309",
    path: "/ai/pdf-qa",
  },
  {
    title: "Code Reviewer",
    category: "ENGINEERING",
    proOnly: true,
    description:
      "Inspect code snippets for edge-case bugs, time/space complexity, cleaner refactors, and unit test scenarios.",
    Icon: Code2,
    accent: "#18181B",
    path: "/ai/code-review",
  },
  {
    title: "Image Generation",
    category: "MEDIA",
    proOnly: true,
    description:
      "Turn text prompts and style presets into high-resolution assets backed by Clipdrop and Cloudinary.",
    Icon: Image,
    accent: "#18181B",
    path: "/ai/generate-images",
  },
  {
    title: "Background Removal",
    category: "MEDIA",
    proOnly: true,
    description:
      "Isolate subjects from portraits or product shots with an interactive Before/After comparison slider.",
    Icon: Eraser,
    accent: "#B45309",
    path: "/ai/remove-background",
  },
  {
    title: "Object Removal",
    category: "MEDIA",
    proOnly: true,
    description:
      "Specify any unwanted element in an uploaded photo, erase it cleanly, and compare before/after side by side.",
    Icon: Scissors,
    accent: "#3F3F46",
    path: "/ai/remove-object",
  },
];

export const dummyTestimonialData = [
  {
    initials: "AR",
    name: "Ananya Rao",
    title: "Product Marketing Lead",
    content:
      "Having long-form drafting, headline ideation, and quick image cleanup in one place cut our weekly blog prep time in half.",
    rating: 5,
  },
  {
    initials: "KN",
    name: "Karthik Nair",
    title: "Technical Writer",
    content:
      "The workspace stays out of the way. Every article and title batch is saved to PostgreSQL history so I never lose an earlier draft.",
    rating: 5,
  },
  {
    initials: "MK",
    name: "Meera Krishnan",
    title: "Final-Year Engineering Student",
    content:
      "The PDF resume reviewer caught missing impact metrics and ATS formatting issues before campus placement submissions.",
    rating: 4,
  },
];
