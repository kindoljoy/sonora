import { Link, useNavigate } from "react-router-dom";
import { ListMusic, Maximize2, Play, Pause, SkipForward, LoaderCircle } from "lucide-react";
import { Artwork, IconButton, EqBars } from "../ui";
import { FavoriteButton } from "../songs";
import { TransportControls, SeekBar, VolumeControl, SleepTimerMenu, useSleepLabel } from "./controls";
import { usePlayer } from "../../store/player";
import { useCurrentSong } from "../../hooks/usePlayerEngine";
import { cx } from "../../lib/format";

/** Desktop bottom player — full width, 88px (PRD §7.6, §7.9). */
export function PlayerBar() {
  const song = useCurrentSong();
  const status = usePlayer((s) => s.status);
  const queueOpen = usePlayer((s) => s.queueOpen);
  const setQueueOpen = usePlayer((s) => s.setQueueOpen);
  const sleepLabel = useSleepLabel();

  return (
    <footer
      aria-label="Pemutar musik"
      className="relative z-30 hidden h-[var(--player-height)] shrink-0 grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)] items-center gap-4 border-t border-line bg-bg-2 px-4 md:grid"
    >
      {/* Now playing */}
      <div className="flex min-w-0 items-center gap-3">
        {song ? (
          <>
            <Link to="/now-playing" aria-label="Buka Now Playing" className="shrink-0">
              <Artwork song={song} className={cx("size-14 shadow-md shadow-black/50", !song.available && "opacity-40 grayscale")} rounded="rounded-sm" />
            </Link>
            <div className="min-w-0">
              <Link to="/now-playing" className="flex items-center gap-2 font-semibold hover:underline">
                <span className="truncate">{song.title}</span>
                {status === "playing" && <EqBars className="shrink-0" />}
              </Link>
              <div className="truncate text-small text-fg-2">
                {status === "error" ? <span className="text-warning">Tidak dapat diputar</span> : song.channelTitle}
                {sleepLabel && <span className="text-fg-3"> · {sleepLabel}</span>}
              </div>
            </div>
            <FavoriteButton song={song} />
          </>
        ) : (
          <p className="text-small text-fg-3">Belum ada yang diputar</p>
        )}
      </div>

      {/* Transport */}
      <div className="flex flex-col items-center gap-0.5">
        <TransportControls />
        <SeekBar className="max-w-[560px]" />
      </div>

      {/* Extras */}
      <div className="flex items-center justify-end gap-1">
        <SleepTimerMenu />
        <IconButton label="Antrean (Q)" aria-pressed={queueOpen} active={queueOpen} onClick={() => setQueueOpen()}>
          <ListMusic className="size-[18px]" />
        </IconButton>
        <Link to="/now-playing" aria-label="Buka Now Playing" title="Now Playing" className="inline-grid size-9 place-items-center rounded-full text-fg-2 transition-colors hover:bg-white/5 hover:text-fg">
          <Maximize2 className="size-4" />
        </Link>
        <VolumeControl className="hidden lg:flex" />
      </div>
    </footer>
  );
}

/** Mobile compact player, sits above the bottom navigation. */
export function MiniPlayer() {
  const song = useCurrentSong();
  const status = usePlayer((s) => s.status);
  const position = usePlayer((s) => s.position);
  const reported = usePlayer((s) => s.duration);
  const toggle = usePlayer((s) => s.toggle);
  const next = usePlayer((s) => s.next);
  const navigate = useNavigate();
  if (!song) return null;
  const duration = song.duration || reported;
  const pct = duration ? Math.min(100, (position / duration) * 100) : 0;
  return (
    <div className="fixed inset-x-2 bottom-[calc(var(--mobile-nav-height)+6px)] z-30 overflow-hidden rounded-md border border-line bg-elevated shadow-xl shadow-black/60 md:hidden">
      <div className="flex h-[var(--mobile-player-height)] items-center gap-3 px-2">
        <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => navigate("/now-playing")} aria-label={`Buka Now Playing: ${song.title}`}>
          <Artwork song={song} className="size-11 shrink-0" rounded="rounded-sm" />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{song.title}</span>
            <span className="block truncate text-small text-fg-2">{status === "error" ? "Tidak dapat diputar" : song.channelTitle}</span>
          </span>
        </button>
        <IconButton label={status === "playing" ? "Jeda" : "Putar"} onClick={toggle} disabled={status === "error"} className="text-fg">
          {status === "loading" ? <LoaderCircle className="size-5 animate-spin" /> : status === "playing" ? <Pause className="size-5 fill-current" /> : <Play className="size-5 fill-current" />}
        </IconButton>
        <IconButton label="Berikutnya" onClick={() => next()} className="text-fg">
          <SkipForward className="size-5 fill-current" />
        </IconButton>
      </div>
      <div className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-white/10" aria-hidden>
        <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
