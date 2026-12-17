import { useEffect, useRef, useState } from "react";
import { LoaderCircle, TriangleAlert, SkipForward, Play } from "lucide-react";
import { Artwork, Button } from "../ui";
import { usePlayer } from "../../store/player";
import { useCurrentSong } from "../../hooks/usePlayerEngine";
import { isSimulated, loadYouTubeApi } from "../../lib/youtube";
import { cx } from "../../lib/format";

/*
 * The one and only YouTube embed (PRD §5.4).
 *
 * An <iframe> reloads whenever it is moved in the DOM, so instead of
 * rendering a player inside every <VideoStage>, VideoStage only marks a
 * slot and this fixed-position host follows whichever slot is visible
 * (sidebar on desktop, floating dock on mobile, or the Now Playing page).
 * The embed is never covered by SONORA UI; loading/error states replace
 * it rather than sitting on top of a playing video.
 */

// ---------------------------------------------------------------- slots
const slots = new Set();
export function registerVideoSlot(el) {
  slots.add(el);
  return () => slots.delete(el);
}

function visibleSlot() {
  for (const el of slots) {
    if (!el.isConnected) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return { el, r };
  }
  return null;
}

/** Visible part of the slot: clipped by its scroll container (and the sticky top bar). */
function clipFor(el, r) {
  const box = el.closest("[data-video-clip]");
  if (!box) return null;
  const b = box.getBoundingClientRect();
  const top = b.top + Number(box.dataset.videoClipTop ?? 0);
  return {
    top: Math.max(0, top - r.top),
    bottom: Math.max(0, r.bottom - b.bottom),
  };
}

const TICK_MS = 250;

export function YouTubeHost() {
  const song = useCurrentSong();
  const status = usePlayer((s) => s.status);
  const error = usePlayer((s) => s.error);
  const hostRef = useRef(null);
  const mountRef = useRef(null);
  const playerRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [compact, setCompact] = useState(true);
  const simulated = isSimulated(song);

  // ---- follow the visible slot
  useEffect(() => {
    let raf;
    let last = "";
    const follow = () => {
      const host = hostRef.current;
      const hit = visibleSlot();
      if (host) {
        if (!hit) {
          if (last !== "hidden") {
            host.style.visibility = "hidden";
            last = "hidden";
          }
        } else {
          const { el, r } = hit;
          const c = clipFor(el, r);
          const key = `${r.left}|${r.top}|${r.width}|${r.height}|${c?.top}|${c?.bottom}`;
          if (key !== last) {
            Object.assign(host.style, {
              visibility: "visible",
              left: `${r.left}px`,
              top: `${r.top}px`,
              width: `${r.width}px`,
              height: `${r.height}px`,
              clipPath: c && (c.top || c.bottom) ? `inset(${c.top}px 0 ${c.bottom}px 0)` : "",
            });
            last = key;
            const isCompact = el.dataset.compact === "true";
            setCompact((prev) => (prev === isCompact ? prev : isCompact));
          }
        }
      }
      raf = requestAnimationFrame(follow);
    };
    raf = requestAnimationFrame(follow);
    return () => cancelAnimationFrame(raf);
  }, []);

  // ---- create the player once
  useEffect(() => {
    let cancelled = false;
    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !mountRef.current) return;
        // YT replaces its target node with the iframe, so give it one React doesn't own.
        const target = document.createElement("div");
        mountRef.current.appendChild(target);
        playerRef.current = new YT.Player(target, {
          width: "100%",
          height: "100%",
          // privacy-enhanced mode; no cookies until the user plays
          host: "https://www.youtube-nocookie.com",
          playerVars: { playsinline: 1, rel: 0, origin: window.location.origin },
          events: {
            onReady: () => !cancelled && setReady(true),
            onStateChange: (e) => usePlayer.getState()._engineState(e.data),
            onError: (e) => usePlayer.getState()._engineError(e.data),
          },
        });
      })
      .catch((e) => !cancelled && setApiError(e.message));
    return () => {
      cancelled = true;
      playerRef.current?.destroy?.();
      playerRef.current = null;
      mountRef.current?.replaceChildren();
    };
  }, []);

  // ---- drive the player from the store
  useEffect(() => {
    if (!ready) return;
    const p = playerRef.current;
    let loadedId = 0;
    let lastSeekN = null;
    let loadTimer = null;

    const sync = (s, prev) => {
      const song = s.queue[s.index]?.song;
      const real = song && song.available && !isSimulated(song);

      if (!real) {
        if (prev && prev.queue[prev.index]?.song !== song) p.stopVideo?.();
        loadedId = s.loadId;
        return;
      }

      if (s.loadId !== loadedId) {
        loadedId = s.loadId;
        lastSeekN = s.seekReq?.n ?? null;
        const opts = { videoId: song.youtubeVideoId, startSeconds: Math.floor(s.position || 0) };
        s.autoplay ? p.loadVideoById(opts) : p.cueVideoById(opts);
        p.setVolume(s.volume);
        s.muted ? p.mute() : p.unMute();
        // Autoplay can be blocked by the browser: fall back to paused.
        clearTimeout(loadTimer);
        loadTimer = setTimeout(() => {
          const now = usePlayer.getState();
          if (now.status === "loading" && now.loadId === loadedId) usePlayer.setState({ status: "paused" });
        }, 6000);
        return;
      }

      if (s.seekReq && s.seekReq.n !== lastSeekN) {
        lastSeekN = s.seekReq.n;
        p.seekTo(s.seekReq.t, true);
      }

      const state = p.getPlayerState?.();
      if (s.status === "playing" && state !== 1 && state !== 3) p.playVideo();
      if ((s.status === "paused" || s.status === "idle") && (state === 1 || state === 3)) p.pauseVideo();

      if (!prev || prev.volume !== s.volume) p.setVolume(s.volume);
      if (!prev || prev.muted !== s.muted) (s.muted ? p.mute() : p.unMute());
    };

    sync(usePlayer.getState(), null);
    const unsub = usePlayer.subscribe(sync);
    return () => {
      unsub();
      clearTimeout(loadTimer);
    };
  }, [ready]);

  // ---- clock: real position from the player, simulated for demo ids
  useEffect(() => {
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      const s = usePlayer.getState();
      const song = s.queue[s.index]?.song;
      const p = playerRef.current;
      if (song && !isSimulated(song) && p?.getCurrentTime) {
        s.tick(dt, { position: p.getCurrentTime() || 0, duration: p.getDuration() || 0 });
      } else {
        s.tick(dt);
      }
    }, TICK_MS);
    return () => clearInterval(id);
  }, []);

  const showEmbed = !!song && !simulated && status !== "error";

  return (
    <div
      ref={hostRef}
      className="fixed z-[35] overflow-hidden rounded-lg bg-black"
      style={{ visibility: "hidden", left: 0, top: 0, width: 0, height: 0 }}
      aria-label={song ? `Pemutar video: ${song.title}` : undefined}
      role="region"
    >
      {/* The official embed. Kept mounted (hidden when unused) so it never reloads. */}
      <div ref={mountRef} className={cx("absolute inset-0 [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:size-full", !showEmbed && "invisible")} />

      {song && simulated && <SimulatedFrame song={song} status={status} compact={compact} />}

      {song && apiError && !simulated && <StateOverlay compact={compact} title="Pemutar tidak tersedia" message={apiError} />}

      {song && status === "loading" && !simulated && !ready && (
        <div className="absolute inset-0 grid place-items-center bg-black" role="status" aria-label="Memuat pemutar">
          <LoaderCircle className="size-8 animate-spin text-white/90" />
        </div>
      )}

      {song && status === "error" && <StateOverlay compact={compact} title="Video ini tidak bisa diputar" message={error} skip />}
    </div>
  );
}

