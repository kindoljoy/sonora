import { useEffect, useMemo, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Plus, Heart, Clock, Play, Shuffle, X, ChartColumn, ListMusic, Info } from "lucide-react";
import { CollectionCard, CardGrid, SongList, FavoriteButton } from "../components/songs";
import { SongMenu } from "../components/SongMenu";
import { Button, EmptyState, IconButton, Modal, Artwork, EqBars, Skeleton, ErrorState } from "../components/ui";
import { useLibrary } from "../store/library";
import { usePlayer } from "../store/player";
import { useUI } from "../store/ui";
import { useCurrentSong } from "../hooks/usePlayerEngine";
import { api } from "../api/client";
import { normalizeSong } from "../api/songs";
import { toast } from "../store/toast";
import { cx, timeAgo, formatTime, formatTotal } from "../lib/format";

const tabs = [
  { id: "playlists", label: "Playlist", icon: ListMusic },
  { id: "favorites", label: "Favorit", icon: Heart },
  { id: "history", label: "Riwayat", icon: Clock },
  { id: "stats", label: "Statistik", icon: ChartColumn },
];

export default function Library() {
  const [params, setParams] = useSearchParams();
  const tab = tabs.some((t) => t.id === params.get("tab")) ? params.get("tab") : "playlists";

  return (
    <div className="space-y-6 pb-4">
      <h1 className="text-h1 font-bold tracking-tight">Library</h1>
      <div role="tablist" aria-label="Bagian library" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto border-b border-line px-4 md:mx-0 md:px-0">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            onClick={() => setParams(id === "playlists" ? {} : { tab: id })}
            className={cx(
              "relative flex h-11 shrink-0 items-center gap-2 px-3 font-semibold transition-colors duration-150",
              tab === id ? "text-fg" : "text-fg-2 hover:text-fg"
            )}
          >
            <Icon className={cx("size-4", tab === id && "text-brand")} />
            {label}
            {tab === id && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-brand" />}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === "playlists" && <PlaylistsTab />}
        {tab === "favorites" && <FavoritesTab />}
        {tab === "history" && <HistoryTab />}
        {tab === "stats" && <StatsTab />}
      </div>
    </div>
  );
}

function PlaylistsTab() {
  const playlists = useLibrary((s) => s.playlists);
  const openCreate = useUI((s) => s.openCreatePlaylist);
  const playSongs = usePlayer((s) => s.playSongs);
  return (
    <CardGrid>
      <button
        onClick={() => openCreate()}
        className="flex flex-col rounded-lg border border-dashed border-line p-3 text-left transition-colors duration-150 hover:border-[#4a4a4a] hover:bg-surface/50"
      >
        <span className="grid aspect-square w-full place-items-center rounded-md bg-bg-2 text-fg-2">
          <Plus className="size-8" />
        </span>
        <span className="mt-3 font-semibold">Playlist baru</span>
        <span className="text-small text-fg-3">Buat koleksi pribadi</span>
      </button>
      {playlists.map((p) => (
        <CollectionCard
          key={p.id}
          to={`/playlist/${p.id}`}
          title={p.name}
          subtitle={`${p.songs.length} lagu`}
          songs={p.songs}
          onPlay={() => playSongs(p.songs)}
        />
      ))}
    </CardGrid>
  );
}

function PlayAllBar({ songs: ids, label }) {
  const playSongs = usePlayer((s) => s.playSongs);
  const shuffle = usePlayer((s) => s.shuffle);
  const toggleShuffle = usePlayer((s) => s.toggleShuffle);
  const total = ids.reduce((t, s) => t + (s.duration ?? 0), 0);
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <Button variant="primary" onClick={() => playSongs(ids)} disabled={!ids.length}>
        <Play className="size-4 fill-current" /> Putar
      </Button>
      <Button
        onClick={() => {
          if (!shuffle) toggleShuffle();
          playSongs(ids, Math.floor(Math.random() * ids.length));
        }}
        disabled={!ids.length}
      >
        <Shuffle className="size-4" /> Acak
      </Button>
      <span className="text-small text-fg-3">
        {ids.length} {label} · {formatTotal(total)}
      </span>
    </div>
  );
}

