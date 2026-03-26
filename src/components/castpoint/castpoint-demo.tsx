"use client"

import { ArrowUp, Film, Loader2, Sparkles } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { episodes } from "@/data/episodes"
import {
  findActiveCue,
  formatClock,
  segmentsToSyncedCues,
  transcriptTimelineEnd,
} from "@/lib/transcript"
import type {
  AiCitation,
  ChatMessage,
  Episode,
  SyncedTranscriptCue,
} from "@/types/episode"

function useLatestRef<T>(value: T) {
  const ref = React.useRef(value)
  React.useEffect(() => {
    ref.current = value
  }, [value])
  return ref
}

/** Map content length (~seconds) to a base wait in [2000, 5000] ms (cosmetic “analysis”). */
function baseDelayMsFromContentLength(durationSeconds: number): number {
  const minSec = 30
  const maxRefSec = 900
  const t = Math.min(Math.max(durationSeconds, minSec), maxRefSec)
  const u = (t - minSec) / (maxRefSec - minSec)
  return Math.round(2000 + u * 3000)
}

function useRecordingSectionReveal(
  episodeId: string,
  contentLengthSeconds: number
): {
  summaryReady: boolean
  transcriptReady: boolean
} {
  const [summaryReady, setSummaryReady] = React.useState(false)
  const [transcriptReady, setTranscriptReady] = React.useState(false)

  React.useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    if (reduced) {
      setSummaryReady(true)
      setTranscriptReady(true)
      return
    }
    setSummaryReady(false)
    setTranscriptReady(false)

    const base = baseDelayMsFromContentLength(contentLengthSeconds)
    const tSummary = Math.max(500, Math.round(base * 0.45))
    const tTranscript = base

    const a = window.setTimeout(() => setSummaryReady(true), tSummary)
    const b = window.setTimeout(() => setTranscriptReady(true), tTranscript)
    return () => {
      window.clearTimeout(a)
      window.clearTimeout(b)
    }
  }, [episodeId, contentLengthSeconds])

  return { summaryReady, transcriptReady }
}

function SummarySectionSkeleton() {
  return (
    <div aria-busy="true">
      <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden />
        <span>Preparing summary…</span>
      </div>
      <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        Summary
      </h3>
      <div className="space-y-2 pt-0.5">
        <div className="h-3 w-full animate-pulse rounded-md bg-muted/80" />
        <div className="h-3 w-[92%] animate-pulse rounded-md bg-muted/80" />
        <div className="h-3 w-[78%] animate-pulse rounded-md bg-muted/80" />
      </div>
    </div>
  )
}

