import { useEffect } from "react";
import { usePlayer } from "../store/player";
import { useLibrary } from "../store/library";

export const SHORTCUTS = [
  { keys: ["Space"], label: "Putar / Jeda" },
  { keys: ["←"], label: "Mundur (detik sesuai pengaturan)" },
  { keys: ["→"], label: "Maju (detik sesuai pengaturan)" },
  { keys: ["M"], label: "Bisukan / Bunyikan" },
  { keys: ["N"], label: "Item antrean berikutnya" },
  { keys: ["P"], label: "Item antrean sebelumnya" },
  { keys: ["Q"], label: "Buka / tutup antrean" },
  { keys: ["/"], label: "Fokus ke pencarian" },
  { keys: ["?"], label: "Tampilkan daftar pintasan" },
];

function isTyping(el) {
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

/** PRD §5.12 — ignores keys while typing, with modifiers, or when a
 *  focused control (button/slider) should handle the key itself. */
export function useKeyboardShortcuts({ onShowHelp, onFocusSearch }) {
  useEffect(() => {
    function onKey(e) {
      if (!useLibrary.getState().settings.shortcutsEnabled) return;
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (isTyping(t)) return;
      if (document.querySelector("[role=dialog]") && e.key !== "?") return;
      const p = usePlayer.getState();
      const step = useLibrary.getState().settings.seekStep;
      const onControl = t?.closest?.("button, a, [role=slider], input[type=range], [role=menuitem]");

      switch (e.key) {
        case " ":
          if (onControl) return; // let Space activate the focused control
          e.preventDefault();
          p.toggle();
          break;
        case "ArrowLeft":
          if (onControl?.matches?.("input[type=range]")) return;
          e.preventDefault();
          p.seekBy(-step);
          break;
        case "ArrowRight":
          if (onControl?.matches?.("input[type=range]")) return;
          e.preventDefault();
          p.seekBy(step);
          break;
        case "m":
        case "M":
          p.toggleMute();
          break;
        case "n":
        case "N":
          p.next();
          break;
        case "p":
        case "P":
          p.prev();
          break;
        case "q":
        case "Q":
          p.setQueueOpen();
          break;
        case "/":
          e.preventDefault();
          onFocusSearch?.();
          break;
        case "?":
          onShowHelp?.();
          break;
        default:
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onShowHelp, onFocusSearch]);
}
