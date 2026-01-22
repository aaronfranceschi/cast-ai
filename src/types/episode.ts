/**
 * Loom-style transcript segment (timed captions): each item is one block with
 * explicit start/end in seconds and the spoken text. Array order = playback order.
 * @see https://dev.loom.com — transcript JSON exports / tooling commonly use this shape
 */
export type TranscriptSegment = {
  startSeconds: number
  endSeconds: number
  text: string
}

/** Built for playback + UI: stable id, numeric range, display timestamp */
export type SyncedTranscriptCue = {
  id: string
  start: number
  end: number
  timestamp: string
  text: string
}

export type Episode = {
  id: string
  title: string
  videoUrl: string
  summary: string[]
  /** Same values Loom uses when transcription exists or not */
  transcriptStatus?: "success" | "unavailable"
  transcript: TranscriptSegment[]
}

export type AiCitation = {
  startSeconds: number
  timestamp: string
  label: string
  excerpt: string
}

export type ChatAssistantMessage = {
  role: "assistant"
  content: string
  citations: AiCitation[]
}

export type ChatUserMessage = {
  role: "user"
  content: string
}

export type ChatMessage = ChatUserMessage | ChatAssistantMessage
