import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Field, inputClass, Toggle, Modal, Kbd } from "../components/ui";
import { Avatar } from "../components/layout/TopBar";
import { useAuth } from "../store/auth";
import { useLibrary } from "../store/library";
import { toast } from "../store/toast";
import { SHORTCUTS } from "../hooks/useKeyboardShortcuts";
import { cx } from "../lib/format";

function Card({ title, description, children }) {
  return (
    <section className="rounded-xl border border-line bg-surface/50 p-5 md:p-6">
      <h2 className="text-h3 font-semibold">{title}</h2>
      {description && <p className="mt-0.5 text-small text-fg-2">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function Settings() {
  const user = useAuth((s) => s.user);
  const updateProfile = useAuth((s) => s.updateProfile);
  const logout = useAuth((s) => s.logout);
  const settings = useLibrary((s) => s.settings);
  const update = useLibrary((s) => s.updateSettings);
  const { clearHistory, clearSearchHistory } = useLibrary.getState();
  const updatePassword = useAuth((s) => s.updatePassword);
  const deleteAccount = useAuth((s) => s.deleteAccount);
  const historyCount = useLibrary((s) => s.history.length);
  const searchCount = useLibrary((s) => s.searchHistory.length);
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [errors, setErrors] = useState({});
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(null);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState({});
  const [deletePw, setDeletePw] = useState("");
  const [deleteError, setDeleteError] = useState(null);

  async function saveProfile(e) {
    e.preventDefault();
    const errs = {};
    if (!name.trim()) errs.name = "Nama wajib diisi.";
    if (!/^\S+@\S+\.\S+$/.test(email)) errs.email = "Format email tidak valid.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy("profile");
    try {
      await updateProfile({ name: name.trim(), email: email.trim() });
      toast("Profil disimpan", { tone: "success" });
    } catch (err) {
      if (err.errors) setErrors({ name: err.field("name"), email: err.field("email") });
      else toast(err.message, { tone: "error" });
    } finally {
      setBusy(null);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    const errs = {};
    if (!pw.current) errs.current = "Masukkan kata sandi saat ini.";
    if (pw.next.length < 8) errs.next = "Minimal 8 karakter.";
    if (pw.confirm !== pw.next) errs.confirm = "Kata sandi tidak sama.";
    setPwErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy("password");
    try {
      await updatePassword({ currentPassword: pw.current, password: pw.next, passwordConfirmation: pw.confirm });
      setPw({ current: "", next: "", confirm: "" });
      toast("Kata sandi diperbarui", { tone: "success" });
    } catch (err) {
      if (err.errors) setPwErrors({ current: err.field("current_password"), next: err.field("password") });
      else toast(err.message, { tone: "error" });
    } finally {
      setBusy(null);
    }
  }

  async function removeAccount() {
    setBusy("delete");
    setDeleteError(null);
    try {
      await deleteAccount(deletePw);
      toast("Akun dihapus");
      navigate("/login", { replace: true });
    } catch (err) {
      setDeleteError(err.field?.("password") ?? err.message);
    } finally {
      setBusy(null);
    }
  }

  const set = (key) => (v) => {
    update({ [key]: v });
  };

  const confirms = {
    history: { title: "Hapus riwayat dengar?", body: `${historyCount} entri riwayat akan dihapus permanen.`, run: () => clearHistory().then(() => toast("Riwayat dengar dihapus")) },
    search: { title: "Hapus riwayat pencarian?", body: `${searchCount} kata kunci akan dihapus permanen.`, run: () => clearSearchHistory().then(() => toast("Riwayat pencarian dihapus")) },
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-4">
      <h1 className="text-h1 font-bold tracking-tight">Profil & Pengaturan</h1>

      <Card title="Profil">
        <form onSubmit={saveProfile} className="space-y-4" noValidate>
          <div className="flex items-center gap-4">
            <Avatar name={name} className="size-16 text-h3" />
            <div>
              <p className="font-semibold">{user?.name}</p>
              <p className="text-small text-fg-3">{user?.role === "admin" ? "Administrator" : "Pengguna"}</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama tampilan" id="name" error={errors.name}>
              <input id="name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!errors.name} />
            </Field>
            <Field label="Email" id="email" error={errors.email}>
              <input id="email" type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button variant="primary" type="submit" loading={busy === "profile"}>
              Simpan profil
            </Button>
          </div>
        </form>
      </Card>

      <Card title="Pemutaran">
        <div className="divide-y divide-line">
          <Toggle id="autoplay" label="Putar otomatis lagu berikutnya" description="Lanjut ke item antrean berikutnya saat lagu selesai." checked={settings.autoplayNext} onChange={set("autoplayNext")} />
          <div className="flex items-center justify-between gap-6 py-3">
            <div>
              <label htmlFor="seek-step" className="font-semibold">Langkah maju/mundur</label>
              <p className="mt-0.5 text-small text-fg-2">Dipakai tombol panah kiri/kanan.</p>
            </div>
            <select id="seek-step" value={settings.seekStep} onChange={(e) => update({ seekStep: Number(e.target.value) })} className={cx(inputClass, "h-10 w-28")}>
              {[5, 10, 15, 30].map((n) => (
                <option key={n} value={n}>
                  {n} detik
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <Card title="Privasi & data" description="SONORA menyimpan referensi video YouTube (ID dan metadata), bukan file audio. Riwayat dicatat setelah lagu diputar 30 detik.">
        <div className="divide-y divide-line">
          <Toggle id="hist" label="Catat riwayat dengar" description="Dipakai untuk “Baru diputar”, statistik, dan rekomendasi sederhana." checked={settings.historyEnabled} onChange={set("historyEnabled")} />
          <Toggle id="shist" label="Simpan riwayat pencarian" checked={settings.searchHistoryEnabled} onChange={set("searchHistoryEnabled")} />
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <p className="font-semibold">Hapus data aktivitas</p>
              <p className="mt-0.5 text-small text-fg-2">{historyCount} riwayat dengar · {searchCount} pencarian</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="danger" disabled={!historyCount} onClick={() => setConfirm("history")}>
                Hapus riwayat dengar
              </Button>
              <Button size="sm" variant="danger" disabled={!searchCount} onClick={() => setConfirm("search")}>
                Hapus pencarian
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Card title="Pintasan keyboard">
        <Toggle id="sc" label="Aktifkan pintasan keyboard" description="Tidak aktif saat mengetik di kolom teks." checked={settings.shortcutsEnabled} onChange={set("shortcutsEnabled")} />
        <ul className={cx("mt-2 grid gap-x-8 sm:grid-cols-2", !settings.shortcutsEnabled && "opacity-50")}>
          {SHORTCUTS.map((s) => (
            <li key={s.label} className="flex items-center justify-between border-b border-line py-2 text-small">
              <span className="text-fg-2">{s.label}</span>
              <span className="flex gap-1">
                {s.keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Kata sandi">
        <form onSubmit={savePassword} className="space-y-4" noValidate>
          <Field label="Kata sandi saat ini" id="pw-current" error={pwErrors.current}>
            <input id="pw-current" type="password" autoComplete="current-password" className={inputClass} value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} aria-invalid={!!pwErrors.current} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kata sandi baru" id="pw-next" error={pwErrors.next} hint="Minimal 8 karakter.">
              <input id="pw-next" type="password" autoComplete="new-password" className={inputClass} value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} aria-invalid={!!pwErrors.next} />
            </Field>
            <Field label="Ulangi kata sandi baru" id="pw-confirm" error={pwErrors.confirm}>
              <input id="pw-confirm" type="password" autoComplete="new-password" className={inputClass} value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} aria-invalid={!!pwErrors.confirm} />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button type="submit" loading={busy === "password"}>
              Perbarui kata sandi
            </Button>
          </div>
        </form>
      </Card>

      <Card title="Akun">
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={async () => {
              await logout();
              navigate("/login");
            }}
          >
            Keluar
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setDeletePw("");
              setDeleteError(null);
              setConfirm("delete");
            }}
          >
            Hapus akun
          </Button>
        </div>
      </Card>

      <Modal
        open={confirm === "delete"}
        onClose={() => setConfirm(null)}
        size="sm"
        title="Hapus akun?"
        description="Akun beserta playlist, favorit, riwayat, dan pengaturanmu akan dihapus permanen. Tindakan ini tidak bisa dibatalkan."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Batal
            </Button>
            <Button variant="danger" loading={busy === "delete"} disabled={!deletePw} onClick={removeAccount}>
              Hapus permanen
            </Button>
          </>
        }
      >
        <Field label="Konfirmasi dengan kata sandi" id="delete-pw" error={deleteError}>
          <input id="delete-pw" type="password" autoComplete="current-password" className={inputClass} value={deletePw} onChange={(e) => setDeletePw(e.target.value)} />
        </Field>
      </Modal>

      <Modal
        open={!!confirms[confirm]}
        onClose={() => setConfirm(null)}
        size="sm"
        title={confirms[confirm]?.title}
        description={confirms[confirm] && `${confirms[confirm].body} Tindakan ini tidak bisa dibatalkan.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                confirms[confirm]
                  .run()
                  .catch((err) => toast(err.message, { tone: "error" }))
                  .finally(() => setConfirm(null));
              }}
            >
              Ya, lanjutkan
            </Button>
          </>
        }
      />
    </div>
  );
}
