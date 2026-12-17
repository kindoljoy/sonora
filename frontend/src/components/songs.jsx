import { Link } from "react-router-dom";
import { Heart, Play, Pause, Ban, ChevronUp, ChevronDown, GripVertical } from "lucide-react";
import { useState } from "react";
import { Artwork, Collage, EqBars, IconButton } from "./ui";
import { SongMenu } from "./SongMenu";
import { usePlayer } from "../store/player";
import { useLibrary } from "../store/library";
import { toast } from "../store/toast";
import { useCurrentSong } from "../hooks/usePlayerEngine";
import { cx, formatTime } from "../lib/format";

export function FavoriteButton({ song, size = "sm", className }) {
  const fav = useLibrary((s) => s.favorites.some((f) => f.youtubeVideoId === song.youtubeVideoId));
  const toggle = useLibrary((s) => s.toggleFavorite);
  return (
    <IconButton
      label={fav ? "Hapus dari Favorit" : "Tambah ke Favorit"}
      aria-pressed={fav}
      size={size}
      active={fav}
      className={className}
      onClick={(e) => {
        e.stopPropagation();
        toast(toggle(song) ? "Ditambahkan ke Favorit" : "Dihapus dari Favorit");
      }}
    >
      <Heart className={cx("size-4", fav && "fill-current")} />
    </IconButton>
  );
}

function usePlayState(song) {
  const current = useCurrentSong();
  const status = usePlayer((s) => s.status);
  const isCurrent = !!current && current.youtubeVideoId === song.youtubeVideoId;
  return { isCurrent, isPlaying: isCurrent && (status === "playing" || status === "loading") };
}

/* ------------------------------------------------------------- Song list */
/**
 * songs: song objects. onPlay(index) plays within the list context.
 * Optional: playlistId (enables remove + reorder), meta(song, i) for an
 * extra column (e.g. "played 5 minutes ago").
 */
export function SongList({ songs, onPlay, playlistId, onReorder, meta, showHeader = true, numbered = true }) {
  const [dragFrom, setDragFrom] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  return (
    <div role="table" aria-label="Daftar lagu" className="text-body">
      {showHeader && (
        <div role="row" className="mb-1 hidden grid-cols-[2rem_minmax(0,1fr)_minmax(0,0.7fr)_5.5rem_3.5rem_2.25rem] items-center gap-4 border-b border-line px-3 pb-2 text-caption font-semibold uppercase tracking-wider text-fg-3 md:grid">
          <span role="columnheader" className="text-center">#</span>
          <span role="columnheader">Judul</span>
          <span role="columnheader">{meta ? "Info" : "Channel"}</span>
          <span role="columnheader" className="sr-only">Favorit</span>
          <span role="columnheader" className="text-right">Durasi</span>
          <span role="columnheader" className="sr-only">Opsi</span>
        </div>
      )}
      <div role="rowgroup">
        {songs.map((song, i) => (
          <SongRow
            key={`${song.youtubeVideoId}-${i}`}
            song={song}
            index={i}
            numbered={numbered}
            onPlay={() => onPlay(i)}
            playlistId={playlistId}
            meta={meta?.(song, i)}
            reorder={
              onReorder && {
                up: i > 0 ? () => onReorder(i, i - 1) : null,
                down: i < songs.length - 1 ? () => onReorder(i, i + 1) : null,
                dragProps: {
                  draggable: true,
                  onDragStart: (e) => {
                    setDragFrom(i);
                    e.dataTransfer.effectAllowed = "move";
                  },
                  onDragOver: (e) => {
                    e.preventDefault();
                    setDragOver(i);
                  },
                  onDragEnd: () => {
                    setDragFrom(null);
                    setDragOver(null);
                  },
                  onDrop: (e) => {
                    e.preventDefault();
                    if (dragFrom != null && dragFrom !== i) onReorder(dragFrom, i);
                    setDragFrom(null);
                    setDragOver(null);
                  },
                },
                isOver: dragOver === i && dragFrom !== i,
              }
            }
          />
        ))}
      </div>
    </div>
  );
}

