import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Minimize2, Video } from "lucide-react";
import { VideoStage } from "./VideoStage";
import { usePlayer } from "../../store/player";
import { useUI } from "../../store/ui";

/**
 * Small screens have no sidebar, so the embedded player floats above
 * the mini player. Hiding it also pauses playback, so audio never
 * continues from an invisible embed (PRD §5.4, §7.9 Mobile).
 */
export function MobileVideoDock() {
  const hasSong = usePlayer((s) => s.index >= 0);
  const status = usePlayer((s) => s.status);
  const minimized = useUI((s) => s.videoMinimized);
  const setMinimized = useUI((s) => s.setVideoMinimized);
  const { pathname } = useLocation();

  useEffect(() => {
    if (minimized && (status === "playing" || status === "loading")) setMinimized(false);
  }, [status, minimized, setMinimized]);

  if (!hasSong || pathname === "/now-playing") return null;
  const bottom = "bottom-[calc(var(--mobile-nav-height)+var(--mobile-player-height)+14px)]";

  if (minimized) {
    return (
      <button
        onClick={() => setMinimized(false)}
        className={`fixed right-3 z-30 flex items-center gap-1.5 rounded-full border border-line bg-elevated px-3 py-1.5 text-small font-semibold shadow-lg md:hidden ${bottom}`}
      >
        <Video className="size-4" /> Tampilkan video
      </button>
    );
  }

  return (
    <div className={`fixed right-3 z-30 md:hidden ${bottom}`}>
      <div className="relative rounded-lg border border-line bg-bg-2 p-1 shadow-2xl shadow-black/70">
        <VideoStage compact className="size-[200px]" />
        <button
          onClick={() => {
            usePlayer.getState().pause();
            setMinimized(true);
          }}
          className="absolute -left-3 -top-3 grid size-8 place-items-center rounded-full border border-line bg-elevated text-fg-2 shadow-md hover:text-fg"
          aria-label="Sembunyikan video (menjeda pemutaran)"
          title="Sembunyikan video (menjeda pemutaran)"
        >
          <Minimize2 className="size-4" />
        </button>
      </div>
    </div>
  );
}
