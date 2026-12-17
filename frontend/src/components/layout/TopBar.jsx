import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Settings, Keyboard, LogOut, LayoutDashboard, Search } from "lucide-react";
import { IconButton } from "../ui";
import { Menu } from "../SongMenu";
import { Logo } from "./Sidebar";
import { useAuth } from "../../store/auth";
import { useUI } from "../../store/ui";
import { toast } from "../../store/toast";

export function Avatar({ name = "", className = "size-8 text-small" }) {
  const initials = name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-brand-muted font-bold text-brand-hover ${className}`} aria-hidden>
      {initials || "?"}
    </span>
  );
}

export function TopBar() {
  const navigate = useNavigate();
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const setShortcutsOpen = useUI((s) => s.setShortcutsOpen);

  return (
    <div className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 bg-bg/85 px-4 backdrop-blur-md md:px-8">
      <div className="flex items-center gap-1">
        <Logo className="md:hidden" />
        <span className="hidden gap-1 md:flex">
          <IconButton label="Kembali" onClick={() => navigate(-1)} className="bg-black/30">
            <ChevronLeft className="size-5" />
          </IconButton>
          <IconButton label="Maju" onClick={() => navigate(1)} className="bg-black/30">
            <ChevronRight className="size-5" />
          </IconButton>
        </span>
      </div>
      <div className="flex items-center gap-1">
        <IconButton label="Cari" onClick={() => navigate("/explore")} className="md:hidden">
          <Search className="size-5" />
        </IconButton>
        <Menu
          label="Menu akun"
          trigger={({ open, toggle }) => (
            <button
              onClick={toggle}
              aria-haspopup="menu"
              aria-expanded={open}
              aria-label={`Menu akun ${user?.name ?? ""}`}
              className="flex items-center gap-2 rounded-full bg-black/40 p-1 pr-1 transition-colors hover:bg-surface md:pr-3"
            >
              <Avatar name={user?.name} />
              <span className="hidden max-w-[140px] truncate font-semibold md:block">{user?.name}</span>
            </button>
          )}
          items={[
            { label: "Profil & Pengaturan", icon: Settings, onSelect: () => navigate("/settings") },
            { label: "Pintasan keyboard", icon: Keyboard, onSelect: () => setShortcutsOpen(true) },
            user?.role === "admin" && { label: "Dashboard admin", icon: LayoutDashboard, onSelect: () => navigate("/admin") },
            "divider",
            {
              label: "Keluar",
              icon: LogOut,
              onSelect: async () => {
                await logout().catch(() => {});
                toast("Kamu telah keluar");
                navigate("/login");
              },
            },
          ]}
        />
      </div>
    </div>
  );
}
