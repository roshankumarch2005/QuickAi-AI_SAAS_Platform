# QuickAI: AI Content, Career & Hybrid RAG Workspace

QuickAI is a full-stack AI workspace built on React, Express, Clerk billing, and Neon Serverless PostgreSQL (`pgvector`), combining writing/media pipelines with multi-document Hybrid RAG search and retrieval evaluation.

## Live Deployments

- **Frontend (Vercel):** [https://quick-ai-ai-saas-platform-sigma.vercel.app](https://quick-ai-ai-saas-platform-sigma.vercel.app)
- **Backend API (Render):** [https://quickai-ai-saas-platform.onrender.com](https://quickai-ai-saas-platform.onrender.com)

## Core Modules

### Writing & Idea Pipeline
- **Blog Title Generator:** Keyword and category-driven title batches with direct one-click handoff into Article Writer.
- **Article Writer:** Markdown long-form drafting (10 free tier uses included), plus live SSE token streaming, inline Pro refine actions (`Shorten`, `More Technical`, `LinkedIn Post`, `Polish Flow`, custom edits), `.md` export, and cover image prompt generation on the Pro plan.

### PDF Hybrid RAG & Evaluation (Pro)
- **Document Indexing (`rag_documents`, `rag_chunks`):** Extracts text page-by-page with `pdf-parse`, splits into overlapping sentence-aligned chunks, deduplicates files by SHA-256 hash, computes 768-dimensional embeddings via `gemini-embedding-001`, and indexes vectors in Neon PostgreSQL (`pgvector`, HNSW cosine index) alongside generated `tsvector` GIN full-text indexes.
- **Hybrid Retrieval & RRF:** Fuses dense vector search and OR-tokenized Postgres full-text search in a single CTE query using Reciprocal Rank Fusion (`1 / (60 + rank)`), preceded by follow-up query rewriting.
- **Grounded Answers & Telemetry:** Answers cite `[doc_title, p.X]`, abstain when top similarity falls below threshold without keyword hits, and expose retrieval chunks, similarity/RRF scores, and latency per stage (`Embed`, `Hybrid DB`, `Gen`).
- **Automated RAG Eval Benchmark:** Generates synthetic chunk-grounded probes on an indexed PDF and scores Hybrid Hit Rate@5 vs. Dense-Only Hit Rate@5, MRR@5, and query latency.

### Career, Engineering & Media Tools (Pro)
- **Resume Career Studio:** PDF resume parsing, ATS scoring, optional job-description keyword gap checks, STAR bullet rewrites, cover letter generation, and interview prep.
- **Code Reviewer & Refactorer:** Audits pasted code for bugs, edge cases, complexity bottlenecks, cleaner refactors, and unit test scenarios.
- **Image Studio:** Clipdrop text-to-image generation plus Cloudinary background and object removal with a side-by-side Before/After comparison slider and PNG download.
- **Dashboard & Community:** Search and filter saved generations (`article`, `blog-title`, `image`, `resume-review`, `pdf-qa`, `code-review`), toggle public/private visibility on images, download `.md`/`.png` outputs, delete items, and browse community creations with likes.

## Project Structure

```text
Quick-AI/
├── Client/    # React 19, Vite, Tailwind CSS v4, Clerk React UI
└── Server/    # Express 5, Neon PostgreSQL + pgvector, Gemini & Clipdrop APIs, Cloudinary
```

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, Axios, React Router, Lucide Icons
- **Backend:** Node.js, Express 5, Multer, `pdf-parse`, OpenAI-compatible Gemini SDK
- **Database:** Neon Serverless PostgreSQL (`pgvector` HNSW + `GIN` full-text indexes)
- **Auth & Media:** Clerk (`@clerk/react`, `@clerk/express`), Clipdrop API, Cloudinary

## Environment Variables

- **`Server/.env`:** `PORT`, `DATABASE_URL`, `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `GEMINI_API_KEY`, `CLIPDROP_API_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY`
- **`Client/.env`:** `VITE_CLERK_PUBLISHABLE_KEY`, `VITE_BASE_URL`
