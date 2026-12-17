import { useEffect, useState } from "react";
import { Users, Activity, Search, PlayCircle, ShieldCheck, Info } from "lucide-react";
import { Skeleton, ErrorState, Badge, Button, Modal, inputClass } from "../components/ui";
import { api } from "../api/client";
import { useAuth } from "../store/auth";
import { toast } from "../store/toast";
import { cx, formatNumber, formatCompact, timeAgo } from "../lib/format";

function useLoad(fn, deps = []) {
  const [state, setState] = useState({ status: "loading", data: null });
  const load = () => {
    setState({ status: "loading", data: null });
    fn()
      .then((data) => setState({ status: "ok", data }))
      .catch((e) => setState({ status: "error", data: null, error: e.message }));
  };
  useEffect(load, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return [state, load];
}

export default function Admin() {
  const [days, setDays] = useState(7);
  const [overview, reload] = useLoad(() => api.get("admin/overview", { days }).then((r) => r.data), [days]);
  const [usersState, reloadUsers] = useLoad(() => api.get("admin/users", { per_page: 100 }).then((r) => r.data));
  const [logsState, reloadLogs] = useLoad(() => api.get("admin/logs").then((r) => r.data));

  return (
    <div className="space-y-6 pb-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-h1 font-bold tracking-tight">Dashboard admin</h1>
          <p className="mt-1 flex items-center gap-1.5 text-small text-fg-3">
            <ShieldCheck className="size-3.5" /> Hanya data agregat. Isi library pribadi pengguna tidak ditampilkan.
          </p>
        </div>
        <div role="group" aria-label="Periode" className="flex rounded-full border border-line p-0.5">
          {[7, 30].map((d) => (
            <button
              key={d}
              aria-pressed={days === d}
              onClick={() => setDays(d)}
              className={cx("h-8 rounded-full px-3 text-small font-semibold transition-colors", days === d ? "bg-fg text-bg" : "text-fg-2 hover:text-fg")}
            >
              {d} hari
            </button>
          ))}
        </div>
      </header>

      {overview.status === "error" && <ErrorState message={overview.error ?? "Ringkasan gagal dimuat."} onRetry={reload} />}
      {overview.status === "loading" && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      )}
      {overview.status === "ok" && <Overview data={overview.data} />}

      <UsersSection
        state={usersState}
        logs={logsState}
        onChanged={() => {
          reloadUsers();
          reloadLogs();
          reload();
        }}
      />
    </div>
  );
}

function Kpi({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-xl border border-line bg-surface/50 p-5">
      <div className="flex items-center gap-2 text-small text-fg-2">
        <Icon className="size-4" /> {label}
      </div>
      <div className="mt-2 text-h1 font-bold tabular-nums">{value}</div>
      {sub && <div className="text-small text-fg-3">{sub}</div>}
    </div>
  );
}

const dayLabel = (date, many) =>
  new Date(date + "T00:00:00").toLocaleDateString("id-ID", many ? { day: "numeric", month: "short" } : { weekday: "short" });

