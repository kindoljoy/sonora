import { useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { Play, Pause, Shuffle, Pencil, Trash2, ListEnd, Music } from "lucide-react";
import { Collage, Button, EmptyState, IconButton, Modal } from "../components/ui";
import { SongList } from "../components/songs";
import { Menu } from "../components/SongMenu";
import { PlaylistFormModal } from "../components/GlobalModals";
import { useLibrary } from "../store/library";
import { usePlayer } from "../store/player";
import { toast } from "../store/toast";
import { useAuth } from "../store/auth";
import { formatTotal } from "../lib/format";
import NotFound from "./NotFound";

export default function PlaylistDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const playlist = useLibrary((s) => s.playlists.find((p) => String(p.id) === id));
  const { updatePlaylist, deletePlaylist, reorderPlaylist } = useLibrary.getState();
  const user = useAuth((s) => s.user);
  const playSongs = usePlayer((s) => s.playSongs);
  const addToQueue = usePlayer((s) => s.addToQueue);
  const shuffle = usePlayer((s) => s.shuffle);
  const toggleShuffle = usePlayer((s) => s.toggleShuffle);
  const status = usePlayer((s) => s.status);
  const toggle = usePlayer((s) => s.toggle);
  const currentVideoId = usePlayer((s) => s.queue[s.index]?.song?.youtubeVideoId);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!playlist) return <NotFound />;

  const songs = playlist.songs;
  const total = songs.reduce((t, s) => t + (s.duration ?? 0), 0);
  const isThisPlaying = !!currentVideoId && songs.some((s) => s.youtubeVideoId === currentVideoId) && status === "playing";

  return (
    <div className="pb-4">
      <header className="relative -mx-4 -mt-2 flex flex-col gap-6 px-4 pb-8 pt-6 md:-mx-8 md:flex-row md:items-end md:px-8">
        <div className="pointer-events-none absolute inset-0 -top-16 bg-gradient-to-b from-brand-muted/25 to-transparent" aria-hidden />
        <Collage songs={songs} title={playlist.name} className="relative size-44 shrink-0 shadow-2xl shadow-black/60 md:size-52" rounded="rounded-lg" />
        <div className="relative min-w-0">
          <p className="text-small font-semibold uppercase tracking-[0.18em] text-fg-2">Playlist</p>
          <h1 className="mt-1 break-words text-[32px] font-bold leading-tight tracking-tight md:text-[44px]">{playlist.name}</h1>
          {playlist.description && <p className="mt-2 max-w-2xl text-fg-2">{playlist.description}</p>}
          <p className="mt-2 text-small text-fg-2">
            <span className="font-semibold text-fg">{user?.name}</span> · {songs.length} lagu{songs.length > 0 && `, ${formatTotal(total)}`}
          </p>
        </div>
      </header>

      <div className="mb-6 flex items-center gap-3">
        <button
          onClick={() => (isThisPlaying ? toggle() : playSongs(songs))}
          disabled={!songs.length}
          aria-label={isThisPlaying ? "Jeda playlist" : "Putar playlist"}
          className="grid size-14 place-items-center rounded-full bg-brand text-white shadow-lg shadow-black/40 transition-transform duration-150 hover:scale-105 hover:bg-brand-hover disabled:opacity-40 disabled:hover:scale-100"
        >
          {isThisPlaying ? <Pause className="size-6 fill-current" /> : <Play className="ml-0.5 size-6 fill-current" />}
        </button>
        <IconButton
          label="Putar acak"
          size="lg"
          disabled={!songs.length}
          onClick={() => {
            if (!shuffle) toggleShuffle();
            playSongs(songs, Math.floor(Math.random() * songs.length));
          }}
        >
          <Shuffle className="size-5" />
        </IconButton>
        <Menu
          label="Opsi playlist"
          align="left"
          items={[
            { label: "Tambah semua ke antrean", icon: ListEnd, disabled: !songs.length, onSelect: () => (addToQueue(songs), toast("Ditambahkan ke antrean")) },
            { label: "Edit detail", icon: Pencil, onSelect: () => setEditing(true) },
            "divider",
            { label: "Hapus playlist", icon: Trash2, danger: true, onSelect: () => setConfirmDelete(true) },
          ]}
        />
      </div>

      {songs.length ? (
        <>
          <SongList songs={songs} playlistId={playlist.id} onPlay={(i) => playSongs(songs, i)} onReorder={(from, to) => reorderPlaylist(playlist.id, from, to)} />
          <p className="mt-4 px-3 text-small text-fg-3">Seret baris atau gunakan tombol panah untuk mengubah urutan.</p>
        </>
      ) : (
        <EmptyState icon={Music} title="Playlist ini masih kosong" action={<Link to="/explore" className="font-semibold text-brand-hover hover:underline">Cari lagu untuk ditambahkan</Link>}>
          Gunakan menu “…” pada lagu mana pun, lalu pilih “Tambah ke playlist”.
        </EmptyState>
      )}

      <PlaylistFormModal
        open={editing}
        onClose={() => setEditing(false)}
        initial={playlist}
        title="Edit detail playlist"
        submitLabel="Simpan"
        onSubmit={async ({ name, description }) => {
          await updatePlaylist(playlist.id, { name, description: description || null });
          setEditing(false);
          toast("Playlist diperbarui");
        }}
      />

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        size="sm"
        title="Hapus playlist?"
        description={`“${playlist.name}” akan dihapus dari Library. Lagu di dalamnya tidak terpengaruh.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={() =>
                deletePlaylist(playlist.id)
                  .then(() => {
                    toast("Playlist dihapus");
                    navigate("/library");
                  })
                  .catch((e) => toast(e.message, { tone: "error" }))
              }
            >
              Hapus
            </Button>
          </>
        }
      />
    </div>
  );
}
