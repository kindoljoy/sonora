import { useEffect, useState } from "react";
import { Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Repeat1, Volume2, Volume1, VolumeX, LoaderCircle, Moon } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { IconButton } from "../ui";
import { Menu } from "../SongMenu";
import { usePlayer } from "../../store/player";
import { useCurrentSong } from "../../hooks/usePlayerEngine";
import { toast } from "../../store/toast";
import { cx, formatTime } from "../../lib/format";

export function PlayPauseButton({ size = "md", className }) {
  const status = usePlayer((s) => s.status);
  const toggle = usePlayer((s) => s.toggle);
  const hasQueue = usePlayer((s) => s.queue.length > 0);
  const playing = status === "playing";
  const dims = size === "lg" ? "size-14" : size === "sm" ? "size-9" : "size-10";
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={!hasQueue || status === "error"}
      aria-label={playing ? "Jeda" : "Putar"}
      className={cx(
        "grid shrink-0 place-items-center rounded-full bg-fg text-bg transition-transform duration-150 hover:scale-105 active:scale-95 disabled:opacity-40 disabled:hover:scale-100",
        dims,
        className
      )}
    >
      {status === "loading" ? (
        <LoaderCircle className="size-5 animate-spin" />
      ) : playing ? (
        <Pause className={cx("fill-current", size === "lg" ? "size-6" : "size-[18px]")} />
      ) : (
        <Play className={cx("ml-0.5 fill-current", size === "lg" ? "size-6" : "size-[18px]")} />
      )}
    </button>
  );
}

export function TransportControls({ size = "md" }) {
  const p = usePlayer(
    useShallow((s) => ({
      shuffle: s.shuffle,
      repeat: s.repeat,
      hasQueue: s.queue.length > 0,
      toggleShuffle: s.toggleShuffle,
      prev: s.prev,
      next: s.next,
      cycleRepeat: s.cycleRepeat,
    }))
  );
  const hasQueue = p.hasQueue;
  const RepeatIcon = p.repeat === "one" ? Repeat1 : Repeat;
  const repeatLabel = { off: "Ulangi: mati", all: "Ulangi: semua", one: "Ulangi: satu lagu" }[p.repeat];
  const icon = size === "lg" ? "size-5" : "size-[18px]";
  return (
    <div className={cx("flex items-center justify-center", size === "lg" ? "gap-4" : "gap-2")}>
      <IconButton label={p.shuffle ? "Acak: aktif" : "Acak: mati"} aria-pressed={p.shuffle} active={p.shuffle} onClick={p.toggleShuffle} disabled={!hasQueue}>
        <Shuffle className={icon} />
        {p.shuffle && <Dot />}
      </IconButton>
      <IconButton label="Sebelumnya (P)" onClick={p.prev} disabled={!hasQueue}>
        <SkipBack className={cx(icon, "fill-current")} />
      </IconButton>
      <PlayPauseButton size={size === "lg" ? "lg" : "md"} />
      <IconButton label="Berikutnya (N)" onClick={() => p.next()} disabled={!hasQueue}>
        <SkipForward className={cx(icon, "fill-current")} />
      </IconButton>
      <IconButton label={repeatLabel} aria-pressed={p.repeat !== "off"} active={p.repeat !== "off"} onClick={p.cycleRepeat}>
        <RepeatIcon className={icon} />
        {p.repeat !== "off" && <Dot />}
      </IconButton>
    </div>
  );
}

const Dot = () => <span className="absolute bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-brand" aria-hidden />;

export function SeekBar({ className }) {
  const song = useCurrentSong();
  const position = usePlayer((s) => s.position);
  const status = usePlayer((s) => s.status);
  const seek = usePlayer((s) => s.seek);
  const [drag, setDrag] = useState(null);
  const reported = usePlayer((s) => s.duration);
  const duration = song?.duration || reported || 0;
  const value = drag ?? position;
  const pct = duration ? (value / duration) * 100 : 0;
  const disabled = !song || status === "error" || status === "loading";
  return (
    <div className={cx("flex w-full items-center gap-2 text-caption tabular-nums text-fg-3", className)}>
      <span className="w-10 text-right">{song ? formatTime(value) : "--:--"}</span>
      <input
        type="range"
        className="range"
        min={0}
        max={duration || 1}
        step={1}
        value={value}
        disabled={disabled}
        aria-label="Posisi pemutaran"
        aria-valuetext={`${formatTime(value)} dari ${formatTime(duration)}`}
        style={{ "--pct": `${pct}%` }}
        onChange={(e) => setDrag(Number(e.target.value))}
        onPointerUp={() => {
          if (drag != null) seek(drag);
          setDrag(null);
        }}
        onKeyUp={() => {
          if (drag != null) seek(drag);
          setDrag(null);
        }}
        onBlur={() => setDrag(null)}
      />
      <span className="w-10">{song ? formatTime(duration) : "--:--"}</span>
    </div>
  );
}

export function VolumeControl({ className }) {
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const setVolume = usePlayer((s) => s.setVolume);
  const toggleMute = usePlayer((s) => s.toggleMute);
  const v = muted ? 0 : volume;
  const Icon = v === 0 ? VolumeX : v < 50 ? Volume1 : Volume2;
  return (
    <div className={cx("flex items-center gap-1", className)}>
      <IconButton label={muted ? "Bunyikan (M)" : "Bisukan (M)"} onClick={toggleMute}>
        <Icon className="size-[18px]" />
      </IconButton>
      <input
        type="range"
        className="range w-24"
        min={0}
        max={100}
        value={v}
        aria-label="Volume"
        aria-valuetext={`${v}%`}
        style={{ "--pct": `${v}%` }}
        onChange={(e) => setVolume(Number(e.target.value))}
      />
    </div>
  );
}

function useCountdown(endsAt) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  if (!endsAt) return null;
  return Math.max(0, Math.round((endsAt - now) / 1000));
}

/** Sleep timer (PRD §5.11) */
export function SleepTimerMenu() {
  const sleep = usePlayer((s) => s.sleep);
  const setSleep = usePlayer((s) => s.setSleep);
  const left = useCountdown(sleep?.mode === "time" ? sleep.endsAt : null);
  const label = sleep ? (sleep.mode === "end" ? "Sleep timer: akhir lagu" : `Sleep timer: ${formatTime(left)} tersisa`) : "Sleep timer";
  const set = (v, msg) => () => {
    setSleep(v);
    toast(msg);
  };
  return (
    <Menu
      label="Sleep timer"
      align="right"
      trigger={({ open, toggle }) => (
        <IconButton label={label} aria-haspopup="menu" aria-expanded={open} active={!!sleep} onClick={toggle}>
          <Moon className={cx("size-[18px]", sleep && "fill-current")} />
          {sleep && <Dot />}
        </IconButton>
      )}
      items={[
        ...[5, 15, 30, 45, 60].map((m) => ({ label: `${m} menit`, onSelect: set(m, `Pemutaran berhenti dalam ${m} menit`) })),
        { label: "Akhir lagu ini", onSelect: set("end", "Pemutaran berhenti di akhir lagu ini") },
        sleep && "divider",
        sleep && { label: "Matikan sleep timer", danger: true, onSelect: set(null, "Sleep timer dimatikan") },
      ]}
    />
  );
}

export function useSleepLabel() {
  const sleep = usePlayer((s) => s.sleep);
  const left = useCountdown(sleep?.mode === "time" ? sleep.endsAt : null);
  if (!sleep) return null;
  return sleep.mode === "end" ? "berhenti di akhir lagu" : `berhenti dalam ${formatTime(left)}`;
}
