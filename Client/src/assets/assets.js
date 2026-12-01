import logo from "./logo.svg";
import {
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
    title: "Resume Reviewer",
    category: "CAREER",
    description:
      "Extract text from PDF resumes and get structured ATS scoring, gap analysis, and actionable bullet feedback.",
    Icon: FileText,
    accent: "#B45309",
    path: "/ai/review-resume",
  },
  {
    title: "Article Writer",
    category: "WRITING",
    description:
      "Draft long-form articles tailored to target word counts with clean Markdown formatting ready to publish.",
    Icon: SquarePen,
    accent: "#18181B",
    path: "/ai/write-article",
  },
  {
    title: "Blog Title Generator",
    category: "IDEATION",
    description:
      "Generate ten distinct headline angles across technology, business, education, and editorial niches.",
    Icon: Hash,
    accent: "#92400E",
    path: "/ai/blog-titles",
  },
  {
    title: "Image Generation",
    category: "MEDIA",
    description:
      "Turn text prompts and style presets into high-resolution assets backed by Clipdrop and Cloudinary.",
    Icon: Image,
    accent: "#18181B",
    path: "/ai/generate-images",
  },
  {
    title: "Background Removal",
    category: "MEDIA",
    description:
      "Isolate subjects from product shots or portraits cleanly using server-side Cloudinary transformations.",
    Icon: Eraser,
    accent: "#B45309",
    path: "/ai/remove-background",
  },
  {
    title: "Object Removal",
    category: "MEDIA",
    description:
      "Specify any unwanted element in an uploaded photo and remove it cleanly while preserving context.",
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
