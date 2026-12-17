import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ListPlus, Disc3, Info, Video, Headphones } from "lucide-react";
import { VideoStage } from "../components/player/VideoStage";
import {
  TransportControls,
  SeekBar,
  VolumeControl,
  SleepTimerMenu,
  useSleepLabel,
} from "../components/player/controls";
import { QueueList } from "../components/player/QueuePanel";
import { FavoriteButton, SongCard } from "../components/songs";
import { Button, EmptyState, Badge, Artwork } from "../components/ui";
import { useCurrentSong } from "../hooks/usePlayerEngine";
import { usePlayer } from "../store/player";
import { useUI } from "../store/ui";
import { api } from "../api/client";
import { normalizeSongs } from "../api/songs";
import { cx } from "../lib/format";

export default function NowPlaying() {
  const song = useCurrentSong();
  const status = usePlayer((s) => s.status);
  const openAdd = useUI((s) => s.openAddToPlaylist);
  const playNext = usePlayer((s) => s.playNext);
  const sleepLabel = useSleepLabel();
  const relatedPool = useRelated(song?.genre);
  const mode = useUI((s) => s.nowPlayingMode);
  const setMode = useUI((s) => s.setNowPlayingMode);

  if (!song) {
    return (
      <div className="pt-6">
        <EmptyState
          icon={Disc3}
          title="Belum ada yang diputar"
          action={
            <Link
              to="/explore"
              className="font-semibold text-brand-hover hover:underline"
            >
              Jelajahi musik
            </Link>
          }
        >
          Pilih lagu dari pencarian, playlist, atau favorit untuk mulai
          mendengarkan.
        </EmptyState>
      </div>
    );
  }

  const related = relatedPool
    .filter((s) => s.youtubeVideoId !== song.youtubeVideoId && s.available)
    .slice(0, 5);

  return (
    <div className="grid gap-8 pb-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-6">
        <ModeSwitch mode={mode} onChange={setMode} />

        {mode === "audio" ? (
          <AudioFocus
            song={song}
            status={status}
            sleepLabel={sleepLabel}
            onAdd={() => openAdd([song])}
          />
        ) : (
          <>
            {/* Official embedded player area — stays visible, never covered */}
            <VideoStage className="aspect-video w-full" />

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  {song.genre && <Badge>{song.genre}</Badge>}
                  {status === "error" && (
                    <Badge tone="warning">Tidak tersedia</Badge>
                  )}
                  {sleepLabel && (
                    <Badge tone="brand">Sleep timer · {sleepLabel}</Badge>
                  )}
                </div>
                <h1 className="text-h1 font-bold tracking-tight">
                  {song.title}
                </h1>
                <p className="mt-1 text-fg-2">
                  <Link
                    to={`/explore?q=${encodeURIComponent(song.channelTitle)}`}
                    className="font-semibold text-fg hover:underline"
                  >
                    {song.channelTitle}
                  </Link>{" "}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <FavoriteButton song={song} size="md" />
                <Button size="sm" onClick={() => openAdd([song])}>
                  <ListPlus className="size-4" /> Playlist
                </Button>
              </div>
            </div>

            {/* SONORA controls — coordinate with the IFrame API, never replace YouTube's own */}
            <div className="rounded-xl border border-line bg-surface/60 p-4 md:p-5">
              <SeekBar />
              <div className="mt-3 flex items-center justify-between gap-2">
                <SleepTimerMenu />
                <TransportControls size="lg" />
                <VolumeControl className="hidden sm:flex" />
                <span className="sm:hidden" />
              </div>
            </div>
          </>
        )}

        <p className="flex items-start gap-2 text-small text-fg-3">
          <Info className="mt-0.5 size-3.5 shrink-0" />
          Pemutaran disediakan oleh pemutar YouTube resmi. Iklan, branding, dan
          ketersediaan video mengikuti ketentuan YouTube. Lagu dari katalog demo
          lokal diputar dalam mode simulasi.
        </p>

        {related.length > 0 && (
          <section>
            <h2 className="mb-3 text-h3 font-semibold">Mirip dengan ini</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {related.map((s) => (
                <SongCard
                  key={s.youtubeVideoId}
                  song={s}
                  onPlay={() => {
                    playNext([s]);
                    usePlayer.getState().next();
                  }}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
        <h2 className="mb-2 px-2 text-h3 font-semibold">Antrean</h2>
        <div className="max-h-[calc(100dvh-var(--player-height)-150px)] overflow-y-auto rounded-xl border border-line bg-bg-2 p-2 max-lg:max-h-none">
          <QueueList compact />
        </div>
      </aside>
    </div>
  );
}

function ModeSwitch({ mode, onChange }) {
  const opts = [
    { id: "video", label: "Video", icon: Video },
    { id: "audio", label: "Fokus audio", icon: Headphones },
  ];
  return (
    <div
      role="radiogroup"
      aria-label="Tampilan Now Playing"
      className="inline-flex rounded-full border border-line bg-bg-2 p-0.5"
    >
      {opts.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          role="radio"
          aria-checked={mode === id}
          onClick={() => onChange(id)}
          className={cx(
            "flex h-8 items-center gap-1.5 rounded-full px-3 text-small font-semibold transition-colors duration-150",
            mode === id ? "bg-fg text-bg" : "text-fg-2 hover:text-fg",
          )}
        >
          <Icon className="size-4" /> {label}
        </button>
      ))}
    </div>
  );
}

/**
 * Artwork-first layout. The official YouTube player is still on screen at
 * its minimum size (200×200, never covered or hidden) next to the controls,
 * as the YouTube API terms require; SONORA only de-emphasises it.
 */
function AudioFocus({ song, status, sleepLabel, onAdd }) {
  return (
    <>
      <section className="@container relative isolate overflow-hidden rounded-2xl border border-line bg-bg-2">
        <Artwork
          song={song}
          title=""
          rounded="rounded-none"
          className="absolute inset-0 -z-10 scale-125 opacity-40 blur-3xl"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-bg-2 via-bg-2/70 to-transparent" />
        <div className="flex items-center gap-4 p-4 @lg:items-end @lg:gap-6 @lg:p-6">
          <Artwork
            song={song}
            className={cx(
              "aspect-square w-28 shrink-0 shadow-2xl shadow-black/60 transition-[opacity,transform] duration-350 @lg:w-40 @3xl:w-52",
              status === "error" && "opacity-40 grayscale",
              status === "playing" ? "scale-100" : "scale-[.97]",
            )}
            rounded="rounded-xl"
          />
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {song.genre && <Badge>{song.genre}</Badge>}
              {status === "error" && (
                <Badge tone="warning">Tidak tersedia</Badge>
              )}
              {sleepLabel && (
                <Badge tone="brand">Sleep timer · {sleepLabel}</Badge>
              )}
            </div>
            <h1 className="line-clamp-2 text-[20px] font-bold leading-tight tracking-tight @lg:text-[26px] @3xl:text-[32px]">
              {song.title}
            </h1>
            <p className="mt-1.5 text-fg-2">
              <Link
                to={`/explore?q=${encodeURIComponent(song.channelTitle)}`}
                className="font-semibold text-fg hover:underline"
              >
                {song.channelTitle}
              </Link>
            </p>
            <div className="mt-3 flex items-center gap-1">
              <FavoriteButton song={song} size="md" />
              <Button size="sm" onClick={onAdd}>
                <ListPlus className="size-4" /> Playlist
              </Button>
            </div>
          </div>
        </div>
      </section>

      <div className="@container">
        <div className="flex flex-col gap-4 @lg:flex-row @lg:items-stretch">
          <figure className="mx-auto shrink-0 @lg:mx-0">
            {/* Official embedded player — minimum size, always visible */}
            <VideoStage compact className="size-[200px]" />
            <figcaption className="mt-1.5 text-center text-caption text-fg-3">
              Pemutar YouTube
            </figcaption>
          </figure>
          <div className="flex min-w-0 flex-1 flex-col justify-center rounded-xl border border-line bg-surface/60 p-4 md:p-5">
            <SeekBar />
            <div className="mt-4 flex items-center justify-between gap-2">
              <SleepTimerMenu />
              <TransportControls size="lg" />
              <VolumeControl className="hidden sm:flex" />
              <span className="sm:hidden" />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

/** Songs in the same genre (cached server-side search; skipped when the genre is unknown). */
function useRelated(genre) {
  const [list, setList] = useState([]);
  useEffect(() => {
    if (!genre) return setList([]);
    let cancelled = false;
    api
      .get("search", { genre })
      .then((res) => !cancelled && setList(normalizeSongs(res.data)))
      .catch(() => !cancelled && setList([]));
    return () => {
      cancelled = true;
    };
  }, [genre]);
  return list;
}
