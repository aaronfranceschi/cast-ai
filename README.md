# CastPoint AI (`cast-ai`)

CastPoint AI is a Next.js demo for **episode-style recordings**: pick a recording, watch the MP4, read the summary and timed transcript, and ask questions that are answered from the **transcript only** (with jump-to-moment source cards).

## Features

- **Recording column** — Video player, episode summary, and Loom-style `transcript[]` synced to playback; click a line to seek.
- **Assistant column** — Chat against the selected episode (optional “all episodes” corpus in the API); JSON answers with grounded citations and `startSeconds` for seek.
- **Episodes** — Declared in `src/data/episodes/` (JSON + `public/videos/` MP4s). Transcript helpers live in `src/lib/transcript.ts`.

## Requirements

- Node.js 20+ (recommended)
- An [OpenAI](https://platform.openai.com/api-keys) API key for `/api/chat`

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Environment variables — copy `.env.example` to `.env.local` in the project root and set **your own** `OPENAI_API_KEY` (never commit real keys). Optionally set `OPENAI_MODEL` (defaults are described in `src/app/api/chat/route.ts`).

3. Run the dev server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

Other scripts: `npm run build`, `npm start`, `npm run lint`.

## Project layout (high level)

| Path | Role |
|------|------|
| `src/app/page.tsx` | App entry |
| `src/components/castpoint/castpoint-demo.tsx` | Main CastPoint UI |
| `src/app/api/chat/route.ts` | OpenAI transcript-grounded chat |
| `src/data/episodes/` | Episode metadata + transcripts |
| `public/videos/` | Episode MP4 assets |

## Development history (March–April 2026)

This window is documented here as the **product arc** for CastPoint AI (the recording + transcript + grounded assistant experience). In **this** Git clone there may be few or no commits dated strictly inside March–April 2026; treat **`git log --since=2026-03-01 --until=2026-04-30`** as the canonical list when present.

Typical themes for that phase:

- **March** — Episode model (`Episode`, `TranscriptSegment`), corpus formatting for the model, and `/api/chat` contract (strict JSON, citations, grounding helpers).
- **April** — CastPoint UI: episode select, video/transcript sync, assistant panel, citation cards → video seek, and polish (loading states, copy, accessibility touches).

Adjust the narrative to match your own `git log` if your fork’s dates differ.

## Contributors

**Contributors are exactly the people (names and emails) recorded on commits**—see Git, not the README, for the real list:

```bash
git shortlog -sn --all
```

That list is the contributor list: **whoever has commits in this repo**.

If you made a change, commit it with **your** `user.name` and `user.email` so history stays accurate. Editor or AI tools are not listed here as contributors; only commit authors and committers count.

## License

Private project (`"private": true` in `package.json`); add a `LICENSE` file if you open-source it.
