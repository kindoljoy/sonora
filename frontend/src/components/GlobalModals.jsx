import { useEffect, useState } from "react";
import { Check, Plus, X, CircleCheck, CircleAlert } from "lucide-react";
import { Modal, Button, Field, inputClass, Collage, Kbd } from "./ui";
import { useUI } from "../store/ui";
import { useLibrary } from "../store/library";
import { useToast, toast } from "../store/toast";
import { SHORTCUTS } from "../hooks/useKeyboardShortcuts";
import { cx } from "../lib/format";
import { useNavigate } from "react-router-dom";

export function PlaylistFormModal({ open, onClose, initial, onSubmit, title, submitLabel }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) {
      setSaving(false);
      setName(initial?.name ?? "");
      setDescription(initial?.description ?? "");
      setError(null);
    }
  }, [open, initial]);

  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) return setError("Nama playlist wajib diisi.");
    if (name.trim().length > 60) return setError("Maksimal 60 karakter.");
    setSaving(true);
    setError(null);
    try {
      await onSubmit({ name: name.trim(), description: description.trim() });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button variant="primary" type="submit" form="playlist-form" loading={saving}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <form id="playlist-form" onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Nama" id="pl-name" error={error}>
          <input id="pl-name" autoFocus className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Mis. Lagu untuk hujan" maxLength={80} aria-invalid={!!error} />
        </Field>
        <Field label="Deskripsi (opsional)" id="pl-desc">
          <textarea id="pl-desc" rows={3} className={cx(inputClass, "h-auto py-2.5")} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ceritakan playlist ini" maxLength={300} />
        </Field>
      </form>
    </Modal>
  );
}

function CreatePlaylistModal() {
  const open = useUI((s) => s.createPlaylistOpen);
  const thenAdd = useUI((s) => s.createPlaylistThenAdd);
  const close = useUI((s) => s.closeCreatePlaylist);
  const create = useLibrary((s) => s.createPlaylist);
  const addToPlaylist = useLibrary((s) => s.addToPlaylist);
  const navigate = useNavigate();
  return (
    <PlaylistFormModal
      open={open}
      onClose={close}
      title="Buat playlist"
      submitLabel="Buat"
      onSubmit={async (data) => {
        const pl = await create(data);
        for (const s of thenAdd ?? []) await addToPlaylist(pl.id, s).catch(() => {});
        close();
        toast(thenAdd?.length ? `Ditambahkan ke “${pl.name}”` : `Playlist “${pl.name}” dibuat`);
        if (!thenAdd?.length) navigate(`/playlist/${pl.id}`);
      }}
    />
  );
}

function AddToPlaylistModal() {
  const songs = useUI((s) => s.addToPlaylistSongs);
  const close = useUI((s) => s.closeAddToPlaylist);
  const openCreate = useUI((s) => s.openCreatePlaylist);
  const playlists = useLibrary((s) => s.playlists);
  const addToPlaylist = useLibrary((s) => s.addToPlaylist);
  const song = songs?.length === 1 ? songs[0] : null;
  const [busy, setBusy] = useState(null);

  return (
    <Modal open={!!songs} onClose={close} title="Tambah ke playlist" description={song ? `“${song.title}” — ${song.channelTitle}` : undefined}>
      <ul className="-mx-2 max-h-80 overflow-y-auto pb-2">
        <li>
          <button onClick={() => openCreate(songs)} className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-hover">
            <span className="grid size-11 place-items-center rounded-sm border border-dashed border-line text-fg-2">
              <Plus className="size-5" />
            </span>
            <span className="font-semibold">Playlist baru</span>
          </button>
        </li>
        {playlists.map((p) => {
          const already = songs?.every((s) => p.songs.some((x) => x.youtubeVideoId === s.youtubeVideoId));
          return (
            <li key={p.id}>
              <button
                disabled={already || busy != null}
                aria-busy={busy === p.id}
                onClick={async () => {
                  setBusy(p.id);
                  try {
                    for (const s of songs) await addToPlaylist(p.id, s);
                    close();
                    toast(`Ditambahkan ke “${p.name}”`);
                  } catch (e) {
                    toast(e.message, { tone: "error" });
                  } finally {
                    setBusy(null);
                  }
                }}
                className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left hover:bg-hover disabled:cursor-default disabled:hover:bg-transparent"
              >
                <Collage songs={p.songs} title={p.name} className="size-11 shrink-0" rounded="rounded-sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{p.name}</span>
                  <span className="block text-small text-fg-3">{p.songs.length} lagu</span>
                </span>
                {already && (
                  <span className="flex items-center gap-1 text-small text-fg-3">
                    <Check className="size-4" /> Sudah ada
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

function ShortcutsModal() {
  const open = useUI((s) => s.shortcutsOpen);
  const setOpen = useUI((s) => s.setShortcutsOpen);
  const enabled = useLibrary((s) => s.settings.shortcutsEnabled);
  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Pintasan keyboard" description={enabled ? "Aktif saat kursor tidak berada di kolom teks." : "Pintasan sedang dimatikan di Pengaturan."}>
      <ul className="divide-y divide-line pb-3">
        {SHORTCUTS.map((s) => (
          <li key={s.label} className="flex items-center justify-between py-2.5">
            <span className="text-fg-2">{s.label}</span>
            <span className="flex gap-1">
              {s.keys.map((k) => (
                <Kbd key={k}>{k}</Kbd>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

function Toaster() {
  const toasts = useToast((s) => s.toasts);
  const dismiss = useToast((s) => s.dismiss);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--mobile-nav-height)+var(--mobile-player-height)+20px)] z-[70] flex flex-col items-center gap-2 px-4 md:bottom-[calc(var(--player-height)+16px)]"
    >
      {toasts.map((t) => (
        <div key={t.id} className="animate-fade-up pointer-events-auto flex items-center gap-3 rounded-md bg-fg py-2.5 pl-4 pr-2 text-body font-semibold text-bg shadow-xl shadow-black/40">
          {t.tone === "success" && <CircleCheck className="size-4 text-emerald-600" />}
          {t.tone === "error" && <CircleAlert className="size-4 text-red-600" />}
          {t.message}
          <button onClick={() => dismiss(t.id)} aria-label="Tutup notifikasi" className="grid size-6 place-items-center rounded-full text-bg/60 hover:bg-black/10 hover:text-bg">
            <X className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function GlobalModals() {
  return (
    <>
      <CreatePlaylistModal />
      <AddToPlaylistModal />
      <ShortcutsModal />
      <Toaster />
    </>
  );
}
