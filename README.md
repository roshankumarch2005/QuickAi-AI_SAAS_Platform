# QuickAI: Full-Stack AI Content & Media Workspace

A full-stack AI SaaS application built with the PERN stack featuring Clerk Free and Pro billing, PostgreSQL creation history with prompt filtering, streaming writing workflows, and 8 focused AI/media tools.

## Live Deployment
- **Frontend (Vercel):** [https://quick-ai-ai-saas-platform-sigma.vercel.app/](https://quick-ai-ai-saas-platform-sigma.vercel.app/)
- **Backend (Render):** [https://quickai-ai-saas-platform.onrender.com/](https://quickai-ai-saas-platform.onrender.com/)

## Features
- **Resume Career Studio (Pro):** PDF text extraction (`pdf-parse`), ATS scoring, optional job-description keyword matching, STAR bullet rewrites, tailored cover letters, and mock interview prep via Gemini
- **Article Writer & Content Pipeline:** Long-form Markdown drafting (free tier allowance included), with live SSE streaming, inline Pro refinement tools (`Shorten`, `More Technical`, `LinkedIn Post`, `Polish Flow`), and one-click cover prompt handoff on Pro
- **Blog Title Generator:** Category-targeted headline generation with direct one-click handoff into Article Writer
- **PDF & Notes Q&A (Pro):** Upload papers or notes to generate executive summaries, key takeaways, study flashcards, and grounded follow-up Q&A
- **Code Reviewer & Refactorer (Pro):** Inspect snippets for bugs, edge cases, complexity bottlenecks, cleaner refactors, and unit tests
- **Image Generator (Pro):** Text-to-image synthesis via Clipdrop API stored on Cloudinary
- **Background & Object Removal (Pro):** Server-side image transformations via Cloudinary paired with an interactive Before/After comparison slider and PNG export
- **Workspace Dashboard & Community Gallery:** Filterable Neon PostgreSQL history with Markdown/PNG downloads, publish/private toggles, deletion, and persistent community likes

## Tech Stack
- **Frontend:** React 19, Vite, Tailwind CSS v4, Lucide Icons
- **Backend:** Node.js, Express 5
- **Database:** PostgreSQL (Neon Serverless)
- **Auth & Billing:** Clerk (`@clerk/react`, `@clerk/express`)
- **AI & Media:** Gemini API (`gemini-3.1-flash-lite` via OpenAI-compatible SDK), Clipdrop API, Cloudinary, `pdf-parse`