function Overview({ data }) {
  const many = data.activityByDay.length > 7;
  const days = data.activityByDay.map((d) => ({ ...d, day: dayLabel(d.date, many) }));
  const max = Math.max(1, ...days.flatMap((d) => [d.plays, d.searches]));
  const quotaPct = Math.min(100, data.quota.percent);
  const period = `${data.periodDays} hari terakhir`;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Users} label="Total pengguna" value={formatNumber(data.totalUsers)} sub="terdaftar" />
        <Kpi icon={Activity} label="Pengguna aktif" value={formatNumber(data.activeUsers)} sub={period} />
        <Kpi icon={Search} label="Pencarian" value={formatCompact(data.searches)} sub={period} />
        <Kpi icon={PlayCircle} label="Event pemutaran" value={formatCompact(data.playbackEvents)} sub={period} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="rounded-xl border border-line bg-surface/50 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-h3 font-semibold">Aktivitas harian</h2>
            <div className="flex gap-4 text-small text-fg-2">
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-brand" /> Pemutaran</span>
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-fg-3" /> Pencarian</span>
            </div>
          </div>
          <div className={cx("flex h-48 items-end", many ? "gap-0.5" : "gap-2 sm:gap-4")} role="img" aria-label={days.map((d) => `${d.day}: ${d.plays} pemutaran, ${d.searches} pencarian`).join("; ")}>
            {days.map((d, i) => (
              <div key={d.date} className="group flex flex-1 flex-col items-center gap-2">
                <div className="flex h-40 w-full items-end justify-center gap-1" title={`${d.plays} pemutaran · ${d.searches} pencarian`}>
                  <div className="w-1/2 max-w-5 rounded-t-sm bg-brand transition-opacity group-hover:opacity-80" style={{ height: `${(d.plays / max) * 100}%` }} />
                  <div className="w-1/2 max-w-5 rounded-t-sm bg-fg-3 transition-opacity group-hover:opacity-80" style={{ height: `${(d.searches / max) * 100}%` }} />
                </div>
                <span className={cx("text-caption text-fg-3", many && i % 5 !== 4 && "invisible")}>{d.day}</span>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-xl border border-line bg-surface/50 p-5">
            <h2 className="text-h3 font-semibold">Kuota YouTube Data API</h2>
            <p className="mt-0.5 text-small text-fg-3">Hari ini · reset tengah malam waktu Pasifik</p>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-h2 font-bold tabular-nums">{formatNumber(data.quota.used)}</span>
              <span className="text-small text-fg-2">dari {formatNumber(data.quota.limit)} unit</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-white/5" role="meter" aria-valuemin={0} aria-valuemax={data.quota.limit} aria-valuenow={data.quota.used} aria-label="Pemakaian kuota">
              <div className={cx("h-full rounded-full", quotaPct > 80 ? "bg-error" : quotaPct > 60 ? "bg-warning" : "bg-success")} style={{ width: `${quotaPct}%` }} />
            </div>
            <p className="mt-3 text-small text-fg-2">Tingkat error API: <span className="font-semibold text-fg">{data.apiErrorRate}%</span>
              {data.quota.driver !== "youtube" && <span className="block text-fg-3">Mode demo: katalog lokal, kuota tidak terpakai.</span>}
            </p>
          </section>

          <section className="rounded-xl border border-line bg-surface/50 p-5">
            <h2 className="mb-3 text-h3 font-semibold">Status layanan</h2>
            <ul className="space-y-2.5">
              {data.services.map((s) => (
                <li key={s.name} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5 font-semibold">
                    <span className={cx("size-2 rounded-full", s.status === "ok" ? "bg-success" : s.status === "warn" ? "bg-warning" : "bg-error")} aria-hidden />
                    {s.name}
                  </span>
                  <span className="text-small text-fg-2">
                    <span className="sr-only">{s.status === "ok" ? "Normal" : "Peringatan"}: </span>
                    {s.detail}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <section className="rounded-xl border border-line bg-surface/50 p-5">
        <h2 className="mb-3 text-h3 font-semibold">Error terbaru</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead className="text-caption uppercase tracking-wider text-fg-3">
              <tr className="border-b border-line">
                <th className="py-2 pr-4 font-semibold">Kode</th>
                <th className="py-2 pr-4 font-semibold">Pesan</th>
                <th className="py-2 pr-4 text-right font-semibold">Jumlah</th>
                <th className="py-2 text-right font-semibold">Terakhir</th>
              </tr>
            </thead>
            <tbody>
              {!data.recentErrors.length && (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-fg-3">Tidak ada error dalam 7 hari terakhir.</td>
                </tr>
              )}
              {data.recentErrors.map((e) => (
                <tr key={`${e.code}-${e.endpoint}`} className="border-b border-line/60 last:border-0">
                  <td className="py-2.5 pr-4">
                    <code className="rounded-sm bg-bg-2 px-1.5 py-0.5 text-small text-warning">{e.code}</code>
                  </td>
                  <td className="py-2.5 pr-4 text-fg-2">{e.message || <code className="text-small">{e.endpoint}</code>}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{e.count}</td>
                  <td className="py-2.5 text-right text-small text-fg-3">{timeAgo(e.lastAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

const actionText = (l) => {
  const parts = Object.entries(l.changes ?? {}).map(([k, v]) => `${k === "role" ? "peran" : "status"} ${v.from} → ${v.to}`);
  return `${l.admin ?? "Admin"} mengubah ${parts.join(", ") || l.action} (pengguna #${l.targetId})`;
};

function UsersSection({ state, logs, onChanged }) {
  const me = useAuth((s) => s.user);
  const users = state.status === "ok" ? state.data : null;
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState(null);
  const [saving, setSaving] = useState(false);

  async function apply(change) {
    setSaving(true);
    try {
      await api.put(`admin/users/${change.user.id}`, change.patch);
      // PRD §5.16: administrative actions are audited server-side (admin_logs)
      toast("Perubahan disimpan dan dicatat di log admin");
      setPending(null);
      onChanged();
    } catch (e) {
      toast(e.message, { tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  const list = (users ?? []).filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <section className="rounded-xl border border-line bg-surface/50 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-h3 font-semibold">Pengguna & peran</h2>
        <input type="search" placeholder="Cari nama atau email" aria-label="Cari pengguna" value={query} onChange={(e) => setQuery(e.target.value)} className={cx(inputClass, "h-9 w-64 max-w-full")} />
      </div>
      {state.status === "error" ? (
        <ErrorState message={state.error} />
      ) : !users ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10" />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="text-caption uppercase tracking-wider text-fg-3">
              <tr className="border-b border-line">
                <th className="py-2 pr-4 font-semibold">Pengguna</th>
                <th className="py-2 pr-4 font-semibold">Bergabung</th>
                <th className="py-2 pr-4 font-semibold">Peran</th>
                <th className="py-2 pr-4 font-semibold">Status</th>
                <th className="py-2 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {list.map((u) => {
                const self = u.email === me?.email || u.id === me?.id;
                return (
                  <tr key={u.id} className="border-b border-line/60 last:border-0">
                    <td className="py-2.5 pr-4">
                      <div className="font-semibold">{u.name} {self && <span className="text-small font-normal text-fg-3">(kamu)</span>}</div>
                      <div className="text-small text-fg-3">{u.email}</div>
                    </td>
                    <td className="py-2.5 pr-4 text-small text-fg-2">{new Date(u.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</td>
                    <td className="py-2.5 pr-4">
                      <select
                        aria-label={`Peran ${u.name}`}
                        value={u.role}
                        disabled={self}
                        onChange={(e) => setPending({ user: u, patch: { role: e.target.value }, summary: `Peran ${u.name} diubah: ${u.role} → ${e.target.value}` })}
                        className={cx(inputClass, "h-8 w-28 px-2 text-small disabled:opacity-50")}
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge tone={u.status === "active" ? "success" : "error"}>{u.status === "active" ? "Aktif" : "Ditangguhkan"}</Badge>
                    </td>
                    <td className="py-2.5 text-right">
                      <Button
                        size="sm"
                        variant={u.status === "active" ? "ghost" : "secondary"}
                        disabled={self}
                        onClick={() =>
                          setPending({
                            user: u,
                            patch: { status: u.status === "active" ? "suspended" : "active" },
                            summary: `${u.name} ${u.status === "active" ? "ditangguhkan" : "diaktifkan kembali"}`,
                          })
                        }
                      >
                        {u.status === "active" ? "Tangguhkan" : "Aktifkan"}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!list.length && <p className="py-6 text-center text-fg-3">Tidak ada pengguna yang cocok.</p>}
        </div>
      )}

      {logs.status === "ok" && logs.data.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <h3 className="mb-2 text-caption font-semibold uppercase tracking-wider text-fg-3">Log admin</h3>
          <ul className="space-y-1 text-small">
            {logs.data.slice(0, 10).map((l) => (
              <li key={l.id} className="flex justify-between gap-4 text-fg-2">
                <span>{actionText(l)}</span>
                <span className="shrink-0 text-fg-3">{timeAgo(l.createdAt)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Modal
        open={!!pending}
        onClose={() => setPending(null)}
        size="sm"
        title="Konfirmasi perubahan"
        description={pending?.summary}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPending(null)}>
              Batal
            </Button>
            <Button variant="primary" loading={saving} onClick={() => apply(pending)}>
              Simpan
            </Button>
          </>
        }
      >
        <p className="flex items-start gap-2 pb-2 text-small text-fg-3">
          <Info className="mt-0.5 size-3.5 shrink-0" /> Tindakan ini dicatat di audit log admin.
        </p>
      </Modal>
    </section>
  );
}
