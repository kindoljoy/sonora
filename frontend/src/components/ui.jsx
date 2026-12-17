import { useEffect, useId, useRef } from "react";
import { X, TriangleAlert, LoaderCircle } from "lucide-react";
import { cx } from "../lib/format";

/* ------------------------------------------------------------------ Button */
const variants = {
  primary: "bg-brand text-white hover:bg-[#f06a1f] active:bg-[#d24f0a] disabled:bg-brand/50",
  secondary: "bg-surface text-fg border border-line hover:bg-hover",
  ghost: "text-fg-2 hover:text-fg hover:bg-white/5",
  danger: "bg-error/10 text-error border border-error/30 hover:bg-error/20",
};
const sizes = {
  sm: "h-8 px-3 text-small gap-1.5",
  md: "h-10 px-4 text-body gap-2",
  lg: "h-12 px-6 text-body gap-2",
};

export function Button({ variant = "secondary", size = "md", className, loading, children, ...props }) {
  return (
    <button
      className={cx(
        "inline-flex select-none items-center justify-center rounded-full font-semibold whitespace-nowrap transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        sizes[size],
        className
      )}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

/* -------------------------------------------------------------- IconButton */
export function IconButton({ label, active, size = "md", className, children, ...props }) {
  const s = { sm: "size-8", md: "size-9", lg: "size-11" }[size];
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        /\b(absolute|fixed)\b/.test(className ?? "") ? "" : "relative",
        "inline-grid shrink-0 place-items-center rounded-full transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40",
        active ? "text-brand hover:text-brand-hover" : "text-fg-2 hover:text-fg",
        "hover:bg-white/5",
        s,
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* ----------------------------------------------------------------- Artwork */
// Shows the video thumbnail when the API provides one, otherwise a
// deterministic gradient (demo catalog has no thumbnails).
export function Artwork({ song, hue, title, className, rounded = "rounded-md", children }) {
  const h = hue ?? song?.hue ?? 20;
  const label = title ?? song?.title ?? "";
  if (song?.thumbnailUrl) {
    return (
      <div className={cx("relative isolate overflow-hidden bg-surface", rounded, className)} aria-hidden>
        <img src={song.thumbnailUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 size-full object-cover" />
        {children}
      </div>
    );
  }
  const initials = label
    .replace(/\(.*?\)/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <div
      className={cx("relative isolate overflow-hidden [container-type:inline-size]", rounded, className)}
      style={{
        background: `radial-gradient(120% 90% at 15% 10%, hsl(${h} 70% 58% / .95), transparent 55%),
                     radial-gradient(90% 80% at 90% 100%, hsl(${(h + 40) % 360} 55% 32%), transparent 60%),
                     linear-gradient(160deg, hsl(${h} 35% 22%), hsl(${(h + 20) % 360} 25% 9%))`,
      }}
      aria-hidden
    >
      <span className="absolute bottom-[8%] left-[9%] font-extrabold tracking-tight text-white/85 mix-blend-overlay" style={{ fontSize: "clamp(10px, 28cqw, 64px)" }}>
        {initials}
      </span>
      {children}
    </div>
  );
}

/** Collage cover from up to 4 songs (PL-07). */
export function Collage({ songs, className, rounded = "rounded-md", fallbackHue = 24, title }) {
  if (songs.length < 4) {
    return songs[0] ? (
      <Artwork song={songs[0]} className={className} rounded={rounded} />
    ) : (
      <Artwork hue={fallbackHue} title={title ?? ""} className={className} rounded={rounded} />
    );
  }
  return (
    <div className={cx("grid grid-cols-2 grid-rows-2 overflow-hidden", rounded, className)} aria-hidden>
      {songs.slice(0, 4).map((s) => (
        <Artwork key={s.youtubeVideoId} song={s} title="" rounded="rounded-none" className="size-full" />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ EqBars */
// Decorative playback-state animation (PRD §5.10) — not audio analysis.
export function EqBars({ playing = true, className }) {
  return (
    <span className={cx("inline-flex h-3.5 items-end gap-[2px]", !playing && "eq-paused", className)} aria-hidden>
      {[0, 180, 360, 90].map((d, i) => (
        <span key={i} className="eq-bar w-[3px] rounded-full bg-brand" style={{ height: "100%", animationDelay: `-${d}ms` }} />
      ))}
    </span>
  );
}

/* ------------------------------------------------------------------- Modal */
export function Modal({ open, onClose, title, description, children, footer, size = "md" }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    const el = ref.current;
    const focusables = () => el.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    (el.querySelector("[autofocus]") ?? focusables()[0])?.focus();
    function onKey(e) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
      if (e.key === "Tab") {
        const f = [...focusables()];
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    el.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="animate-fade-up absolute inset-0 bg-black/70 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx(
          "animate-fade-up relative w-full rounded-xl border border-line bg-elevated shadow-2xl shadow-black/60",
          size === "sm" ? "max-w-sm" : size === "lg" ? "max-w-2xl" : "max-w-md"
        )}
      >
        <div className="flex items-start justify-between gap-4 p-6 pb-2">
          <div>
            <h2 id={titleId} className="text-h3 font-semibold">
              {title}
            </h2>
            {description && <p className="mt-1 text-fg-2">{description}</p>}
          </div>
          <IconButton label="Tutup" size="sm" onClick={onClose} className="-mr-2 -mt-1">
            <X className="size-4" />
          </IconButton>
        </div>
        <div className="px-6 py-3">{children}</div>
        {footer && <div className="flex justify-end gap-2 px-6 pb-6 pt-2">{footer}</div>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Form fields */
export function Field({ label, hint, error, children, id }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-small font-semibold text-fg-2">
        {label}
      </label>
      {children}
      {error ? <p className="text-small text-error">{error}</p> : hint ? <p className="text-small text-fg-3">{hint}</p> : null}
    </div>
  );
}

export const inputClass =
  "h-11 w-full rounded-md border border-line bg-bg-2 px-3.5 text-body text-fg placeholder:text-fg-3 transition-colors duration-150 hover:border-[#3d3d3d] focus:border-brand focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-brand/25";

export function Toggle({ checked, onChange, label, description, id }) {
  return (
    <div className="flex items-start justify-between gap-6 py-3">
      <div>
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        {description && <p className="mt-0.5 text-small text-fg-2">{description}</p>}
      </div>
      <button
        id={id}
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx("relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors duration-150", checked ? "bg-brand" : "bg-hover")}
      >
        <span className={cx("absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform duration-150", checked && "translate-x-5")} />
      </button>
    </div>
  );
}

/* -------------------------------------------------------- States & misc */
export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-line px-6 py-14 text-center">
      {Icon && (
        <div className="mb-4 grid size-12 place-items-center rounded-full bg-surface text-fg-2">
          <Icon className="size-5" />
        </div>
      )}
      <h3 className="text-h3 font-semibold">{title}</h3>
      {children && <p className="mt-1.5 max-w-sm text-fg-2">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = "Terjadi kesalahan", message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-lg border border-error/25 bg-error/5 px-6 py-12 text-center">
      <TriangleAlert className="mb-3 size-6 text-error" />
      <h3 className="text-h3 font-semibold">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-fg-2">{message}</p>}
      {onRetry && (
        <Button className="mt-5" onClick={onRetry}>
          Coba lagi
        </Button>
      )}
    </div>
  );
}

export function Skeleton({ className }) {
  return <div className={cx("skeleton rounded-md", className)} />;
}

export function SectionHeader({ title, action, subtitle }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        <h2 className="text-h2 font-semibold tracking-tight">{title}</h2>
        {subtitle && <p className="mt-0.5 text-small text-fg-3">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Badge({ children, tone = "default", className }) {
  const tones = {
    default: "bg-white/5 text-fg-2 border-line",
    brand: "bg-brand-muted/40 text-brand-hover border-brand-muted",
    success: "bg-success/10 text-success border-success/25",
    warning: "bg-warning/10 text-warning border-warning/25",
    error: "bg-error/10 text-error border-error/25",
  };
  return <span className={cx("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-caption font-semibold", tones[tone], className)}>{children}</span>;
}

export function Kbd({ children }) {
  return <kbd className="inline-flex min-w-6 items-center justify-center rounded-sm border border-line bg-bg-2 px-1.5 py-0.5 font-sans text-caption font-semibold text-fg-2">{children}</kbd>;
}
