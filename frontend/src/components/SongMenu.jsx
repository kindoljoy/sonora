import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Ellipsis, ListPlus, ListEnd, ListStart, Heart, Trash2, Radio } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { IconButton } from "./ui";
import { usePlayer } from "../store/player";
import { useLibrary } from "../store/library";
import { useUI } from "../store/ui";
import { toast } from "../store/toast";
import { cx } from "../lib/format";

export function Menu({ label, trigger, items, align = "right", buttonClassName }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const btn = useRef(null);
  const menu = useRef(null);

  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const h = menu.current?.offsetHeight ?? 240;
    const w = menu.current?.offsetWidth ?? 224;
    const below = r.bottom + 6 + h < window.innerHeight - 8;
    setPos({
      top: below ? r.bottom + 6 : Math.max(8, r.top - h - 6),
      left: Math.min(Math.max(8, align === "right" ? r.right - w : r.left), window.innerWidth - w - 8),
    });
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector("[role=menuitem]")?.focus();
    const close = (e) => {
      if (!menu.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      const els = [...(menu.current?.querySelectorAll("[role=menuitem]") ?? [])];
      const i = els.indexOf(document.activeElement);
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        btn.current?.focus();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        els[(i + 1) % els.length]?.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        els[(i - 1 + els.length) % els.length]?.focus();
      } else if (e.key === "Tab") setOpen(false);
    };
    const onScroll = () => setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onScroll);
    document.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, [open]);

  return (
    <>
      <span ref={btn} className="inline-flex">
        {trigger ? (
          trigger({ open, toggle: () => setOpen((o) => !o) })
        ) : (
          <IconButton label={label} size="sm" aria-haspopup="menu" aria-expanded={open} onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }} className={buttonClassName}>
            <Ellipsis className="size-4" />
          </IconButton>
        )}
      </span>
      {open &&
        createPortal(
          <div
            ref={menu}
            role="menu"
            aria-label={label}
            className="animate-fade-up fixed z-[60] w-56 rounded-md border border-line bg-elevated p-1.5 shadow-2xl shadow-black/60"
            style={pos ? { top: pos.top, left: pos.left } : { visibility: "hidden", top: 0, left: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            {items.filter(Boolean).map((it, i) =>
              it === "divider" ? (
                <div key={i} className="my-1 h-px bg-line" />
              ) : (
                <button
                  key={it.label}
                  role="menuitem"
                  disabled={it.disabled}
                  onClick={() => {
                    setOpen(false);
                    it.onSelect();
                  }}
                  className={cx(
                    "flex w-full items-center gap-3 rounded-sm px-2.5 py-2 text-left text-body transition-colors duration-150 hover:bg-hover focus:bg-hover focus:outline-none disabled:opacity-40",
                    it.danger ? "text-error" : "text-fg"
                  )}
                >
                  {it.icon && <it.icon className={cx("size-4 shrink-0", it.danger ? "" : "text-fg-2")} />}
                  {it.label}
                </button>
              )
            )}
          </div>,
          document.body
        )}
    </>
  );
}

/** Standard actions for a music item. */
export function SongMenu({ song, playlistId, buttonClassName }) {
  const player = usePlayer.getState;
  const fav = useLibrary((s) => s.favorites.some((f) => f.youtubeVideoId === song.youtubeVideoId));
  const toggleFavorite = useLibrary((s) => s.toggleFavorite);
  const removeFromPlaylist = useLibrary((s) => s.removeFromPlaylist);
  const openAdd = useUI((s) => s.openAddToPlaylist);
  const navigate = useNavigate();

  return (
    <Menu
      label={`Opsi untuk ${song.title}`}
      buttonClassName={buttonClassName}
      items={[
        { label: "Putar berikutnya", icon: ListStart, onSelect: () => (player().playNext([song]), toast(`“${song.title}” diputar berikutnya`)) },
        { label: "Tambah ke antrean", icon: ListEnd, onSelect: () => (player().addToQueue([song]), toast(`Ditambahkan ke antrean`)) },
        { label: "Tambah ke playlist…", icon: ListPlus, onSelect: () => openAdd([song]) },
        "divider",
        {
          label: fav ? "Hapus dari Favorit" : "Tambah ke Favorit",
          icon: Heart,
          onSelect: () => toast(toggleFavorite(song) ? "Ditambahkan ke Favorit" : "Dihapus dari Favorit"),
        },
        { label: `Cari “${song.channelTitle}”`, icon: Radio, onSelect: () => navigate(`/explore?q=${encodeURIComponent(song.channelTitle)}`) },
        playlistId && "divider",
        playlistId && { label: "Hapus dari playlist ini", icon: Trash2, danger: true, onSelect: () => (removeFromPlaylist(playlistId, song), toast("Dihapus dari playlist")) },
      ]}
    />
  );
}
