import { usePlayer } from "../store/player";

// Playback is driven by components/player/YouTubeHost.jsx (official
// YouTube IFrame Player; demo-catalog ids are simulated there).

export function useCurrentSong() {
  return usePlayer((s) => s.queue[s.index]?.song ?? null);
}
