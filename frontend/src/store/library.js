import { create } from "zustand";
import { api } from "../api/client";
import { normalizeSong, normalizeSongs } from "../api/songs";
import { toast } from "./toast";

export const defaultSettings = {
  autoplayNext: true,
  historyEnabled: true,
  searchHistoryEnabled: true,
  shortcutsEnabled: true,
  seekStep: 10,
};

/** History rule (PRD §5.8): recorded once a track has been listened to for
 *  HISTORY_THRESHOLD seconds, or to its end if shorter. Enforced server-side too. */
export const HISTORY_THRESHOLD = 30;

const normPlaylist = (p) => ({ ...p, songs: normalizeSongs(p.songs ?? []) });
const normEntry = (h) => ({ ...h, song: normalizeSong(h.song) });
const fail = (e, fallback) => toast(e?.message || fallback, { tone: "error" });

const empty = {
  loaded: false,
  loadError: null,
  playlists: [],
  favorites: [], // songs, newest first
  history: [],
  searchHistory: [],
  settings: defaultSettings,
};

/** The signed-in user's library, mirrored from the API with optimistic updates. */
export const useLibrary = create((set, get) => ({
  ...empty,

  reset: () => set(empty),

  async load() {
    set({ loadError: null });
    try {
      const [pl, fav, hist, search, settings] = await Promise.all([
        api.get("playlists"),
        api.get("favorites"),
        api.get("history", { per_page: 100 }),
        api.get("search/history"),
        api.get("settings"),
      ]);
      set({
        loaded: true,
        playlists: pl.data.map(normPlaylist),
        favorites: normalizeSongs(fav.data),
        history: hist.data.map(normEntry),
        searchHistory: search.data,
        settings: { ...defaultSettings, ...settings.data },
      });
    } catch (e) {
      set({ loaded: true, loadError: e.message });
    }
  },

  // ---------------- Playlists (PL-01..08) ----------------
  async createPlaylist({ name, description = "" }) {
    const { data } = await api.post("playlists", { name: name.trim(), description: description.trim() || null });
    const pl = normPlaylist(data);
    set({ playlists: [pl, ...get().playlists] });
    return pl;
  },

  async updatePlaylist(id, patch) {
    const { data } = await api.put(`playlists/${id}`, patch);
    set({ playlists: get().playlists.map((p) => (p.id === id ? normPlaylist(data) : p)) });
  },

  async deletePlaylist(id) {
    await api.del(`playlists/${id}`);
    set({ playlists: get().playlists.filter((p) => p.id !== id) });
  },

  /** Returns "added" | "exists"; throws on other errors. */
  async addToPlaylist(id, song) {
    const pl = get().playlists.find((p) => p.id === id);
    if (pl?.songs.some((s) => s.youtubeVideoId === song.youtubeVideoId)) return "exists";
    try {
      const { data } = await api.post(`playlists/${id}/songs`, { video_id: song.youtubeVideoId });
      set({ playlists: get().playlists.map((p) => (p.id === id ? normPlaylist(data) : p)) });
      return "added";
    } catch (e) {
      if (e.status === 422 && e.field("video_id")?.includes("sudah ada")) return "exists";
      throw e;
    }
  },

  async removeFromPlaylist(id, song) {
    const before = get().playlists;
    set({ playlists: before.map((p) => (p.id === id ? { ...p, songs: p.songs.filter((s) => s.youtubeVideoId !== song.youtubeVideoId) } : p)) });
    try {
      await api.del(`playlists/${id}/songs/${song.id}`);
    } catch (e) {
      set({ playlists: before });
      fail(e, "Gagal menghapus lagu dari playlist");
    }
  },

  async reorderPlaylist(id, from, to) {
    const before = get().playlists;
    const pl = before.find((p) => p.id === id);
    if (!pl) return;
    const songs = [...pl.songs];
    const [m] = songs.splice(from, 1);
    songs.splice(to, 0, m);
    set({ playlists: before.map((p) => (p.id === id ? { ...p, songs } : p)) });
    try {
      await api.put(`playlists/${id}/reorder`, { song_ids: songs.map((s) => s.id) });
    } catch (e) {
      set({ playlists: before });
      fail(e, "Gagal mengubah urutan");
    }
  },

  // ---------------- Favorites ----------------
  isFavorite: (song) => get().favorites.some((f) => f.youtubeVideoId === song?.youtubeVideoId),

  /** Optimistic toggle; returns the new state (true = favorited). */
  toggleFavorite(song) {
    const before = get().favorites;
    const existing = before.find((f) => f.youtubeVideoId === song.youtubeVideoId);
    if (existing) {
      set({ favorites: before.filter((f) => f !== existing) });
      api.del(`favorites/${existing.id}`).catch((e) => {
        set({ favorites: get().favorites.some((f) => f.youtubeVideoId === song.youtubeVideoId) ? get().favorites : [existing, ...get().favorites] });
        fail(e, "Gagal menghapus dari Favorit");
      });
      return false;
    }
    set({ favorites: [song, ...before] });
    api
      .post("favorites", { video_id: song.youtubeVideoId })
      .then(({ data }) => {
        const saved = normalizeSong(data);
        set({ favorites: get().favorites.map((f) => (f.youtubeVideoId === saved.youtubeVideoId ? saved : f)) });
      })
      .catch((e) => {
        set({ favorites: get().favorites.filter((f) => f.youtubeVideoId !== song.youtubeVideoId) });
        fail(e, "Gagal menambah ke Favorit");
      });
    return true;
  },

  // ---------------- History ----------------
  async recordHistory(song, listenedSeconds) {
    try {
      const res = await api.post("history", { video_id: song.youtubeVideoId, listened_seconds: Math.round(listenedSeconds) });
      if (res?.recorded) set({ history: [normEntry(res.data), ...get().history] });
    } catch {
      // History is best-effort; never interrupt playback for it.
    }
  },

  async removeHistory(id) {
    const before = get().history;
    set({ history: before.filter((h) => h.id !== id) });
    try {
      await api.del(`history/${id}`);
    } catch (e) {
      set({ history: before });
      fail(e, "Gagal menghapus riwayat");
    }
  },

  async clearHistory() {
    await api.del("history");
    set({ history: [] });
  },

  // ---------------- Search history (recorded server-side on search) ----------------
  async refreshSearchHistory() {
    try {
      const { data } = await api.get("search/history");
      set({ searchHistory: data });
    } catch {
      /* non-critical */
    }
  },

  async removeSearch(id) {
    const before = get().searchHistory;
    set({ searchHistory: before.filter((s) => s.id !== id) });
    try {
      await api.del(`search/history/${id}`);
    } catch (e) {
      set({ searchHistory: before });
      fail(e, "Gagal menghapus riwayat pencarian");
    }
  },

  async clearSearchHistory() {
    await api.del("search/history");
    set({ searchHistory: [] });
  },

  // ---------------- Settings ----------------
  async updateSettings(patch) {
    const before = get().settings;
    set({ settings: { ...before, ...patch } });
    try {
      const { data } = await api.put("settings", patch);
      set({ settings: { ...defaultSettings, ...data } });
    } catch (e) {
      set({ settings: before });
      fail(e, "Gagal menyimpan pengaturan");
    }
  },
}));
