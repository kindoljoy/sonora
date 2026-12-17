/** Demo-catalog ids (demo0000001…) are not real YouTube videos: simulate them. */
export const isSimulated = (song) => !!song && /^demo\d+$/.test(song.youtubeVideoId ?? "");

let apiPromise = null;

/** Loads the official IFrame Player API once; resolves with window.YT. */
export function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT);
    };
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    tag.async = true;
    tag.onerror = () => {
      apiPromise = null;
      reject(new Error("Pemutar YouTube gagal dimuat. Periksa koneksi internet."));
    };
    document.head.appendChild(tag);
  });
  return apiPromise;
}