function StateOverlay({ compact, title, message, skip }) {
  const song = useCurrentSong();
  return (
    <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black p-4 text-center">
      {song && <Artwork song={song} title="" rounded="rounded-none" className="absolute inset-0 scale-110 opacity-20 blur-2xl" />}
      <TriangleAlert className="relative size-6 text-warning" />
      <p className={cx("relative font-semibold", compact ? "text-small" : "text-body")}>{title}</p>
      <p className={cx("relative max-w-xs text-fg-2", compact ? "text-caption" : "text-small")}>{message}</p>
      {skip && (
        <Button size="sm" className="relative mt-1" onClick={() => usePlayer.getState().next()}>
          <SkipForward className="size-4" /> Lewati
        </Button>
      )}
    </div>
  );
}

/** Stand-in frame for demo-catalog ids, which are not real YouTube videos. */
function SimulatedFrame({ song, status, compact }) {
  return (
    <div className="absolute inset-0">
      <Artwork song={song} title="" rounded="rounded-none" className="absolute inset-0 scale-110 opacity-60 blur-2xl" />
      <div className="absolute inset-0 grid place-items-center p-6">
        <Artwork
          song={song}
          className={cx(
            "aspect-square shadow-2xl shadow-black/60 transition-[opacity,transform] duration-350",
            compact ? "w-[46%]" : "w-[38%] max-w-[260px]",
            status === "playing" ? "scale-100" : "scale-[.97]"
          )}
        />
      </div>
      <div className="absolute left-2 top-2 rounded-sm bg-black/60 px-1.5 py-0.5 text-caption font-semibold text-white/70">Mode demo · simulasi</div>
      {status === "loading" && (
        <div className="absolute inset-0 grid place-items-center bg-black/40" role="status" aria-label="Memuat">
          <LoaderCircle className="size-8 animate-spin text-white/90" />
        </div>
      )}
      {status === "ended" && (
        <div className="absolute inset-0 grid place-items-center bg-black/50">
          <Button size="sm" onClick={() => usePlayer.getState().play()}>
            <Play className="size-4" /> Putar lagi
          </Button>
        </div>
      )}
    </div>
  );
}
