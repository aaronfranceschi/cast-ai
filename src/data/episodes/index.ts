import type { Episode } from "@/types/episode"

import canvasser from "./canvasser-tracking-platform-overview.json"
import marketing from "./marketing-analytics-saas-walkthrough.json"

export const episodes: Episode[] = [marketing, canvasser] as Episode[]

export function getEpisodeById(id: string): Episode | undefined {
  return episodes.find((e) => e.id === id)
}
