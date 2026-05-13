# CastPoint AI (`cast-ai`)

CastPoint AI is a Next.js-based retrieval and transcript intelligence demo built for podcast-style or long-form recording archives. The system combines synchronized transcript playback, transcript-grounded AI chat, semantic retrieval, and timestamp-linked citations so users can ask questions about episode content and jump directly to the relevant spoken moment.

The project is designed around a core requirement common in production podcast RAG systems: responses must stay grounded in transcript data and preserve exact timing references instead of generating generic AI summaries.

---

# Core Features

## Transcript-Synced Playback

* MP4 episode playback with synchronized transcript rendering
* Click any transcript line to seek directly to the spoken moment
* Real-time transcript highlighting during playback
* Structured transcript timing support through `startSeconds`

## Retrieval-Based AI Chat

* OpenAI-powered transcript-grounded Q&A
* Answers generated strictly from transcript context
* Semantic retrieval across transcript chunks
* Optional multi-episode corpus support
* JSON citation responses with timestamp metadata

## Timestamp-Grounded Citations

* Citation cards return:

  * episode reference
  * transcript snippet
  * exact playback timestamp
  * seek position (`startSeconds`)
* Citations can jump directly into the recording timeline
* Built to reduce hallucination risk and improve answer traceability

## Episode Data Pipeline

Episodes are defined through structured JSON metadata:

* episode information
* transcript segments
* timing references
* summaries
* media asset mapping

Transcript utilities and parsing helpers live in:

```bash
src/lib/transcript.ts
```

---

# Tech Stack

* Next.js 15
* React
* TypeScript
* OpenAI API
* Transcript chunking + retrieval pipeline
* JSON-based episode storage
* MP4 media playback
* App Router architecture

---

# Project Structure

| Path                                          | Purpose                               |
| --------------------------------------------- | ------------------------------------- |
| `src/app/page.tsx`                            | Application entry                     |
| `src/components/castpoint/castpoint-demo.tsx` | Main recording + assistant UI         |
| `src/app/api/chat/route.ts`                   | Transcript-grounded AI endpoint       |
| `src/data/episodes/`                          | Episode metadata and transcript data  |
| `src/lib/transcript.ts`                       | Transcript parsing and timing helpers |
| `public/videos/`                              | Episode MP4 assets                    |

---

# Setup

## Requirements

* Node.js 20+
* OpenAI API key

## Install

```bash
npm install
```

## Environment Variables

Create a `.env.local` file:

```env
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-4.1-mini
```

## Run Development Server

```bash
npm run dev
```

Open:

```bash
http://localhost:3000
```

---

# Available Scripts

```bash
npm run dev
npm run build
npm start
npm run lint
```

---

# Architecture Notes

The system is intentionally designed around transcript-grounded retrieval rather than generic conversational memory.

Key implementation considerations:

* transcript chunking while preserving timing metadata
* semantic retrieval over episode segments
* grounded answer generation
* deterministic timestamp citations
* seekable source mapping back into the media timeline

This architecture mirrors the core retrieval patterns typically used in production podcast search, knowledge archive, and media intelligence systems.

---

# License

Private internal project.

Add a `LICENSE` file before open-sourcing.
