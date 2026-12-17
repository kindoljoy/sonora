import { useEffect, useRef } from "react";
import { useCurrentSong } from "../../hooks/usePlayerEngine";
import { registerVideoSlot } from "./YouTubeHost";
import { cx } from "../../lib/format";

/**
 * Marks where the embedded YouTube player should appear (PRD §5.4). The
 * single <YouTubeHost> positions the real iframe over the visible slot, so
 * this box only reserves the space: min. 200×200 px, never covered by
 * SONORA UI.
 */
export function VideoStage({ className, compact = false }) {
  const song = useCurrentSong();
  const ref = useRef(null);

  useEffect(() => {
    if (!song || !ref.current) return;
    return registerVideoSlot(ref.current);
  }, [song]);

  if (!song) {
    return (
      <div className={cx("grid min-h-[200px] min-w-[200px] place-items-center rounded-lg border border-dashed border-line bg-bg-2 p-4 text-center text-small text-fg-3", className)}>
        Pilih lagu untuk mulai memutar.
      </div>
    );
  }

  return <div ref={ref} data-compact={compact} className={cx("min-h-[200px] min-w-[200px] rounded-lg bg-black", className)} aria-hidden />;
}
