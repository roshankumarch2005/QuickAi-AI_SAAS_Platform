# QuickAI — Full-Stack AI Content & Media Workspace

A full-stack AI SaaS application built with the PERN stack featuring Clerk subscription billing, PostgreSQL creation history with prompt filtering, and 6 AI/media tools.

## Live Deployment
- **Frontend (Vercel)**: [https://quick-ai-ai-saas-platform-sigma.vercel.app/](https://quick-ai-ai-saas-platform-sigma.vercel.app/)
- **Backend (Render)**: [https://quickai-ai-saas-platform.onrender.com/](https://quickai-ai-saas-platform.onrender.com/)
- **Walkthrough Video**: [Google Drive Demo](https://drive.google.com/file/d/1b9ks3cvVoc_RcXoMTZR_rq5RePlqJDUi/view?usp=sharing)

## Features
- **Resume Reviewer** — PDF text extraction (`pdf-parse`) + structured ATS scoring and recommendations via Gemini
- **Article Writer** — Long-form Markdown drafting with configurable target length and clipboard export
- **Blog Title Generator** — Category-targeted headline generation
- **Image Generator** — Text-to-image synthesis via Clipdrop API stored on Cloudinary
- **Background & Object Removal** — Server-side image transformations via Cloudinary
- **Workspace Dashboard & Community Gallery** — Filterable creation history stored in Neon PostgreSQL with persistent likes

## Tech Stack
- **Frontend**: React 19, Vite, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js, Express 5
- **Database**: PostgreSQL (Neon Serverless)
- **Auth & Billing**: Clerk (`@clerk/react`, `@clerk/express`)
- **AI & Media**: Gemini API (via OpenAI-compatible SDK), Clipdrop API, Cloudinary, `pdf-parse`
