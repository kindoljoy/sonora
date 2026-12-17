import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, Clock, Compass, Play } from "lucide-react";
import { SectionHeader, Skeleton, ErrorState, Artwork, EmptyState, Button } from "../components/ui";
import { SongCard, CollectionCard, CardGrid } from "../components/songs";
import { useAuth } from "../store/auth";
import { useLibrary } from "../store/library";
import { usePlayer } from "../store/player";
import { useUI } from "../store/ui";
import { api } from "../api/client";
import { normalizeSongs } from "../api/songs";
import { greeting } from "../lib/format";

function useRemote(path) {
  const [state, setState] = useState({ status: "loading", data: null, meta: null });
  const load = () => {
    setState({ status: "loading", data: null, meta: null });
    api
      .get(path)
      .then((res) => setState({ status: "ok", data: res.data, meta: res.meta }))
      .catch((e) => setState({ status: "error", data: null, error: e.message }));
  };
  useEffect(load, [path]); // eslint-disable-line react-hooks/exhaustive-deps
  return [state, load];
}

function CardSkeletons({ n = 4 }) {
  return (
    <CardGrid>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="space-y-3 p-3">
          <Skeleton className="aspect-square w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </CardGrid>
  );
}

export default function Home() {
  const user = useAuth((s) => s.user);
  const loaded = useLibrary((s) => s.loaded);
  const history = useLibrary((s) => s.history);
  const favorites = useLibrary((s) => s.favorites);
  const playlists = useLibrary((s) => s.playlists);
  const playSongs = usePlayer((s) => s.playSongs);
  const openCreate = useUI((s) => s.openCreatePlaylist);
  const [curated, reloadCurated] = useRemote("collections");
  const [recs] = useRemote("recommendations");

  // Unique recently-played songs, newest first
  const recent = useMemo(() => {
    const seen = new Set();
    return history
      .map((h) => h.song)
      .filter((s) => s && (seen.has(s.youtubeVideoId) ? false : seen.add(s.youtubeVideoId)))
      .slice(0, 6);
  }, [history]);

  const recSongs = useMemo(() => normalizeSongs(recs.data ?? []), [recs.data]);
  const collections = useMemo(() => (curated.data ?? []).map((c) => ({ ...c, songs: normalizeSongs(c.songs) })), [curated.data]);

  const quick = [
    { to: "/library?tab=favorites", label: "Favorit", icon: Heart, sub: `${favorites.length} lagu`, tint: "bg-brand-muted/60 text-brand-hover" },
    { to: "/library?tab=history", label: "Riwayat", icon: Clock, sub: "Baru diputar", tint: "bg-surface text-fg-2" },
    { to: "/explore", label: "Jelajahi", icon: Compass, sub: "Cari musik", tint: "bg-surface text-fg-2" },
  ];

  return (
    <div className="space-y-10 pb-4">
      <header className="animate-fade-up pt-2">
        <p className="text-small font-semibold uppercase tracking-[0.2em] text-fg-3">Your Personal Music Space</p>
        <h1 className="mt-1 text-[28px] font-bold tracking-tight md:text-display">
          {greeting()}, {user?.name?.split(" ")[0]}
        </h1>
      </header>

      {/* Quick access */}
      <section aria-label="Akses cepat" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {quick.map(({ to, label, icon: Icon, sub, tint }) => (
          <Link key={to} to={to} className="group flex items-center gap-3 overflow-hidden rounded-md bg-surface/70 pr-4 transition-colors duration-150 hover:bg-hover">
            <span className={`grid size-14 shrink-0 place-items-center ${tint}`}>
              <Icon className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{label}</span>
              <span className="block text-small text-fg-3">{sub}</span>
            </span>
          </Link>
        ))}
        {recent.slice(0, 3).map((s, i) => (
          <button
            key={s.youtubeVideoId}
            onClick={() => playSongs(recent, i)}
            className="group flex items-center gap-3 overflow-hidden rounded-md bg-surface/70 pr-3 text-left transition-colors duration-150 hover:bg-hover"
          >
            <Artwork song={s} className="size-14 shrink-0" rounded="rounded-none" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{s.title}</span>
              <span className="block truncate text-small text-fg-3">{s.channelTitle}</span>
            </span>
            <span className="grid size-8 place-items-center rounded-full bg-brand text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <Play className="ml-0.5 size-4 fill-current" />
            </span>
          </button>
        ))}
      </section>

      {/* Recently played */}
      <section>
        <SectionHeader
          title="Baru diputar"
          action={
            recent.length > 0 && (
              <Link to="/library?tab=history" className="text-small font-semibold text-fg-2 hover:text-fg hover:underline">
                Lihat semua
              </Link>
            )
          }
        />
        {!loaded ? (
          <CardSkeletons />
        ) : recent.length ? (
          <CardGrid>
            {recent.map((s, i) => (
              <SongCard key={s.youtubeVideoId} song={s} onPlay={() => playSongs(recent, i)} />
            ))}
          </CardGrid>
        ) : (
          <EmptyState icon={Clock} title="Belum ada riwayat" action={<Link to="/explore" className="font-semibold text-brand-hover hover:underline">Cari lagu pertama</Link>}>
            Lagu yang kamu dengarkan akan muncul di sini.
          </EmptyState>
        )}
      </section>

      {/* Personal playlists */}
      <section>
        <SectionHeader
          title="Playlist kamu"
          action={
            <Link to="/library" className="text-small font-semibold text-fg-2 hover:text-fg hover:underline">
              Buka Library
            </Link>
          }
        />
        {!loaded ? (
          <CardSkeletons />
        ) : playlists.length ? (
          <CardGrid>
            {playlists.slice(0, 6).map((p) => (
              <CollectionCard
                key={p.id}
                to={`/playlist/${p.id}`}
                title={p.name}
                subtitle={`${p.songs.length} lagu${p.description ? ` · ${p.description}` : ""}`}
                songs={p.songs}
                onPlay={() => playSongs(p.songs)}
              />
            ))}
          </CardGrid>
        ) : (
          <EmptyState title="Belum ada playlist" action={<Button variant="primary" onClick={() => openCreate()}>Buat playlist</Button>}>
            Kumpulkan lagu favoritmu dalam playlist pribadi.
          </EmptyState>
        )}
      </section>

      {/* Curated */}
      <section>
        <SectionHeader title="Pilihan SONORA" subtitle="Koleksi kurasi tim" />
        {curated.status === "loading" && <CardSkeletons />}
        {curated.status === "error" && <ErrorState message={curated.error ?? "Koleksi kurasi gagal dimuat."} onRetry={reloadCurated} />}
        {curated.status === "ok" &&
          (collections.length ? (
            <CardGrid>
              {collections.map((c) => (
                <CollectionCard key={c.id} title={c.title} subtitle={c.description} songs={c.songs} onPlay={() => playSongs(c.songs)} />
              ))}
            </CardGrid>
          ) : (
            <p className="text-fg-3">Belum ada koleksi kurasi.</p>
          ))}
      </section>

      {/* Recommendations (simple, transparent rule — PRD §5.15) */}
      {recSongs.length > 0 && (
        <section>
          <SectionHeader title="Mungkin kamu suka" subtitle={`Berdasarkan genre di Favorit kamu: ${(recs.meta?.genres ?? []).join(", ")}`} />
          <CardGrid>
            {recSongs.map((s, i) => (
              <SongCard key={s.youtubeVideoId} song={s} onPlay={() => playSongs(recSongs, i)} subtitle={[s.channelTitle, s.genre].filter(Boolean).join(" · ")} />
            ))}
          </CardGrid>
        </section>
      )}
    </div>
  );
}
