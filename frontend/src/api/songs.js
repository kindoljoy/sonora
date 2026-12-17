// Song shape used across the UI (from the API's SongResource):
// { id|null, youtubeVideoId, title, channelTitle, thumbnailUrl, duration,
//   genre, available, unavailableReason } + a derived `hue` for the
// gradient fallback artwork.

function hueFor(str = "") {
  // FNV-1a + final avalanche so near-identical ids (demo0000001, …02) spread out
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 0x01000193);
  h ^= h >>> 16;
  h = Math.imul(h, 0x45d9f3b);
  h ^= h >>> 16;
  return (h >>> 0) % 360;
}

export function normalizeSong(s) {
  if (!s) return null;
  return { ...s, duration: s.duration ?? 0, hue: s.hue ?? hueFor(s.youtubeVideoId) };
}

export const normalizeSongs = (list = []) => list.map(normalizeSong).filter(Boolean);

export const songKey = (s) => s.youtubeVideoId;
