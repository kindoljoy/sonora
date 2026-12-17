import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useUI = create(
  persist(
    (set) => ({
      addToPlaylistSongs: null,
      createPlaylistOpen: false,
      createPlaylistThenAdd: null,
      shortcutsOpen: false,
      videoMinimized: false,
      /** Now Playing layout: "video" (large embed) | "audio" (artwork-first, 200×200 embed) */
      nowPlayingMode: "video",
      openAddToPlaylist: (songs) => set({ addToPlaylistSongs: songs }),
      closeAddToPlaylist: () => set({ addToPlaylistSongs: null }),
      openCreatePlaylist: (thenAdd = null) => set({ createPlaylistOpen: true, createPlaylistThenAdd: thenAdd, addToPlaylistSongs: null }),
      closeCreatePlaylist: () => set({ createPlaylistOpen: false, createPlaylistThenAdd: null }),
      setShortcutsOpen: (v) => set({ shortcutsOpen: v }),
      setVideoMinimized: (v) => set({ videoMinimized: v }),
      setNowPlayingMode: (mode) => set({ nowPlayingMode: mode }),
    }),
    { name: "sonora-ui", partialize: (s) => ({ nowPlayingMode: s.nowPlayingMode }) }
  )
);
