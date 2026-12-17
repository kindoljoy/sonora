import { X, Trash2, ChevronUp, ChevronDown, ListMusic } from "lucide-react";
import { Link } from "react-router-dom";
import { Artwork, IconButton, EqBars } from "../ui";
import { usePlayer } from "../../store/player";
import { toast } from "../../store/toast";
import { cx, formatTime, formatTotal } from "../../lib/format";

/** Queue management (PRD §5.5). Rendered as a side column on wide
 *  screens and as a sheet on smaller ones. */
export function QueueList({ compact = false }) {
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const status = usePlayer((s) => s.status);
  const { jumpTo, removeFromQueue, moveInQueue, clearUpcoming } = usePlayer.getState();

  if (!queue.length) {
    return (
      <div className="px-2 py-10 text-center">
        <ListMusic className="mx-auto mb-3 size-6 text-fg-3" />
        <p className="font-semibold">Antrean kosong</p>
        <p className="mt-1 text-small text-fg-2">Tambahkan lagu dari hasil pencarian atau library.</p>
        <Link
          to="/explore"
          onClick={() => usePlayer.getState().setQueueOpen(false)}
          className="mt-4 inline-flex h-8 items-center rounded-full border border-line bg-surface px-3 text-small font-semibold hover:bg-hover"
        >
          Jelajahi musik
        </Link>
      </div>
    );
  }

  const upcoming = queue.slice(index + 1);
  const remaining = upcoming.reduce((t, q) => t + (q.song?.duration ?? 0), 0);
  const common = { index, status, total: queue.length, compact, actions: { jumpTo, removeFromQueue, moveInQueue } };

  return (
    <div className="space-y-5">
      {index >= 0 && (
        <section>
          <h3 className="mb-1.5 px-2 text-caption font-semibold uppercase tracking-wider text-fg-3">Sedang diputar</h3>
          <ul><QueueRow item={queue[index]} i={index} {...common} /></ul>
        </section>
      )}
      <section>
        <div className="mb-1.5 flex items-center justify-between px-2">
          <h3 className="text-caption font-semibold uppercase tracking-wider text-fg-3">
            Berikutnya {upcoming.length > 0 && <span className="normal-case tracking-normal">· {upcoming.length} lagu, {formatTotal(remaining)}</span>}
          </h3>
          {upcoming.length > 0 && (
            <button
              onClick={() => {
                clearUpcoming();
                toast("Antrean dibersihkan");
              }}
              className="inline-flex items-center gap-1 rounded-sm text-small font-semibold text-fg-2 hover:text-fg"
            >
              <Trash2 className="size-3.5" /> Bersihkan
            </button>
          )}
        </div>
        {upcoming.length ? (
          <ul>{upcoming.map((item, k) => <QueueRow key={item.qid} item={item} i={index + 1 + k} {...common} />)}</ul>
        ) : (
          <p className="px-2 text-small text-fg-3">Tidak ada lagu berikutnya.</p>
        )}
      </section>
      {index > 0 && (
        <section>
          <h3 className="mb-1.5 px-2 text-caption font-semibold uppercase tracking-wider text-fg-3">Sudah diputar</h3>
          <ul className="opacity-60">{queue.slice(0, index).map((item, k) => <QueueRow key={item.qid} item={item} i={k} {...common} />)}</ul>
        </section>
      )}
    </div>
  );
}

function QueueRow({ item, i, index, status, total, compact, actions: { jumpTo, removeFromQueue, moveInQueue } }) {
    const song = item.song;
    const isCurrent = i === index;
    return (
      <li className={cx("group flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-white/[.04]", isCurrent && "bg-white/[.05]")}>
        <button onClick={() => jumpTo(i)} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Putar ${song.title}`} aria-current={isCurrent ? "true" : undefined}>
          <Artwork song={song} className={cx("size-10 shrink-0", !song.available && "opacity-40 grayscale")} rounded="rounded-sm" />
          <span className="min-w-0">
            <span className={cx("flex items-center gap-2 font-semibold", isCurrent ? "text-brand-hover" : !song.available && "text-fg-3")}>
              <span className="truncate">{song.title}</span>
              {isCurrent && status === "playing" && <EqBars className="shrink-0" />}
            </span>
            <span className="block truncate text-small text-fg-2">{song.available ? song.channelTitle : "Tidak tersedia"}</span>
          </span>
        </button>
        {!compact && <span className="text-small tabular-nums text-fg-3 group-hover:hidden group-focus-within:hidden">{formatTime(song.duration)}</span>}
        <span className={cx("items-center", compact ? "flex" : "hidden group-hover:flex group-focus-within:flex")}>
          <IconButton label="Naikkan" size="sm" className="size-7" disabled={i === 0} onClick={() => moveInQueue(i, i - 1)}>
            <ChevronUp className="size-4" />
          </IconButton>
          <IconButton label="Turunkan" size="sm" className="size-7" disabled={i === total - 1} onClick={() => moveInQueue(i, i + 1)}>
            <ChevronDown className="size-4" />
          </IconButton>
          <IconButton label="Hapus dari antrean" size="sm" className="size-7" onClick={() => removeFromQueue(item.qid)}>
            <X className="size-4" />
          </IconButton>
        </span>
      </li>
    );
}

export function QueuePanel() {
  const open = usePlayer((s) => s.queueOpen);
  const setOpen = usePlayer((s) => s.setQueueOpen);
  if (!open) return null;
  return (
    <>
      <div className="fixed inset-0 z-30 bg-black/50 xl:hidden" onClick={() => setOpen(false)} aria-hidden />
      <aside
        aria-label="Antrean"
        className={cx(
          "animate-fade-up z-40 flex flex-col border-line bg-bg-2",
          // sheet on small/medium screens
          "fixed inset-x-0 bottom-0 max-h-[80vh] rounded-t-xl border-t md:inset-x-auto md:right-3 md:bottom-[calc(var(--player-height)+12px)] md:top-3 md:max-h-none md:w-[var(--right-panel-width)] md:rounded-xl md:border",
          // docked column on xl
          "xl:static xl:inset-auto xl:z-auto xl:w-[var(--right-panel-width)] xl:max-h-none xl:shrink-0 xl:rounded-none xl:border-0 xl:border-l"
        )}
      >
        <div className="flex items-center justify-between px-4 pb-2 pt-4">
          <h2 className="text-h3 font-semibold">Antrean</h2>
          <IconButton label="Tutup antrean" size="sm" onClick={() => setOpen(false)}>
            <X className="size-4" />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-4">
          <QueueList />
        </div>
      </aside>
    </>
  );
}