function TranscriptSectionSkeleton() {
  return (
    <div aria-busy="true">
      <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden />
        <span>Preparing transcript…</span>
      </div>
      <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        Transcript
      </h3>
      <div className="max-h-[min(52vh,26rem)] space-y-2 overflow-hidden rounded-lg border bg-muted/20 p-2">
        {Array.from({ length: 5 }, (_, i) => (
          <div
            key={i}
            className="flex gap-2 rounded-md border border-transparent bg-background/40 px-3 py-2.5"
          >
            <div className="h-3 w-10 shrink-0 animate-pulse rounded bg-muted" />
            <div className="h-3 min-w-0 flex-1 animate-pulse rounded bg-muted/80" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function CastPointDemo() {
  const [selectedEpisodeId, setSelectedEpisodeId] = React.useState(
    episodes[0].id
  )
  const [activeSegmentId, setActiveSegmentId] = React.useState<string | null>(
    null
  )
  const [chatMessages, setChatMessages] = React.useState<ChatMessage[]>([])
  const [isAiLoading, setIsAiLoading] = React.useState(false)
  const pendingSeekRef = React.useRef<number | null>(null)
  const [currentVideoTime, setCurrentVideoTime] = React.useState(0)
  const [videoDuration, setVideoDuration] = React.useState(0)
  const [videoError, setVideoError] = React.useState(false)
  const [question, setQuestion] = React.useState("")

  const videoRef = React.useRef<HTMLVideoElement | null>(null)
  const transcriptScrollRef = React.useRef<HTMLDivElement | null>(null)
  const programmaticScrollRef = React.useRef(false)
  const aiEpochRef = React.useRef(0)
  const aiAbortRef = React.useRef<AbortController | null>(null)
  const aiSubmittingRef = React.useRef(false)

  const episode = React.useMemo(
    () => episodes.find((e) => e.id === selectedEpisodeId) ?? episodes[0],
    [selectedEpisodeId]
  )

  const transcriptEndSeconds = React.useMemo(
    () => transcriptTimelineEnd(episode),
    [episode]
  )

  const transcriptLengthHintSec = React.useMemo(
    () => Math.max(30, transcriptEndSeconds > 0 ? transcriptEndSeconds : 120),
    [transcriptEndSeconds]
  )

  const { summaryReady, transcriptReady } = useRecordingSectionReveal(
    episode.id,
    transcriptLengthHintSec
  )

  const syncedCues = React.useMemo(
    () => segmentsToSyncedCues(episode.transcript, episode.id, videoDuration),
    [episode.id, episode.transcript, videoDuration]
  )

  const transcriptLongerThanVideo =
    videoDuration > 0 &&
    transcriptEndSeconds > 0 &&
    transcriptEndSeconds > videoDuration + 3

  const latestEpisodeId = useLatestRef(episode.id)

  const scrollTranscriptToSegment = React.useCallback(
    (segmentId: string, behavior: ScrollBehavior = "auto") => {
      const container = transcriptScrollRef.current
      const safe =
        typeof CSS !== "undefined" && typeof CSS.escape === "function"
          ? CSS.escape(segmentId)
          : segmentId.replace(/\\/g, "\\\\").replace(/"/g, '\\"')
      const el =
        container?.querySelector<HTMLElement>(
          `[data-segment-id="${safe}"]`
        ) ?? null
      if (!container || !el) return

      const pad = 10
      const c = container.getBoundingClientRect()
      const e = el.getBoundingClientRect()
      const deltaTop = e.top - c.top - pad
      const deltaBottom = e.bottom - c.bottom + pad
      let delta = 0
      if (deltaTop < 0) delta = deltaTop
      else if (deltaBottom > 0) delta = deltaBottom

      if (delta === 0) return

      if (behavior === "smooth") {
        programmaticScrollRef.current = true
      }
      const nextTop = container.scrollTop + delta
      container.scrollTo({ top: nextTop, behavior })
      if (behavior === "smooth") {
        window.setTimeout(() => {
          programmaticScrollRef.current = false
        }, 520)
      }
    },
    []
  )

  const jumpToSeconds = React.useCallback(
    (seconds: number, opts?: { scrollTranscript?: boolean }) => {
      const v = videoRef.current
      const scrollTranscript = opts?.scrollTranscript ?? true
      if (!v) {
        pendingSeekRef.current = seconds
        return
      }

      const apply = () => {
        v.currentTime = Math.max(0, seconds)
        void v.play().catch(() => {
          /* autoplay policies: ignore */
        })
      }

      if (v.readyState < HTMLMediaElement.HAVE_METADATA) {
        pendingSeekRef.current = seconds
        return
      }

      apply()

      const cue = findActiveCue(seconds, syncedCues)
      if (cue) {
        setActiveSegmentId(cue.id)
        if (scrollTranscript) {
          window.requestAnimationFrame(() =>
            scrollTranscriptToSegment(cue.id, "smooth")
          )
        }
      }
    },
    [syncedCues, scrollTranscriptToSegment]
  )

  const switchToEpisode = React.useCallback((next: Episode) => {
    aiAbortRef.current?.abort()
    aiEpochRef.current += 1
    setChatMessages([])
    setQuestion("")
    setActiveSegmentId(null)
    pendingSeekRef.current = null
    setVideoError(false)
    setCurrentVideoTime(0)
    setVideoDuration(0)
    setSelectedEpisodeId(next.id)
  }, [])

  const selectEpisode = React.useCallback(
    (episodeId: string) => {
      const next = episodes.find((e) => e.id === episodeId)
      if (!next) return
      if (next.id === episode.id && selectedEpisodeId === next.id) return
      if (next.id === episode.id && selectedEpisodeId !== next.id) {
        setSelectedEpisodeId(next.id)
        return
      }
      switchToEpisode(next)
    },
    [episode.id, selectedEpisodeId, switchToEpisode]
  )

  React.useEffect(() => {
    return () => {
      aiAbortRef.current?.abort()
    }
  }, [])

  const handleVideoTimeUpdate = React.useCallback(() => {
    const v = videoRef.current
    if (!v) return
    const t = v.currentTime
    setCurrentVideoTime(t)
    const cue = findActiveCue(t, syncedCues)
    const nextId = cue?.id ?? null
    setActiveSegmentId((prev) => (prev === nextId ? prev : nextId))
    if (cue && !programmaticScrollRef.current) {
      scrollTranscriptToSegment(cue.id, "auto")
    }
  }, [syncedCues, scrollTranscriptToSegment])

  const handleLoadedMetadata = React.useCallback(() => {
    const v = videoRef.current
    if (!v) return
    const duration = v.duration || 0
    setVideoDuration(duration)

    const t = pendingSeekRef.current
    if (t != null) {
      v.currentTime = Math.max(0, t)
      pendingSeekRef.current = null
      const cues = segmentsToSyncedCues(episode.transcript, episode.id, duration)
      const cue = findActiveCue(t, cues)
      if (cue) {
        setActiveSegmentId(cue.id)
        window.requestAnimationFrame(() =>
          scrollTranscriptToSegment(cue.id, "auto")
        )
      }
      void v.play().catch(() => {})
    }
  }, [episode.id, episode.transcript, scrollTranscriptToSegment])

  const handleCitationClick = React.useCallback(
    (citation: AiCitation) => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          jumpToSeconds(citation.startSeconds, { scrollTranscript: true })
        })
      })
    },
    [jumpToSeconds]
  )

  const askAI = React.useCallback(async () => {
    const trimmed = question.trim()
    if (!trimmed || isAiLoading || aiSubmittingRef.current) return

    aiSubmittingRef.current = true
    const epoch = ++aiEpochRef.current
    const clientRequestId = `${episode.id}:${epoch}:${Date.now()}`
    aiAbortRef.current?.abort()
    const ac = new AbortController()
    aiAbortRef.current = ac

    setIsAiLoading(true)
    setChatMessages((m) => [...m, { role: "user", content: trimmed }])
    setQuestion("")

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ac.signal,
        body: JSON.stringify({
          question: trimmed,
          episodeId: episode.id,
          searchScope: "episode",
          clientRequestId,
        }),
      })

      let data: {
        ok?: boolean
        error?: string
        answer?: string
        citations?: AiCitation[]
        clientRequestId?: string
      }
      try {
        data = (await res.json()) as typeof data
      } catch {
        if (aiEpochRef.current !== epoch || latestEpisodeId.current !== episode.id) {
          return
        }
        setChatMessages((m) => [
          ...m,
          {
            role: "assistant",
            content: `The server returned an invalid response (${res.status}). Please try again.`,
            citations: [],
          },
        ])
        return
      }

      if (aiEpochRef.current !== epoch || latestEpisodeId.current !== episode.id) {
        return
      }

      if (!res.ok) {
        const errMsg =
          typeof data.error === "string" && data.error.trim().length > 0
            ? data.error
            : `Request failed (${res.status}). Please try again.`
        setChatMessages((m) => [
          ...m,
          { role: "assistant", content: errMsg, citations: [] },
        ])
        return
      }

      const answer =
        typeof data.answer === "string" && data.answer.length > 0
          ? data.answer
          : "I could not generate an AI answer right now. Please try again."
      const citations = Array.isArray(data.citations) ? data.citations : []

      setChatMessages((m) => [
        ...m,
        { role: "assistant", content: answer, citations },
      ])
    } catch (e) {
      if ((e as Error).name === "AbortError") return
      if (aiEpochRef.current !== epoch || latestEpisodeId.current !== episode.id) {
        return
      }
      setChatMessages((m) => [
        ...m,
        {
          role: "assistant",
          content:
            "I could not generate an AI answer right now. Please try again.",
          citations: [],
        },
      ])
    } finally {
      aiSubmittingRef.current = false
      setIsAiLoading(false)
    }
  }, [episode.id, isAiLoading, latestEpisodeId, question])

  const handleQuestionKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key !== "Enter" || e.shiftKey) return
      e.preventDefault()
      void askAI()
    },
    [askAI]
  )

  const onCueClick = React.useCallback(
    (cue: SyncedTranscriptCue) => {
      jumpToSeconds(cue.start, { scrollTranscript: true })
    },
    [jumpToSeconds]
  )

  return (
    <div className="min-h-0 flex-1 bg-gradient-to-b from-background to-muted/40">
      <div className="mx-auto w-full max-w-[1400px] space-y-4 px-4 py-5 md:px-6 md:py-6">
        <header className="relative z-30 overflow-visible border-b border-border/60 pb-2">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="flex min-w-0 shrink items-center gap-2">
              <Sparkles
                className="size-5 shrink-0 text-muted-foreground"
                aria-hidden
              />
              <h1 className="font-sans text-xl font-semibold leading-none tracking-tight text-foreground md:text-2xl">
                CastPoint AI
              </h1>
            </div>
            <div className="flex w-full min-w-0 sm:w-auto sm:min-w-[22rem] sm:max-w-[min(100%,32rem)] sm:justify-end">
              <Select
                value={episode.id}
                onValueChange={(v) => v && selectEpisode(v)}
              >
                <SelectTrigger
                  id="episode-select"
                  aria-label="Choose recording"
                  className="h-12 min-h-12 w-full min-w-0 max-w-full gap-2 rounded-xl border-border/70 bg-card/90 px-3 py-0 text-base font-medium leading-none tracking-tight shadow-sm ring-1 ring-border/40 transition-[box-shadow,background-color,transform,border-color] duration-200 ease-out hover:bg-card hover:ring-border/55 active:scale-[0.99] motion-reduce:active:scale-100 md:text-lg [&_svg]:size-5"
                >
                  <Film
                    className="size-5 shrink-0 text-muted-foreground"
                    aria-hidden
                  />
                  <SelectValue placeholder="Choose a recording" />
                </SelectTrigger>
                <SelectContent align="end" className="text-base">
                  {episodes.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {e.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </header>

        <div className="grid min-h-0 grid-cols-1 gap-5 lg:min-h-[calc(100dvh-10rem)] lg:grid-cols-2 lg:items-stretch">
          <section
            aria-labelledby="cast-media-heading"
            className="flex min-h-0 min-w-0 flex-col space-y-1.5 lg:h-full"
          >
            <h2
              id="cast-media-heading"
              className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
            >
              Recording
            </h2>
            <Card className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden py-0 shadow-sm transition-shadow duration-300 ease-out hover:shadow-md">
              <CardContent className="flex min-h-0 flex-1 flex-col space-y-3 overflow-y-auto overflow-x-hidden p-3 md:p-4">
                <div className="overflow-hidden rounded-lg border bg-black shadow-inner transition-shadow duration-300 ease-out hover:shadow-xl md:rounded-xl">
                  <div className="relative aspect-video w-full">
                    <video
                      key={episode.id}
                      ref={videoRef}
                      className="size-full object-contain"
                      controls
                      playsInline
                      preload="metadata"
                      src={episode.videoUrl}
                      onTimeUpdate={handleVideoTimeUpdate}
                      onLoadedMetadata={handleLoadedMetadata}
                      onDurationChange={() =>
                        setVideoDuration(videoRef.current?.duration ?? 0)
                      }
                      onError={() => setVideoError(true)}
                    />
                  </div>
                </div>

                {videoError ? (
                  <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-950 dark:text-amber-100">
                    Video could not be loaded (check your network or set{" "}
                    <span className="font-mono">videoUrl</span> to an MP4 under{" "}
                    <span className="font-mono">public/videos/</span>). Transcript
                    and AI still work.
                  </p>
                ) : null}

                {transcriptLongerThanVideo ? (
                  <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-950 dark:text-amber-100">
                    The transcript ends at{" "}
                    <span className="font-mono tabular-nums">
                      {formatClock(Math.floor(transcriptEndSeconds))}
                    </span>{" "}
                    but this MP4 is only{" "}
                    <span className="font-mono tabular-nums">
                      {formatClock(Math.floor(videoDuration))}
                    </span>
                    . Lines after the file end cannot seek further; shorten the last
                    segment <span className="font-mono">endSeconds</span> in the
                    episode JSON or use a longer video.
                  </p>
                ) : null}

                <div className="space-y-4 border-t border-border/60 pt-3 md:pt-4">
                  {summaryReady ? (
                    <div>
                      <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Summary
                      </h3>
                      <p className="text-sm leading-relaxed text-foreground/90">
                        {episode.summary.join(" ")}
                      </p>
                    </div>
                  ) : (
                    <SummarySectionSkeleton />
                  )}

                  {transcriptReady ? (
                    <div>
                      <h3 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Transcript
                      </h3>
                      <div
                        ref={transcriptScrollRef}
                        className="max-h-[min(52vh,26rem)] space-y-2 overflow-y-auto overflow-x-hidden overscroll-y-contain rounded-lg border bg-muted/20 p-2"
                        role="region"
                        aria-label="Transcript lines"
                      >
                        {syncedCues.map((cue) => {
                          const active = cue.id === activeSegmentId
                          return (
                            <button
                              key={cue.id}
                              type="button"
                              data-segment-id={cue.id}
                              onClick={() => onCueClick(cue)}
                              className={[
                                "w-full rounded-md border px-3 py-2 text-left text-sm transition-all duration-200 ease-out will-change-transform",
                                active
                                  ? "border-primary/50 bg-primary/15 shadow-sm ring-2 ring-primary/35"
                                  : "border-transparent bg-background/60 hover:-translate-y-px hover:border-border/50 hover:bg-muted/70 hover:shadow-sm active:translate-y-0 active:scale-[0.995]",
                              ].join(" ")}
                            >
                              <span className="mr-2 font-mono text-xs text-primary tabular-nums">
                                [{cue.timestamp}]
                              </span>
                              <span className="text-foreground/90">{cue.text}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ) : (
                    <TranscriptSectionSkeleton />
                  )}
                </div>
            </CardContent>
          </Card>
          </section>

          <section
            aria-labelledby="cast-ai-heading"
            className="flex min-h-0 min-w-0 flex-col space-y-1.5 lg:h-full"
          >
            <h2
              id="cast-ai-heading"
              className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
            >
              Assistant
            </h2>
            <Card className="flex min-h-0 flex-1 flex-col gap-0 overflow-hidden py-0 shadow-sm transition-shadow duration-300 ease-out hover:shadow-md">
              <CardHeader className="shrink-0 border-b bg-card/60 px-3 pb-2 pt-3 md:px-4">
                <CardTitle className="text-sm font-medium leading-snug text-foreground">
                  You can watch the recording or read through the summary, and ask about
                  anything that comes up.
                </CardTitle>
              </CardHeader>
              <CardContent className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3 md:p-4">
              <div className="space-y-2">
                <Label htmlFor="q" className="text-xs text-muted-foreground">
                  Message
                </Label>
                <div className="relative">
                  <Textarea
                    id="q"
                    rows={4}
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={handleQuestionKeyDown}
                    placeholder="Ask a question… (Enter to send, Shift+Enter for newline)"
                    className="min-h-[5.5rem] resize-none pb-2 pr-12 transition-[border-color,box-shadow] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-ring/60"
                    disabled={isAiLoading}
                  />
                  <Button
                    type="button"
                    variant="default"
                    size="icon-xs"
                    className="absolute right-1.5 bottom-1.5 rounded-full shadow-sm transition-[transform,box-shadow,opacity] duration-200 ease-out hover:scale-110 hover:shadow-md active:scale-95 motion-reduce:hover:scale-100 motion-reduce:active:scale-100"
                    onClick={() => void askAI()}
                    disabled={isAiLoading || !question.trim()}
                    aria-label="Send message"
                  >
                    {isAiLoading ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <ArrowUp className="size-3.5" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="flex min-h-0 flex-1 flex-col gap-2">
                <div className="flex shrink-0 items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="font-semibold uppercase tracking-wide">
                    Chat
                  </span>
                  <span className="tabular-nums">
                    {videoDuration > 0
                      ? `${formatClock(currentVideoTime)} / ${formatClock(videoDuration)}`
                      : "—"}
                  </span>
                </div>
                <div
                  className="scrollbar-chat min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-y-contain rounded-lg border bg-muted/15 p-3"
                  role="region"
                  aria-label="Chat messages"
                >
                  {chatMessages.map((msg, idx) => (
                    <div
                      key={`${idx}-${msg.role}`}
                      className={[
                        "rounded-lg border px-3 py-2 text-sm",
                        msg.role === "user"
                          ? "ml-6 border-transparent bg-primary text-primary-foreground"
                          : "mr-4 border-border bg-card",
                      ].join(" ")}
                    >
                      <p className="whitespace-pre-wrap leading-relaxed">
                        {msg.content}
                      </p>
                      {msg.role === "assistant" && msg.citations.length > 0 ? (
                        <div className="mt-3 space-y-2 border-t border-dashed pt-3">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Sources{" "}
                            <span className="font-normal normal-case text-muted-foreground">
                              (click to jump)
                            </span>
                          </p>
                          <div className="flex flex-col gap-2">
                            {msg.citations.map((c, cidx) => (
                              <button
                                key={`${c.startSeconds}-${cidx}`}
                                type="button"
                                onClick={() => handleCitationClick(c)}
                                aria-label={`Jump to ${c.timestamp}: ${c.label}`}
                                className="group rounded-md border border-primary/20 bg-muted/15 px-2 py-2 text-left text-xs transition-colors duration-150 ease-out hover:border-primary/55 hover:bg-primary/10 hover:text-foreground active:bg-primary/15"
                              >
                                <span className="font-mono text-primary underline decoration-primary/40 underline-offset-2 tabular-nums group-hover:decoration-primary">
                                  {c.timestamp}
                                </span>
                                <span className="text-muted-foreground"> · </span>
                                <span className="font-medium text-foreground">
                                  {c.label}
                                </span>
                                {c.excerpt ? (
                                  <blockquote className="mt-2 border-l-2 border-primary/30 pl-2 text-[0.8rem] leading-snug text-muted-foreground">
                                    {c.excerpt}
                                  </blockquote>
                                ) : null}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
          </section>
        </div>
      </div>
    </div>
  )
}
