import { create } from "zustand";
import { persist } from "zustand/middleware";
import { shuffleArray } from "../lib/format";
import { useLibrary, HISTORY_THRESHOLD } from "./library";
import { toast } from "./toast";
import { isSimulated } from "../lib/youtube";

/*
 * Queue + playback state. `status` is the desired/observed state; the
 * engine (components/player/YouTubeHost.jsx) drives the official YouTube
 * IFrame Player from it and reports back through the _engine* actions.
 * Demo-catalog ids (demo…) are not real videos and are simulated instead.
 * Queue, shuffle and repeat stay SONORA-side logic (PRD §5.4).
 */

const YT_ERRORS = {
  2: "Permintaan video tidak valid.",
  5: "Video tidak dapat diputar di browser ini.",
  100: "Video tidak ditemukan, dihapus, atau dijadikan privat.",
  // YouTube also reports 101/150 for some removed videos, so stay general
  101: "Video ini tidak dapat diputar di luar YouTube (embed dinonaktifkan atau video tidak tersedia).",
  150: "Video ini tidak dapat diputar di luar YouTube (embed dinonaktifkan atau video tidak tersedia).",
};

let qidSeq = 1;
const mkItem = (song) => ({ qid: `${Date.now().toString(36)}-${qidSeq++}`, song });
let loadToken = 0;

const LOAD_MS = 550;