function SongRow({ song, index, onPlay, playlistId, meta, reorder, numbered }) {
  const { isCurrent, isPlaying } = usePlayState(song);
  const unavailable = !song.available;
  return (
    <div
      role="row"
      {...(reorder?.dragProps ?? {})}
      onDoubleClick={() => !unavailable && onPlay()}
      className={cx(
        "group grid grid-cols-[minmax(0,1fr)_2.25rem] items-center gap-3 rounded-md px-2 py-1.5 transition-colors duration-150 hover:bg-white/[.04] md:grid-cols-[2rem_minmax(0,1fr)_minmax(0,0.7fr)_5.5rem_3.5rem_2.25rem] md:gap-4 md:px-3",
        isCurrent && "bg-white/[.04]",
        reorder?.isOver && "ring-1 ring-brand/60"
      )}
    >
      {/* index / play */}
      <div role="cell" className="relative hidden h-8 place-items-center md:grid">
        <span className={cx("tabular-nums text-fg-3 group-hover:invisible group-focus-within:invisible", isCurrent && "invisible")}>
          {numbered ? index + 1 : ""}
        </span>
        {isCurrent && !unavailable && (
          <span className="absolute inset-0 grid place-items-center group-hover:invisible group-focus-within:invisible">
            <EqBars playing={isPlaying} />
          </span>
        )}
        <button
          onClick={onPlay}
          disabled={unavailable}
          aria-label={isPlaying ? `Jeda ${song.title}` : `Putar ${song.title}`}
          className="absolute inset-0 grid place-items-center rounded-full text-fg opacity-0 group-hover:opacity-100 focus-visible:opacity-100 group-focus-within:opacity-100 disabled:hidden"
        >
          {isPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
        </button>
        {unavailable && <Ban className="absolute size-4 text-fg-3 opacity-0 group-hover:opacity-100" aria-hidden />}
      </div>

      {/* title */}
      <div role="cell" className="flex min-w-0 items-center gap-3">
        <button onClick={onPlay} disabled={unavailable} className="relative shrink-0 md:pointer-events-none" tabIndex={-1} aria-hidden>
          <Artwork song={song} className={cx("size-10", unavailable && "opacity-40 grayscale")} rounded="rounded-sm" />
        </button>
        <div className="min-w-0">
          <div className={cx("truncate font-semibold", isCurrent ? "text-brand-hover" : "text-fg", unavailable && "text-fg-3")}>{song.title}</div>
          <div className="flex min-w-0 items-center gap-2 text-small text-fg-2">
            {unavailable ? (
              <span className="truncate text-fg-3">Tidak tersedia · {song.channelTitle}</span>
            ) : (
              <span className="truncate md:hidden">{meta ?? song.channelTitle}</span>
            )}
            {!unavailable && song.genre && <span className="hidden truncate md:inline">{song.genre}</span>}
          </div>
        </div>
      </div>

      <div role="cell" className="hidden min-w-0 truncate text-fg-2 md:block">
        {meta ?? (
          <Link to={`/explore?q=${encodeURIComponent(song.channelTitle)}`} className="hover:text-fg hover:underline">
            {song.channelTitle}
          </Link>
        )}
      </div>

      <div role="cell" className="hidden items-center justify-end gap-0.5 md:flex">
        {reorder && (
          <span className="flex opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            <GripVertical className="mr-1 size-4 cursor-grab self-center text-fg-3" aria-hidden />
            <IconButton label="Pindah ke atas" size="sm" disabled={!reorder.up} onClick={reorder.up ?? undefined} className="size-7">
              <ChevronUp className="size-4" />
            </IconButton>
            <IconButton label="Pindah ke bawah" size="sm" disabled={!reorder.down} onClick={reorder.down ?? undefined} className="size-7">
              <ChevronDown className="size-4" />
            </IconButton>
          </span>
        )}
        <FavoriteButton song={song} className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 aria-pressed:opacity-100" />
      </div>

      <div role="cell" className="hidden text-right tabular-nums text-fg-2 md:block">
        {formatTime(song.duration)}
      </div>

      <div role="cell" className="flex justify-end">
        <SongMenu song={song} playlistId={playlistId} buttonClassName="md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100" />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- Cards */
export function SongCard({ song, onPlay, subtitle }) {
  const { isCurrent, isPlaying } = usePlayState(song);
  const unavailable = !song.available;
  return (
    <div className="group relative rounded-lg bg-surface/60 p-3 transition-colors duration-250 hover:bg-surface">
      <div className="relative">
        <Artwork song={song} className={cx("aspect-square w-full shadow-lg shadow-black/40", unavailable && "opacity-40 grayscale")} />
        {!unavailable && (
          <button
            onClick={onPlay}
            aria-label={isPlaying ? `Jeda ${song.title}` : `Putar ${song.title}`}
            className={cx(
              "absolute bottom-2 right-2 grid size-11 place-items-center rounded-full bg-brand text-white shadow-lg shadow-black/50 transition-all duration-250 hover:scale-105 hover:bg-brand-hover focus-visible:translate-y-0 focus-visible:opacity-100",
              isCurrent ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100"
            )}
          >
            {isPlaying ? <Pause className="size-5 fill-current" /> : <Play className="ml-0.5 size-5 fill-current" />}
          </button>
        )}
      </div>
      <div className="mt-3 min-w-0">
        <div className={cx("truncate font-semibold", isCurrent && "text-brand-hover")}>{song.title}</div>
        <div className="truncate text-small text-fg-2">{unavailable ? "Tidak tersedia" : subtitle ?? song.channelTitle}</div>
      </div>
    </div>
  );
}

export function CollectionCard({ to, title, subtitle, songs = [], onPlay, hue }) {
  return (
    <div className="group relative rounded-lg bg-surface/60 p-3 transition-colors duration-250 hover:bg-surface">
      <div className="relative">
        <Collage songs={songs} fallbackHue={hue} title={title} className="aspect-square w-full shadow-lg shadow-black/40" />
        {songs.length > 0 && (
          <button
            onClick={onPlay}
            aria-label={`Putar ${title}`}
            className="absolute bottom-2 right-2 z-10 grid size-11 translate-y-1 place-items-center rounded-full bg-brand text-white opacity-0 shadow-lg shadow-black/50 transition-all duration-250 hover:scale-105 hover:bg-brand-hover focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100"
          >
            <Play className="ml-0.5 size-5 fill-current" />
          </button>
        )}
      </div>
      <div className="mt-3 min-w-0">
        {to ? (
          <Link to={to} className="block truncate font-semibold after:absolute after:inset-0 after:content-[''] hover:underline">
            {title}
          </Link>
        ) : (
          <div className="truncate font-semibold">{title}</div>
        )}
        <div className="line-clamp-2 text-small text-fg-2">{subtitle}</div>
      </div>
    </div>
  );
}

export function CardGrid({ children, className }) {
  return <div className={cx("grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6", className)}>{children}</div>;
}
