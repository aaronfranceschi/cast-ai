import type {
  AiCitation,
  Episode,
  SyncedTranscriptCue,
  TranscriptSegment,
} from "@/types/episode"

/**
 * Loom-style `transcriptText`: full narration as one string (what many Loom pipelines
 * pass to LLMs alongside the timed `transcript` array).
 */
export function buildTranscriptText(episode: Episode): string {
  if (episode.transcriptStatus === "unavailable") return ""
  return [...episode.transcript]
    .sort((a, b) => a.startSeconds - b.startSeconds)
    .map((s) => s.text.trim())
    .filter(Boolean)
    .join(" ")
}

/** Sort by time, clamp ends, assign stable ids — used for video sync + transcript list */
export function segmentsToSyncedCues(
  segments: TranscriptSegment[],
  episodeId: string,
  videoDuration: number
): SyncedTranscriptCue[] {
  const sorted = [...segments].sort((a, b) => a.startSeconds - b.startSeconds)
  const safeDuration =
    Number.isFinite(videoDuration) && videoDuration > 0
      ? videoDuration
      : sorted.length > 0
        ? sorted[sorted.length - 1].endSeconds + 30
        : 0

  return sorted.map((seg, index) => {
    let end = Math.max(seg.endSeconds, seg.startSeconds + 0.05)
    if (end > safeDuration && safeDuration > seg.startSeconds) {
      end = Math.max(safeDuration, seg.startSeconds + 0.05)
    }
    return {
      id: `${episodeId}-cue-${index}-${seg.startSeconds}`,
      start: seg.startSeconds,
      end,
      timestamp: formatClock(Math.floor(seg.startSeconds)),
      text: seg.text,
    }
  })
}

export function findActiveCue(
  time: number,
  cues: SyncedTranscriptCue[],
  gapDropSeconds = 180
): SyncedTranscriptCue | null {
  if (cues.length === 0) return null

  const epsilon = 1e-3
  for (const cue of cues) {
    if (time + epsilon >= cue.start && time < cue.end) return cue
  }

  if (time < cues[0].start) return null

  const last = cues[cues.length - 1]
  if (time >= last.end) {
    return time - last.end > gapDropSeconds ? null : last
  }

  let prev: SyncedTranscriptCue | null = null
  for (const cue of cues) {
    if (cue.start <= time) prev = cue
    else break
  }
  if (!prev) return null
  if (time >= prev.end) {
    const gap = time - prev.end
    if (gap > gapDropSeconds) return null
  }
  return prev
}

export function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00"
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

/** Latest `endSeconds` in the episode transcript (seconds). */
export function transcriptTimelineEnd(episode: Episode): number {
  if (episode.transcriptStatus === "unavailable" || episode.transcript.length === 0) {
    return 0
  }
  const sorted = [...episode.transcript].sort(
    (a, b) => a.startSeconds - b.startSeconds
  )
  return sorted[sorted.length - 1].endSeconds
}

/**
 * Corpus for the model: Loom-like `transcript` array + `transcriptText`, plus headers
 * so the assistant treats the body as one full run from t=0 to the end.
 */
export function buildTranscriptPlaintext(episode: Episode): string {
  if (episode.transcriptStatus === "unavailable") {
    return `Episode: ${episode.title}\nTranscript unavailable.`
  }

  const segments = [...episode.transcript].sort(
    (a, b) => a.startSeconds - b.startSeconds
  )
  const transcriptText = buildTranscriptText(episode)

  const header = [
    `FULL TRANSCRIPT (Loom-style: ordered segments from start to end of video)`,
    `Episode: ${episode.title}`,
    `Episode id: ${episode.id}`,
    `transcriptStatus: ${episode.transcriptStatus ?? "success"}`,
    `Segment count: ${segments.length}`,
    "",
    "--- transcriptText (full string, Loom-style) ---",
    transcriptText,
    "",
    "--- transcript[] (each: startSeconds, endSeconds, text) ---",
    "",
    "CITATION_RULES: For each citation, set startSeconds EXACTLY to the startSeconds of the segment that contains your evidence (copy the number from that segment's JSON line). excerpt MUST be a contiguous substring copied only from that segment's text field (not paraphrased).",
    "",
  ].join("\n")

  const body = segments
    .map((seg, i) => {
      const n = i + 1
      return `[#${n}] {"startSeconds":${seg.startSeconds},"endSeconds":${seg.endSeconds}}\n${seg.text}`
    })
    .join("\n\n")

  return `${header}${body}\n\n--- END TRANSCRIPT ---`
}

/** Segment that contains `t`, or last segment at/before `t` if `t` is in a short gap (for grounding AI cites). */
export function findSegmentCoveringTime(
  segments: TranscriptSegment[],
  t: number,
  maxGapAfterSegmentSeconds = 90
): TranscriptSegment | null {
  const sorted = [...segments].sort((a, b) => a.startSeconds - b.startSeconds)
  if (sorted.length === 0 || !Number.isFinite(t)) return null

  for (const s of sorted) {
    if (t >= s.startSeconds && t < s.endSeconds) return s
  }

  if (t < sorted[0].startSeconds) return null

  const last = sorted[sorted.length - 1]
  if (t >= last.endSeconds) {
    return t - last.endSeconds > maxGapAfterSegmentSeconds ? null : last
  }

  let prev: TranscriptSegment | null = null
  for (const s of sorted) {
    if (s.startSeconds <= t) prev = s
    else break
  }
  if (!prev) return null
  if (t >= prev.endSeconds) {
    const gap = t - prev.endSeconds
    if (gap > maxGapAfterSegmentSeconds) return null
  }
  return prev
}

const MAX_EXCERPT = 420

function normalizeExcerptForDedupe(s: string): string {
  return s.trim().replace(/\s+/g, " ").toLowerCase()
}

/** Snap model citations to real transcript rows so seeks + scroll hit the right cue. */
export function groundAiCitations(
  episode: Episode,
  citations: AiCitation[]
): AiCitation[] {
  if (episode.transcriptStatus === "unavailable" || episode.transcript.length === 0) {
    return []
  }

  const out: AiCitation[] = []
  for (const c of citations) {
    if (typeof c?.label !== "string" || !c.label.trim()) continue
    if (typeof c.startSeconds !== "number" || !Number.isFinite(c.startSeconds)) continue

    const seg = findSegmentCoveringTime(episode.transcript, c.startSeconds)
    if (!seg) continue

    const modelExcerpt =
      typeof c.excerpt === "string" ? c.excerpt.trim().replace(/\s+/g, " ") : ""
    let excerpt = modelExcerpt
    if (
      excerpt.length < 12 ||
      !seg.text.toLowerCase().includes(excerpt.slice(0, 12).toLowerCase())
    ) {
      excerpt =
        seg.text.length > MAX_EXCERPT
          ? `${seg.text.slice(0, MAX_EXCERPT - 1)}…`
          : seg.text
    } else if (excerpt.length > MAX_EXCERPT) {
      excerpt = `${excerpt.slice(0, MAX_EXCERPT - 1)}…`
    }

    const groundedStart = seg.startSeconds
    const excerptNorm = normalizeExcerptForDedupe(excerpt)
    if (
      out.some(
        (o) =>
          o.startSeconds === groundedStart &&
          normalizeExcerptForDedupe(o.excerpt) === excerptNorm
      )
    ) {
      continue
    }

    out.push({
      startSeconds: groundedStart,
      timestamp: formatClock(Math.floor(seg.startSeconds)),
      label: c.label.trim(),
      excerpt,
    })
    if (out.length >= 3) break
  }
  return out
}
