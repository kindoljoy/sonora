import { NavLink, Link, useLocation } from "react-router-dom";
import { House, Compass, Library, Plus, Heart, LayoutDashboard, Clock } from "lucide-react";
import { IconButton, Collage } from "../ui";
import { VideoStage } from "../player/VideoStage";
import { useLibrary } from "../../store/library";
import { useAuth } from "../../store/auth";
import { useUI } from "../../store/ui";
import { usePlayer } from "../../store/player";
import { cx } from "../../lib/format";

export function Logo({ className }) {
  return (
    <Link to="/" className={cx("flex items-center gap-2.5 rounded-sm", className)} aria-label="SONORA — Beranda">
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
        <rect width="32" height="32" rx="8" fill="#1C1C1C" />
        <g fill="#EA580C">
          <rect x="7" y="13" width="3" height="6" rx="1.5" />
          <rect x="12" y="9" width="3" height="14" rx="1.5" />
          <rect x="17" y="6" width="3" height="20" rx="1.5" />
          <rect x="22" y="11" width="3" height="10" rx="1.5" />
        </g>
      </svg>
      <span className="text-[17px] font-extrabold tracking-[0.18em]">SONORA</span>
    </Link>
  );
}

export const navItems = [
  { to: "/", label: "Beranda", icon: House, end: true },
  { to: "/explore", label: "Jelajahi", icon: Compass },
  { to: "/library", label: "Library", icon: Library },
];

function NavItem({ to, label, icon: Icon, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cx(
          "group relative flex h-10 items-center gap-3 rounded-md px-3 font-semibold transition-colors duration-150",
          isActive ? "bg-white/[.06] text-fg" : "text-fg-2 hover:bg-white/[.03] hover:text-fg"
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-brand" aria-hidden />}
          <Icon className={cx("size-[18px]", isActive && "text-brand")} />
          {label}
        </>
      )}
    </NavLink>
  );
}

export function Sidebar() {
  const playlists = useLibrary((s) => s.playlists);
  const favCount = useLibrary((s) => s.favorites.length);
  const user = useAuth((s) => s.user);
  const openCreate = useUI((s) => s.openCreatePlaylist);
  const hasSong = usePlayer((s) => s.index >= 0);
  const { pathname } = useLocation();
  const onNowPlaying = pathname === "/now-playing";

  return (
    <aside aria-label="Navigasi utama" data-video-clip className="hidden w-[var(--sidebar-width)] shrink-0 flex-col overflow-y-auto overscroll-contain border-r border-line bg-bg md:flex">
      <div className="px-5 pb-4 pt-5">
        <Logo />
      </div>
      <nav className="space-y-0.5 px-3">
        {navItems.map((n) => (
          <NavItem key={n.to} {...n} />
        ))}
        {user?.role === "admin" && <NavItem to="/admin" label="Admin" icon={LayoutDashboard} />}
      </nav>

      <div className="mx-5 my-4 h-px bg-line" />

      <div className="flex items-center justify-between px-5 pb-2">
        <h2 className="text-caption font-semibold uppercase tracking-wider text-fg-3">Playlist kamu</h2>
        <IconButton label="Buat playlist" size="sm" onClick={() => openCreate()} className="-mr-2 size-7">
          <Plus className="size-4" />
        </IconButton>
      </div>
      <ul className="min-h-[136px] flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
        <li>
          <SideLink to="/library?tab=favorites" icon={<span className="grid size-9 place-items-center rounded-sm bg-brand-muted/60"><Heart className="size-4 fill-brand-hover text-brand-hover" /></span>} title="Favorit" subtitle={`${favCount} lagu`} />
        </li>
        <li>
          <SideLink to="/library?tab=history" icon={<span className="grid size-9 place-items-center rounded-sm bg-surface"><Clock className="size-4 text-fg-2" /></span>} title="Riwayat" subtitle="Baru diputar" />
        </li>
        {playlists.map((p) => (
          <li key={p.id}>
            <SideLink
              to={`/playlist/${p.id}`}
              icon={<Collage songs={p.songs} title={p.name} className="size-9 shrink-0" rounded="rounded-sm" />}
              title={p.name}
              subtitle={`Playlist · ${p.songs.length} lagu`}
            />
          </li>
        ))}
      </ul>

      {/* The embedded player stays visible while something is loaded (PRD §5.4). */}
      {hasSong && (
        <div className="sticky bottom-0 z-10 shrink-0 border-t border-line bg-bg p-4">
          {onNowPlaying ? (
            <p className="rounded-md bg-surface px-3 py-2.5 text-small text-fg-3">Pemutar video sedang tampil di halaman Now Playing.</p>
          ) : (
            <VideoStage compact className="aspect-square w-full" />
          )}
        </div>
      )}
    </aside>
  );
}

function SideLink({ to, icon, title, subtitle }) {
  const { pathname, search } = useLocation();
  const active = pathname + search === to;
  return (
    <Link to={to} className={cx("flex items-center gap-3 rounded-md px-2 py-1.5 transition-colors duration-150 hover:bg-white/[.04]", active && "bg-white/[.06]")}>
      {icon}
      <span className="min-w-0">
        <span className={cx("block truncate font-semibold", active ? "text-brand-hover" : "text-fg")}>{title}</span>
        <span className="block truncate text-small text-fg-3">{subtitle}</span>
      </span>
    </Link>
  );
}
