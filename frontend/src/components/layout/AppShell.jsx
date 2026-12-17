import { useCallback, useEffect, useRef } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { MobileNav } from "./MobileNav";
import { TopBar } from "./TopBar";
import { PlayerBar, MiniPlayer } from "../player/PlayerBar";
import { QueuePanel } from "../player/QueuePanel";
import { MobileVideoDock } from "../player/MobileVideoDock";
import { GlobalModals } from "../GlobalModals";
import { YouTubeHost } from "../player/YouTubeHost";
import { useKeyboardShortcuts } from "../../hooks/useKeyboardShortcuts";
import { useUI } from "../../store/ui";

export function AppShell() {
  const main = useRef(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const setShortcutsOpen = useUI((s) => s.setShortcutsOpen);

  useEffect(() => {
    main.current?.scrollTo({ top: 0 });
  }, [pathname]);

  const onShowHelp = useCallback(() => setShortcutsOpen(true), [setShortcutsOpen]);
  const onFocusSearch = useCallback(() => {
    const el = document.getElementById("search-input");
    if (el) el.focus();
    else navigate("/explore?focus=1");
  }, [navigate]);
  useKeyboardShortcuts({ onShowHelp, onFocusSearch });

  return (
    <div className="flex h-dvh flex-col">
      <a href="#main" className="sr-only z-[80] rounded-md bg-brand px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Lewati ke konten utama
      </a>
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main
          id="main"
          ref={main}
          tabIndex={-1}
          data-video-clip
          data-video-clip-top="64"
          className="min-w-0 flex-1 overflow-y-auto bg-[radial-gradient(1200px_420px_at_20%_-10%,rgba(234,88,12,0.07),transparent_60%)] pb-[calc(var(--mobile-nav-height)+var(--mobile-player-height)+32px)] focus:outline-none md:pb-12"
        >
          <TopBar />
          <div className="px-4 pt-2 md:px-8">
            <Outlet />
          </div>
        </main>
        <QueuePanel />
      </div>
      <PlayerBar />
      <MiniPlayer />
      <MobileVideoDock />
      <YouTubeHost />
      <MobileNav />
      <GlobalModals />
    </div>
  );
}
