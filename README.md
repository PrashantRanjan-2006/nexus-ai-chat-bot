# Nexus AI

**Nexus AI** is a full-stack, production-oriented AI assistant platform powered by the **Google Gemini API** (`@google/genai`), built with Next.js App Router, TypeScript, Tailwind CSS, Supabase (PostgreSQL + pgvector + Auth + Storage), and Redis.

## Key Features

- **Real-Time Streaming Chat**: Server-sent events (SSE) streaming with `AbortController` request cancellation, exponential backoff retries, token usage tracking, and multi-turn context management.
- **12 Specialized AI Modes**: General, Coding, Research, Study, Writer, Document Analyzer, Interview Prep, Creative, Data Analyst, Translator (English, Hindi, Hinglish & more), Mathematics, and Business.
- **Configurable Gemini Model Tiers**: Fast, Balanced, Advanced, Voice (Live), and Image Generation modes.
- **Google Search Grounding**: Optional real-time web search toggle displaying verified source links.
- **Function Calling Tool Registry**: Server-validated Zod tools (`calculator`, `unit_converter`, `get_current_datetime`, `generate_chart_data`).
- **Multimodal Document & Image Analysis**: Upload PDF, DOCX, XLSX, CSV, TXT, Markdown, JSON, PNG, JPG, WebP, audio, and video files with server-side parsing and prompt-injection isolation.
- **AI Canvas & Coding Studio**: Split-screen Canvas with Markdown/Mermaid preview, version history, DOCX/PDF export, plus Monaco Editor Coding Studio with sandboxed HTML/CSS/JS live preview.
- **Diagrams & Math**: Validated, DOMPurify-sanitized Mermaid.js diagrams, KaTeX mathematical typesetting, Shiki code highlighting, and Recharts data visualizations.
- **Memory & Custom Assistants**: User-controlled AI memory, temporary chat mode, searchable Prompt Library, and Custom AI Assistants.
- **Voice Assistant**: Speech-to-text, text-to-speech, voice selection, and server-mediated session status.
- **Admin & Usage Dashboard**: Service health monitoring, token/request telemetry, model breakdown charts, and feature flags.
- **PWA Support**: Web App Manifest, custom SVG icon, offline shell, and local draft recovery.

## Technology Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Motion, Lucide React, Zustand, React Markdown, KaTeX, Shiki, Mermaid.js, Recharts, Monaco Editor.
- **Backend**: Node.js, Next.js Route Handlers, `@google/genai`, Zod, `ioredis`, `mammoth`, `exceljs`.
- **Database & Auth**: Supabase (PostgreSQL, `pgvector`, Row Level Security, Auth, Storage).
- **Testing & DevOps**: Vitest, Testing Library, Playwright, ESLint, Prettier, Docker, GitHub Actions.

## Architecture Overview

- `app/api/*`: Authenticated, rate-limited, Zod-validated server endpoints (`GEMINI_API_KEY` never leaves the server).
- `lib/gemini/*`: Model catalog, retry logic, streaming wrapper, Search grounding, image generation, and conversation summarization.
- `lib/tools/*`: Controlled Gemini function-calling registry.
- `lib/security/*`: Redis sliding-window rate limiter (with in-memory fallback), MIME/size file validation, filename sanitization.
- `supabase/migrations/001_initial_schema.sql`: Normalized 17-table schema with `pgvector` embeddings and RLS policies.

## Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable | Description |
| --- | --- |
| `GEMINI_API_KEY` | Server-side Google Gemini API key |
| `GEMINI_FAST_MODEL` | Low-latency Gemini model ID |
| `GEMINI_BALANCED_MODEL` | General-purpose Gemini model ID |
| `GEMINI_ADVANCED_MODEL` | High-capability reasoning Gemini model ID |
| `GEMINI_LIVE_MODEL` | Gemini Live audio model ID |
| `GEMINI_IMAGE_MODEL` | Gemini image generation model ID |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase server-only service role key |
| `REDIS_URL` | Redis connection URL for distributed rate limiting |
| `NEXT_PUBLIC_APP_URL` | Public URL of the deployed application |

## Local Installation & Running

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Docker Local Development

```bash
docker compose up --build
```

## Database Setup (Supabase)

1. Create a Supabase project and enable the `vector` extension.
2. Run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor.
3. Optionally run `supabase/seed.sql` for default system prompts.
4. Create a private storage bucket named `attachments`.

## Testing & Verification

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

## Security Considerations

- `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are strictly server-only.
- Uploaded document text is wrapped in `<untrusted_document>` delimiters to mitigate prompt injection.
- Mermaid SVG output is sanitized with DOMPurify (`securityLevel: "strict"`).
- HTML/CSS/JS live preview runs inside a sandboxed `<iframe sandbox="allow-scripts">`.
- Row Level Security (RLS) isolates all user tables in Supabase.