function FavoritesTab() {
  const favorites = useLibrary((s) => s.favorites);
  const playSongs = usePlayer((s) => s.playSongs);
  const list = favorites;
  if (!list.length)
    return (
      <EmptyState icon={Heart} title="Belum ada favorit" action={<Link to="/explore" className="font-semibold text-brand-hover hover:underline">Cari lagu</Link>}>
        Ketuk ikon hati pada lagu mana pun untuk menyimpannya di sini.
      </EmptyState>
    );
  return (
    <>
      <PlayAllBar songs={favorites} label="lagu favorit" />
      <SongList songs={list} onPlay={(i) => playSongs(favorites, i)} />
    </>
  );
}

function HistoryTab() {
  const history = useLibrary((s) => s.history);
  const removeHistory = useLibrary((s) => s.removeHistory);
  const clearHistory = useLibrary((s) => s.clearHistory);
  const enabled = useLibrary((s) => s.settings.historyEnabled);
  const playSongs = usePlayer((s) => s.playSongs);
  const current = useCurrentSong();
  const status = usePlayer((s) => s.status);
  const [confirm, setConfirm] = useState(false);

  const groups = useMemo(() => {
    const out = [];
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    for (const h of history) {
      const d = new Date(h.playedAt).toDateString();
      const label = d === today ? "Hari ini" : d === yesterday ? "Kemarin" : new Date(h.playedAt).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
      if (out.at(-1)?.label !== label) out.push({ label, items: [] });
      out.at(-1).items.push(h);
    }
    return out;
  }, [history]);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-small text-fg-3">
          <Info className="size-3.5" />
          {enabled ? "Lagu tercatat setelah diputar 30 detik (atau sampai habis bila lebih pendek)." : "Pencatatan riwayat sedang dimatikan di Pengaturan."}
        </p>
        {history.length > 0 && (
          <Button variant="danger" size="sm" onClick={() => setConfirm(true)}>
            Hapus semua riwayat
          </Button>
        )}
      </div>

      {!history.length ? (
        <EmptyState icon={Clock} title="Riwayat kosong">
          Lagu yang kamu dengarkan akan tercatat di sini.
        </EmptyState>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.label}>
              <h2 className="mb-1 px-2 text-caption font-semibold uppercase tracking-wider text-fg-3">{g.label}</h2>
              <ul>
                {g.items.map((h) => {
                  const song = h.song;
                  // Business rule 9: unavailable/deleted references degrade gracefully
                  if (!song)
                    return (
                      <li key={h.id} className="flex items-center gap-3 px-2 py-1.5 text-fg-3">
                        <div className="size-10 rounded-sm bg-surface" /> Video tidak lagi tersedia
                      </li>
                    );
                  const isCurrent = current?.youtubeVideoId === song.youtubeVideoId;
                  return (
                    <li key={h.id} className="group flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-white/[.04]">
                      <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => playSongs([song])} disabled={!song.available} aria-label={`Putar ${song.title}`}>
                        <Artwork song={song} className={cx("size-10 shrink-0", !song.available && "opacity-40 grayscale")} rounded="rounded-sm" />
                        <span className="min-w-0">
                          <span className={cx("flex items-center gap-2 truncate font-semibold", isCurrent && "text-brand-hover", !song.available && "text-fg-3")}>
                            <span className="truncate">{song.title}</span>
                            {isCurrent && status === "playing" && <EqBars />}
                          </span>
                          <span className="block truncate text-small text-fg-2">
                            {song.available ? song.channelTitle : "Tidak tersedia"} · {timeAgo(h.playedAt)}
                            {h.listenedSeconds ? ` · didengar ${formatTime(h.listenedSeconds)}` : ""}
                          </span>
                        </span>
                      </button>
                      <FavoriteButton song={song} className="opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 aria-pressed:opacity-100" />
                      <SongMenu song={song} />
                      <IconButton
                        label="Hapus dari riwayat"
                        size="sm"
                        onClick={() => {
                          removeHistory(h.id);
                          toast("Dihapus dari riwayat");
                        }}
                      >
                        <X className="size-4" />
                      </IconButton>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        size="sm"
        title="Hapus semua riwayat?"
        description="Seluruh riwayat dengar akan dihapus permanen dari akunmu. Tindakan ini tidak bisa dibatalkan."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                clearHistory()
                  .then(() => toast("Riwayat dihapus"))
                  .catch((e) => toast(e.message, { tone: "error" }))
                  .finally(() => setConfirm(false))
              }
            >
              Hapus semua
            </Button>
          </>
        }
      />
    </>
  );
}

/** Listening statistics (PRD §5.14) — estimates from SONORA's own events (GET /api/stats). */
function StatsTab() {
  const historyCount = useLibrary((s) => s.history.length);
  const [state, setState] = useState({ status: "loading" });
  const load = () => {
    setState({ status: "loading" });
    api
      .get("stats")
      .then(({ data }) => {
        const byDay = data.activityByDay.map((d) => ({
          key: d.date,
          label: new Date(d.date + "T00:00:00").toLocaleDateString("id-ID", { weekday: "short" }),
          n: d.plays,
        }));
        setState({
          status: "ok",
          stats: {
            sessions: data.sessions,
            seconds: data.listenedSeconds,
            channelCount: data.distinctChannels,
            top: data.topSongs.map((t) => ({ song: normalizeSong(t.song), n: t.plays })),
            topChannels: data.topChannels.map((c) => [c.channelTitle, c.plays]),
            byDay,
            max: Math.max(1, ...byDay.map((d) => d.n)),
          },
        });
      })
      .catch((e) => setState({ status: "error", error: e.message }));
  };
  useEffect(load, [historyCount]);

  if (state.status === "loading") return <Skeleton className="h-64 w-full" />;
  if (state.status === "error") return <ErrorState message={state.error} onRetry={load} />;
  const { stats } = state;
  if (!stats.sessions) return <EmptyState icon={ChartColumn} title="Belum ada data">Statistik muncul setelah kamu mulai mendengarkan.</EmptyState>;

  return (
    <div className="space-y-6">
      <p className="flex items-center gap-1.5 text-small text-fg-3">
        <Info className="size-3.5" /> Estimasi berdasarkan aktivitas yang tercatat di SONORA, bukan statistik resmi YouTube.
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Sesi pemutaran" value={stats.sessions} />
        <Stat label="Waktu mendengar" value={formatTotal(stats.seconds)} />
        <Stat label="Channel berbeda" value={stats.channelCount} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-line bg-surface/50 p-5">
          <h2 className="mb-4 text-h3 font-semibold">Aktivitas 7 hari terakhir</h2>
          <div className="flex h-40 items-end gap-3" role="img" aria-label={`Jumlah pemutaran per hari: ${stats.byDay.map((d) => `${d.label} ${d.n}`).join(", ")}`}>
            {stats.byDay.map((d) => (
              <div key={d.key} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-caption tabular-nums text-fg-3">{d.n || ""}</span>
                <div className="w-full rounded-t-sm bg-brand/80" style={{ height: `${(d.n / stats.max) * 100}px`, minHeight: d.n ? 4 : 2, opacity: d.n ? 1 : 0.2 }} />
                <span className="text-caption text-fg-3">{d.label}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-xl border border-line bg-surface/50 p-5">
          <h2 className="mb-3 text-h3 font-semibold">Paling sering diputar</h2>
          <ol className="space-y-2">
            {stats.top.map(({ song, n }, i) => (
              <li key={song.youtubeVideoId} className="flex items-center gap-3">
                <span className="w-4 text-right tabular-nums text-fg-3">{i + 1}</span>
                <Artwork song={song} className="size-9 shrink-0" rounded="rounded-sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{song.title}</span>
                  <span className="block truncate text-small text-fg-3">{song.channelTitle}</span>
                </span>
                <span className="text-small tabular-nums text-fg-2">{n}×</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <section className="rounded-xl border border-line bg-surface/50 p-5">
        <h2 className="mb-3 text-h3 font-semibold">Channel favorit</h2>
        <ul className="space-y-2.5">
          {stats.topChannels.map(([name, n]) => (
            <li key={name}>
              <div className="mb-1 flex justify-between text-small">
                <span className="font-semibold">{name}</span>
                <span className="tabular-nums text-fg-3">{n} putaran</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/5">
                <div className="h-full rounded-full bg-fg-2" style={{ width: `${(n / stats.topChannels[0][1]) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-line bg-surface/50 p-5">
      <div className="text-small text-fg-2">{label}</div>
      <div className="mt-1 text-h1 font-bold tabular-nums">{value}</div>
    </div>
  );
}
