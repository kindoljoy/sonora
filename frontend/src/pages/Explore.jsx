import { useEffect, useId, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, X, Clock, SearchX, Info } from "lucide-react";
import { SongList } from "../components/songs";
import { ErrorState, EmptyState, Skeleton, IconButton, Button } from "../components/ui";
import { api } from "../api/client";
import { normalizeSongs } from "../api/songs";
import { useLibrary } from "../store/library";
import { usePlayer } from "../store/player";
const genres = ["Pop", "Indie", "Electronic", "Acoustic", "R&B"];
import { cx, timeAgo } from "../lib/format";
import { toast } from "../store/toast";

const genreHue = { Pop: 18, Indie: 160, Electronic: 220, Acoustic: 40, "R&B": 330 };

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const genre = params.get("genre") ?? "all";
  const [input, setInput] = useState(q);
  const [state, setState] = useState({ status: "idle", results: [], error: null, next: null, loadingMore: false });
  const [reloadKey, setReloadKey] = useState(0);
  const refreshSearchHistory = useLibrary((s) => s.refreshSearchHistory);
  const searchHistory = useLibrary((s) => s.searchHistory);
  const removeSearch = useLibrary((s) => s.removeSearch);
  const clearSearchHistory = useLibrary((s) => s.clearSearchHistory);
  const playSongs = usePlayer((s) => s.playSongs);

  useEffect(() => setInput(q), [q]);

  useEffect(() => {
    if (!q.trim() && genre === "all") return setState({ status: "idle", results: [], error: null, next: null });
    let cancelled = false;
    setState((s) => ({ ...s, status: "loading", error: null }));
    api
      .get("search", { q: q.trim(), genre: genre === "all" ? null : genre })
      .then((res) => {
        if (cancelled) return;
        setState({ status: "ok", results: normalizeSongs(res.data), error: null, next: res.meta?.nextPageToken ?? null });
        if (q.trim()) refreshSearchHistory();
      })
      .catch((err) => !cancelled && setState({ status: "error", results: [], error: err.message, next: null }));
    return () => {
      cancelled = true;
    };
  }, [q, genre, reloadKey, refreshSearchHistory]);

  async function loadMore() {
    setState((s) => ({ ...s, loadingMore: true }));
    try {
      const res = await api.get("search", { q: q.trim(), genre: genre === "all" ? null : genre, page_token: state.next });
      setState((s) => ({ ...s, results: [...s.results, ...normalizeSongs(res.data)], next: res.meta?.nextPageToken ?? null, loadingMore: false }));
    } catch (e) {
      setState((s) => ({ ...s, loadingMore: false }));
      toast(e.message, { tone: "error" });
    }
  }

  function submit(value) {
    const v = value.trim();
    const next = new URLSearchParams(params);
    if (v) next.set("q", v);
    else next.delete("q");
    next.delete("focus");
    setParams(next);
  }

  function setGenre(g) {
    const next = new URLSearchParams(params);
    g === "all" ? next.delete("genre") : next.set("genre", g);
    setParams(next);
  }

  const searching = q.trim() || genre !== "all";

  return (
    <div className="space-y-6 pb-4">
      <h1 className="text-h1 font-bold tracking-tight">Jelajahi</h1>

      <SearchBox value={input} onChange={setInput} onSubmit={submit} autoFocus={params.get("focus") === "1"} />

      {/* Filters (SRCH-05) */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0" role="group" aria-label="Filter genre">
        {["all", ...genres].map((g) => (
          <button
            key={g}
            onClick={() => setGenre(g)}
            aria-pressed={genre === g}
            className={cx(
              "h-8 shrink-0 rounded-full border px-3.5 text-small font-semibold transition-colors duration-150",
              genre === g ? "border-fg bg-fg text-bg" : "border-line bg-surface text-fg-2 hover:border-[#444] hover:text-fg"
            )}
          >
            {g === "all" ? "Semua" : g}
          </button>
        ))}
      </div>

      {!searching && (
        <>
          {searchHistory.length > 0 && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-h3 font-semibold">Pencarian terakhir</h2>
                <button onClick={clearSearchHistory} className="text-small font-semibold text-fg-2 hover:text-fg">
                  Hapus semua
                </button>
              </div>
              <ul className="flex flex-wrap gap-2">
                {searchHistory.slice(0, 8).map((s) => (
                  <li key={s.id} className="group flex items-center rounded-full border border-line bg-surface pl-3 pr-1 text-small">
                    <button onClick={() => submit(s.keyword)} className="flex items-center gap-2 py-1.5 font-semibold text-fg-2 hover:text-fg" title={timeAgo(s.searchedAt)}>
                      <Clock className="size-3.5 text-fg-3" />
                      {s.keyword}
                    </button>
                    <IconButton label={`Hapus “${s.keyword}” dari riwayat`} size="sm" className="ml-1 size-6" onClick={() => removeSearch(s.id)}>
                      <X className="size-3" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="mb-3 text-h3 font-semibold">Telusuri genre</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {genres.map((g) => (
                <button
                  key={g}
                  onClick={() => setGenre(g)}
                  className="group relative aspect-[16/10] overflow-hidden rounded-lg p-4 text-left transition-transform duration-250 hover:-translate-y-0.5"
                  style={{ background: `linear-gradient(140deg, hsl(${genreHue[g]} 45% 30%), hsl(${genreHue[g]} 30% 12%))` }}
                >
                  <span className="text-h3 font-bold">{g}</span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      {searching && (
        <section aria-live="polite" aria-busy={state.status === "loading"}>
          {state.status === "loading" && (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 px-3 py-1.5">
                  <Skeleton className="size-10" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-2/5" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          )}
          {state.status === "error" && <ErrorState title="Pencarian gagal" message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />}
          {state.status === "ok" &&
            (state.results.length ? (
              <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-fg-2">
                    {state.results.length} hasil{q && <> untuk “<span className="font-semibold text-fg">{q}</span>”</>}
                    {genre !== "all" && <> · {genre}</>}
                  </p>
                  <p className="flex items-center gap-1.5 text-small text-fg-3">
                    <Info className="size-3.5" /> Hasil berupa video YouTube; tidak semuanya rilisan resmi.
                  </p>
                </div>
                <SongList songs={state.results} onPlay={(i) => playSongs(state.results, i)} />
                {state.next && (
                  <div className="mt-4 flex justify-center">
                    <Button onClick={loadMore} loading={state.loadingMore}>
                      Muat lebih banyak
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <EmptyState icon={SearchX} title="Tidak ada hasil" action={genre !== "all" && <Button size="sm" onClick={() => setGenre("all")}>Hapus filter genre</Button>}>
                Coba kata kunci lain, periksa ejaan, atau cari nama channel.
              </EmptyState>
            ))}
        </section>
      )}
    </div>
  );
}

/** Search input with suggestions (SRCH-03), WAI-ARIA combobox pattern. */
function SearchBox({ value, onChange, onSubmit, autoFocus }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef(null);
  const listId = useId();
  const suggestions = useSuggestions(open ? value : "");

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  function choose(v) {
    onChange(v);
    setOpen(false);
    setActive(-1);
    onSubmit(v);
  }

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        choose(active >= 0 ? suggestions[active] : value);
        inputRef.current?.blur();
      }}
      className="relative max-w-2xl"
    >
      <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-fg-3" aria-hidden />
      <input
        id="search-input"
        ref={inputRef}
        type="search"
        role="combobox"
        aria-expanded={suggestions.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        aria-label="Cari judul lagu, artis, atau kata kunci"
        placeholder="Cari judul lagu, artis, atau kata kunci…"
        autoComplete="off"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, suggestions.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, -1));
          } else if (e.key === "Escape") {
            if (open && suggestions.length) {
              e.stopPropagation();
              setOpen(false);
            } else inputRef.current?.blur();
          }
        }}
        className="h-12 w-full rounded-full border border-line bg-surface pl-12 pr-12 text-body text-fg placeholder:text-fg-3 transition-colors duration-150 hover:border-[#3d3d3d] focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <IconButton
          label="Hapus kata kunci"
          size="sm"
          className="absolute right-2 top-1/2 -translate-y-1/2"
          onClick={() => {
            onChange("");
            onSubmit("");
            inputRef.current?.focus();
          }}
        >
          <X className="size-4" />
        </IconButton>
      )}
      {suggestions.length > 0 && (
        <ul id={listId} role="listbox" aria-label="Saran pencarian" className="animate-fade-up absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-lg border border-line bg-elevated py-1.5 shadow-2xl shadow-black/60">
          {suggestions.map((s, i) => (
            <li
              key={s}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={active === i}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(s);
              }}
              onMouseEnter={() => setActive(i)}
              className={cx("flex cursor-pointer items-center gap-3 px-4 py-2", active === i && "bg-hover")}
            >
              <Search className="size-4 text-fg-3" aria-hidden />
              <span>{highlight(s, value)}</span>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}

function highlight(text, q) {
  const i = text.toLowerCase().indexOf(q.trim().toLowerCase());
  if (i < 0 || !q.trim()) return text;
  const n = q.trim().length;
  return (
    <>
      {text.slice(0, i)}
      <span className="font-semibold text-fg">{text.slice(i, i + n)}</span>
      <span className="text-fg-2">{text.slice(i + n)}</span>
    </>
  );
}

/** Debounced suggestions from GET /api/search/suggestions (SRCH-03). */
function useSuggestions(value) {
  const [list, setList] = useState([]);
  useEffect(() => {
    const q = value.trim();
    if (q.length < 2) {
      setList([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(() => {
      api
        .get("search/suggestions", { q })
        .then((res) => !cancelled && setList(res.data))
        .catch(() => !cancelled && setList([]));
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [value]);
  return list;
}
