import { NextResponse } from "next/server"
import OpenAI from "openai"

import { episodes, getEpisodeById } from "@/data/episodes"
import {
  buildTranscriptPlaintext,
  formatClock,
  groundAiCitations,
} from "@/lib/transcript"
import type { AiCitation } from "@/types/episode"

type ChatRequestBody = {
  question: string
  episodeId: string
  searchScope: "episode" | "all"
  clientRequestId: string
}

function buildCorpus(episodeId: string, searchScope: "episode" | "all"): string {
  if (searchScope === "all") {
    return episodes
      .map((e) => `### ${e.title} (${e.id})\n${buildTranscriptPlaintext(e)}`)
      .join("\n\n")
  }
  const ep = getEpisodeById(episodeId)
  if (!ep) return ""
  return buildTranscriptPlaintext(ep)
}

function parseAssistantJson(raw: string): {
  answer: string
  citations: AiCitation[]
} {
  let trimmed = raw.trim()
  if (trimmed.startsWith("```")) {
    trimmed = trimmed
      .replace(/^```(?:json)?\s*\n?/i, "")
      .replace(/\n?```\s*$/i, "")
      .trim()
  }
  const parsed = JSON.parse(trimmed) as {
    answer?: string
    citations?: Array<{
      startSeconds?: number
      timestamp?: string
      label?: string
      excerpt?: string
    }>
  }
  const answer =
    typeof parsed.answer === "string"
      ? parsed.answer
      : "I could not format the model response."
  const citationsRaw = Array.isArray(parsed.citations) ? parsed.citations : []
  const citations: AiCitation[] = citationsRaw
    .filter(
      (c) =>
        typeof c?.startSeconds === "number" &&
        Number.isFinite(c.startSeconds) &&
        typeof c?.label === "string"
    )
    .slice(0, 3)
    .map((c) => ({
      startSeconds: c.startSeconds as number,
      timestamp:
        typeof c.timestamp === "string" && c.timestamp.length > 0
          ? c.timestamp
          : formatClock(Math.floor(c.startSeconds as number)),
      label: c.label as string,
      excerpt: typeof c.excerpt === "string" ? c.excerpt : "",
    }))
  return { answer, citations }
}

export async function POST(request: Request) {
  let body: ChatRequestBody
  try {
    body = (await request.json()) as ChatRequestBody
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body", clientRequestId: "" },
      { status: 400 }
    )
  }

  const { question, episodeId, searchScope, clientRequestId } = body
  if (!question?.trim()) {
    return NextResponse.json(
      { error: "Missing question", clientRequestId: clientRequestId ?? "" },
      { status: 400 }
    )
  }

  const episodeKey = typeof episodeId === "string" ? episodeId.trim() : ""
  const selectedEpisode = getEpisodeById(episodeKey)
  if (!episodeKey || !selectedEpisode) {
    return NextResponse.json(
      {
        error: "Unknown or missing episode",
        clientRequestId: clientRequestId ?? "",
      },
      { status: 400 }
    )
  }

  const corpus = buildCorpus(
    episodeKey,
    searchScope === "all" ? "all" : "episode"
  )
  if (!corpus) {
    return NextResponse.json(
      {
        ok: false,
        answer: "I do not see a transcript for that episode.",
        citations: [],
        clientRequestId: clientRequestId ?? "",
      },
      { status: 200 }
    )
  }

  const apiKey = process.env.OPENAI_API_KEY

  console.log("apiKey", apiKey)

  if (!apiKey) {
    return NextResponse.json({
      ok: false,
      answer:
        "I could not generate an AI answer right now. Please try again. (Missing OPENAI_API_KEY.)",
      citations: [],
      clientRequestId: clientRequestId ?? "",
    })
  }

  const openai = new OpenAI({ apiKey })

  const system = `You are CastPoint AI. The user asks a question about a video episode. Your job is to search the transcript (both transcriptText and each timed segment in transcript[]) find the best matching evidence, then answer briefly.

The corpus follows a Loom-style layout:
1) transcriptStatus — whether timed captions exist.
2) transcriptText — one concatenated string (skim for global topic).
3) transcript[] — ordered segments with startSeconds, endSeconds, text. This is the source of truth for quotes and timestamps.

Process:
- Search segments whose text answers the question (not only the first lines).
- If nothing relevant, answer EXACTLY: "I do not see enough evidence in this episode transcript to answer that." and citations must be [].

Rules for JSON output (STRICT JSON only):
- Keys: answer (string), citations (array, max 3 items).
- Each citation: startSeconds (number — MUST equal the chosen segment's startSeconds from the corpus), timestamp (string "MM:SS" matching that moment), label (very short), excerpt (MUST be copied verbatim as a contiguous substring from that same segment's text only — no invention).
- Do not output two citations that use the same segment's startSeconds unless the excerpts are clearly different quotes from that segment; prefer distinct moments in the video for each citation.
- If search scope is "all episodes", you may read all corpora for context, but every citation MUST still use startSeconds from the selectedEpisodeId transcript only.

Keep answer to 3–6 sentences.`

  const user = `searchScope: ${searchScope}
selectedEpisodeId: ${episodeKey}

TRANSCRIPT CORPUS:
${corpus}

QUESTION:
${question.trim()}`

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    })

    const raw = completion.choices[0]?.message?.content
    if (!raw) {
      return NextResponse.json({
        ok: false,
        answer:
          "I could not generate an AI answer right now. Please try again.",
        citations: [],
        clientRequestId: clientRequestId ?? "",
      })
    }

    let parsed: { answer: string; citations: AiCitation[] }
    try {
      parsed = parseAssistantJson(raw)
    } catch {
      return NextResponse.json({
        ok: false,
        answer:
          "I could not generate an AI answer right now. Please try again.",
        citations: [],
        clientRequestId: clientRequestId ?? "",
      })
    }

    const NO_EVIDENCE =
      "I do not see enough evidence in this episode transcript to answer that."
    if (parsed.answer.trim() === NO_EVIDENCE) {
      parsed.citations = []
    } else {
      parsed.citations = groundAiCitations(selectedEpisode, parsed.citations)
    }

    return NextResponse.json({
      ok: true,
      answer: parsed.answer,
      citations: parsed.citations,
      clientRequestId: clientRequestId ?? "",
    })
  } catch {
    return NextResponse.json({
      ok: false,
      answer:
        "I could not generate an AI answer right now. Please try again.",
      citations: [],
      clientRequestId: clientRequestId ?? "",
    })
  }
}