export const usePlayer = create(
  persist(
    (set, get) => ({
      queue: [],
      index: -1,
      status: "idle", // idle | loading | playing | paused | ended | error
      error: null,
      position: 0,
      duration: 0, // reported by the player; falls back to song.duration
      loadId: 0, // bumps on every (re)load so the engine knows to load/cue
      autoplay: true,
      seekReq: null, // { t, n } — engine performs seekTo when this changes
      listened: 0,
      recorded: false,
      volume: 80,
      muted: false,
      shuffle: false,
      originalOrder: null,
      repeat: "off", // off | all | one
      sleep: null, // { mode: 'time', endsAt } | { mode: 'end' }
      queueOpen: false,

      current() {
        const { queue, index } = get();
        return queue[index]?.song ?? null;
      },

      // ------------------------------------------------------------ loading
      _load(index, { autoplay = true, auto = false } = {}) {
        const item = get().queue[index];
        if (!item) return;
        const token = ++loadToken;
        set({ index, position: 0, duration: 0, listened: 0, recorded: false, status: "loading", error: null, loadId: get().loadId + 1, autoplay, seekReq: null });
        const song = item.song;
        if (song?.available && !isSimulated(song)) return; // the IFrame engine takes it from here
        setTimeout(() => {
          if (token !== loadToken) return;
          if (!song?.available) return get()._fail(song?.unavailableReason ?? "Video tidak tersedia.", auto);
          set({ status: autoplay ? "playing" : "paused" });
        }, LOAD_MS);
      },

      /** Unplayable track: show the error and, during continuous play, skip on. */
      _fail(message, auto = true) {
        const token = loadToken;
        set({ status: "error", error: message });
        const { queue, index } = get();
        if (auto && useLibrary.getState().settings.autoplayNext && index < queue.length - 1) {
          setTimeout(() => token === loadToken && get().next({ auto: true }), 2200);
        }
      },

      // ------------------------------------------------- engine → store
      /** YT.PlayerState: -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued */
      _engineState(state) {
        const { status } = get();
        if (status === "error") return;
        if (state === 1 && status !== "playing") set({ status: "playing" });
        else if (state === 2 && (status === "playing" || status === "loading")) set({ status: "paused" });
        else if (state === 5 && status === "loading") set({ status: get().autoplay ? "loading" : "paused" });
        else if (state === 0) {
          // record short tracks that finish before the threshold check ran
          get().tick(0);
          get().next({ auto: true });
        }
      },
      _engineError(code) {
        get()._fail(YT_ERRORS[code] ?? `Pemutar YouTube mengalami kesalahan (${code}).`, true);
      },
      _seekTo(t) {
        set({ position: t, seekReq: { t, n: (get().seekReq?.n ?? 0) + 1 } });
      },

      // ----------------------------------------------------------- transport
      play() {
        const { status, index, queue } = get();
        if (index < 0) {
          if (queue.length) get()._load(0);
          return;
        }
        if (status === "paused") set({ status: "playing" });
        else if (status === "ended") {
          set({ status: "playing", listened: 0, recorded: false });
          get()._seekTo(0);
        }
      },
      pause() {
        if (get().status === "playing") set({ status: "paused" });
      },
      toggle() {
        get().status === "playing" ? get().pause() : get().play();
      },
      seek(seconds) {
        const song = get().current();
        if (!song || get().status === "error" || get().status === "loading") return;
        const max = song.duration || get().duration || Infinity;
        const position = Math.min(Math.max(0, seconds), max);
        set({ status: get().status === "ended" ? "paused" : get().status });
        get()._seekTo(position);
      },
      seekBy(delta) {
        get().seek(get().position + delta);
      },
      next({ auto = false } = {}) {
        const { queue, index, repeat, sleep } = get();
        if (!queue.length) return;
        if (auto && sleep?.mode === "end") {
          set({ status: "paused", sleep: null });
          toast("Sleep timer selesai — pemutaran dijeda.");
          return;
        }
        if (auto && repeat === "one") {
          set({ listened: 0, recorded: false, status: "playing" });
          get()._seekTo(0);
          return;
        }
        let ni = index + 1;
        if (ni >= queue.length) {
          if (repeat === "all") ni = 0;
          else if (auto) {
            set({ status: "ended" });
            return;
          } else {
            get()._load(0, { autoplay: false });
            return;
          }
        }
        get()._load(ni, { autoplay: !auto || useLibrary.getState().settings.autoplayNext, auto });
      },
      prev() {
        const { queue, index, position, repeat } = get();
        if (!queue.length) return;
        if (position > 3) return get().seek(0);
        let pi = index - 1;
        if (pi < 0) pi = repeat === "all" ? queue.length - 1 : 0;
        get()._load(pi);
      },

      // --------------------------------------------------------------- tick
      /** dt: seconds since last tick. ext: { position, duration } from the
       *  real player; without it playback is simulated (demo ids). */
      tick(dt, ext) {
        const s = get();
        if (s.sleep?.mode === "time" && Date.now() >= s.sleep.endsAt) {
          set({ sleep: null, status: s.status === "playing" ? "paused" : s.status });
          toast("Sleep timer selesai — pemutaran dijeda.");
          return;
        }
        if (s.status !== "playing") return;
        const song = s.current();
        if (!song) return;
        const position = ext ? ext.position : s.position + dt;
        const listened = s.listened + dt;
        const duration = song.duration || ext?.duration || 0;
        let recorded = s.recorded;
        const threshold = duration > 1 ? Math.min(HISTORY_THRESHOLD, duration - 1) : HISTORY_THRESHOLD;
        if (!recorded && listened >= threshold) {
          useLibrary.getState().recordHistory(song, listened);
          recorded = true;
        }
        if (!ext && duration > 0 && position >= duration) {
          set({ position: duration, listened, recorded });
          get().next({ auto: true });
          return;
        }
        set({ position, listened, recorded, ...(ext ? { duration: ext.duration } : {}) });
      },

      // -------------------------------------------------------------- queue
      /** songs: song objects (from the API). */
      playSongs(songs, startIndex = 0) {
        if (!songs.length) return;
        let ids = [...songs];
        let start = startIndex;
        const originalOrder = null;
        if (get().shuffle) {
          const first = ids[start];
          ids = [first, ...shuffleArray(ids.filter((_, i) => i !== start))];
          start = 0;
        }
        const queue = ids.map(mkItem);
        set({ queue, originalOrder: get().shuffle ? queue.map((q) => q.qid) : originalOrder });
        get()._load(start);
      },
      playSong(song) {
        const cur = get().current();
        if (cur?.youtubeVideoId === song.youtubeVideoId && get().status !== "error") return get().toggle();
        get().playSongs([song]);
      },
      addToQueue(songs) {
        const wasEmpty = get().queue.length === 0;
        const items = songs.map(mkItem);
        set({
          queue: [...get().queue, ...items],
          originalOrder: get().originalOrder ? [...get().originalOrder, ...items.map((i) => i.qid)] : null,
        });
        if (wasEmpty) get()._load(0, { autoplay: false });
      },
      playNext(songs) {
        if (!get().queue.length) return get().playSongs(songs);
        const items = songs.map(mkItem);
        const q = [...get().queue];
        q.splice(get().index + 1, 0, ...items);
        set({ queue: q, originalOrder: get().originalOrder ? [...get().originalOrder, ...items.map((i) => i.qid)] : null });
      },
      removeFromQueue(qid) {
        const { queue, index, status } = get();
        const i = queue.findIndex((q) => q.qid === qid);
        if (i < 0) return;
        const q = queue.filter((x) => x.qid !== qid);
        const originalOrder = get().originalOrder?.filter((x) => x !== qid) ?? null;
        if (i === index) {
          loadToken++;
          if (!q.length) return set({ queue: [], index: -1, status: "idle", position: 0, originalOrder: null });
          set({ queue: q, originalOrder });
          get()._load(Math.min(i, q.length - 1), { autoplay: status === "playing" });
          return;
        }
        set({ queue: q, originalOrder, index: i < index ? index - 1 : index });
      },
      moveInQueue(from, to) {
        const { queue, index } = get();
        if (to < 0 || to >= queue.length || from === to) return;
        const curQid = queue[index]?.qid;
        const q = [...queue];
        const [m] = q.splice(from, 1);
        q.splice(to, 0, m);
        set({ queue: q, index: q.findIndex((x) => x.qid === curQid) });
      },
      clearUpcoming() {
        const { queue, index } = get();
        if (index < 0) return set({ queue: [], originalOrder: null });
        const cur = queue[index];
        set({ queue: [cur], index: 0, originalOrder: null });
      },
      jumpTo(i) {
        get()._load(i);
      },

      // ------------------------------------------------------------- modes
      toggleShuffle() {
        const { shuffle, queue, index, originalOrder } = get();
        if (!shuffle) {
          const head = queue.slice(0, index + 1);
          const tail = shuffleArray(queue.slice(index + 1));
          set({ shuffle: true, originalOrder: queue.map((q) => q.qid), queue: [...head, ...tail] });
        } else {
          const byQid = Object.fromEntries(queue.map((q) => [q.qid, q]));
          const order = (originalOrder ?? []).filter((id) => byQid[id]);
          const restored = [...order.map((id) => byQid[id]), ...queue.filter((q) => !order.includes(q.qid))];
          const curQid = queue[index]?.qid;
          set({ shuffle: false, originalOrder: null, queue: restored, index: restored.findIndex((q) => q.qid === curQid) });
        }
      },
      cycleRepeat() {
        const order = ["off", "all", "one"];
        set({ repeat: order[(order.indexOf(get().repeat) + 1) % order.length] });
      },
      setVolume(v) {
        set({ volume: Math.round(Math.min(100, Math.max(0, v))), muted: false });
      },
      toggleMute() {
        set({ muted: !get().muted });
      },
      setSleep(value) {
        if (value == null) return set({ sleep: null });
        if (value === "end") return set({ sleep: { mode: "end" } });
        set({ sleep: { mode: "time", endsAt: Date.now() + value * 60000 } });
      },
      reset() {
        loadToken++;
        set({ queue: [], index: -1, status: "idle", error: null, position: 0, originalOrder: null, sleep: null, queueOpen: false });
      },
      setQueueOpen(open) {
        set({ queueOpen: typeof open === "boolean" ? open : !get().queueOpen });
      },
    }),
    {
      name: "sonora-player-v2",
      partialize: (s) => ({
        queue: s.queue,
        index: s.index,
        position: s.position,
        volume: s.volume,
        muted: s.muted,
        shuffle: s.shuffle,
        originalOrder: s.originalOrder,
        repeat: s.repeat,
      }),
      merge: (persisted, current) => {
        const merged = { ...current, ...persisted };
        const song = merged.queue?.[merged.index]?.song;
        if (!song) return { ...merged, index: -1, status: "idle", position: 0 };
        // Restored session: cue the track at its last position, paused.
        return song.available
          ? { ...merged, status: isSimulated(song) ? "paused" : "loading", autoplay: false, loadId: 1, recorded: true }
          : { ...merged, status: "error", error: song.unavailableReason };
      },
    }
  )
);
