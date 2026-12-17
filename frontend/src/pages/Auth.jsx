import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { TriangleAlert, CircleCheck } from "lucide-react";
import { Button, Field, inputClass, Artwork } from "../components/ui";
import { Logo } from "../components/layout/Sidebar";
import { useAuth } from "../store/auth";

// Decorative gradient tiles for the auth splash (no data needed before login)
const tiles = Array.from({ length: 20 }, (_, i) => ({ id: i, hue: (i * 47 + 12) % 360 }));

function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-h1 font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-fg-2">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-center text-fg-2">{footer}</div>}
        </div>
        <p className="text-caption text-fg-3">Pemutaran melalui pemutar YouTube resmi. SONORA tidak mengunduh atau menyimpan audio.</p>
      </div>
      <div className="relative hidden overflow-hidden border-l border-line bg-bg-2 lg:block" aria-hidden>
        <div className="absolute inset-0 grid -rotate-6 scale-125 grid-cols-4 gap-4 p-8 opacity-70">
          {tiles.map((t) => (
            <Artwork key={t.id} hue={t.hue} title="" className="aspect-square w-full" rounded="rounded-lg" />
          ))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/60 to-bg/20" />
        <div className="absolute bottom-12 left-12 right-12">
          <p className="text-display font-bold leading-tight tracking-tight">
            Your Personal
            <br />
            <span className="text-brand">Music Space.</span>
          </p>
          <p className="mt-3 max-w-md text-fg-2">Temukan musik, susun playlist, dan simpan favoritmu dalam satu ruang yang tenang.</p>
        </div>
      </div>
    </div>
  );
}

function FormError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-md border border-error/30 bg-error/10 px-3 py-2.5 text-small text-error">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" /> {children}
    </div>
  );
}

export function Login() {
  const login = useAuth((s) => s.login);
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [remember, setRemember] = useState(true);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login({ email: email.trim(), password, remember });
      const from = location.state?.from;
      navigate(from ? `${from.pathname}${from.search ?? ""}` : "/", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Masuk"
      subtitle="Selamat datang kembali di SONORA."
      footer={
        <>
          Belum punya akun?{" "}
          <Link to="/register" className="font-semibold text-fg hover:underline">
            Daftar
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormError>{error}</FormError>
        <Field label="Email" id="email">
          <input id="email" type="email" autoComplete="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Kata sandi" id="password">
          <input id="password" type="password" autoComplete="current-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-small text-fg-2">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-4 accent-[var(--color-brand)]" />
            Ingat saya
          </label>
          <Link to="/forgot-password" className="text-small font-semibold text-fg-2 hover:text-fg hover:underline">
            Lupa kata sandi?
          </Link>
        </div>
        <Button variant="primary" size="lg" className="w-full" type="submit" loading={loading}>
          Masuk
        </Button>
      </form>
    </AuthLayout>
  );
}

export function Register() {
  const register = useAuth((s) => s.register);
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const bind = (k) => ({ value: form[k], onChange: (e) => setForm({ ...form, [k]: e.target.value }), "aria-invalid": !!errors[k] });

  async function submit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = "Nama wajib diisi.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = "Format email tidak valid.";
    if (form.password.length < 8) errs.password = "Minimal 8 karakter.";
    if (form.confirm !== form.password) errs.confirm = "Kata sandi tidak sama.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setError(null);
    setLoading(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password, passwordConfirmation: form.confirm });
      navigate("/", { replace: true });
    } catch (err) {
      if (err.errors) {
        setErrors({ name: err.field("name"), email: err.field("email"), password: err.field("password") });
        if (!err.field("name") && !err.field("email") && !err.field("password")) setError(err.message);
      } else setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Buat akun"
      subtitle="Mulai susun ruang musik pribadimu."
      footer={
        <>
          Sudah punya akun?{" "}
          <Link to="/login" className="font-semibold text-fg hover:underline">
            Masuk
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormError>{error}</FormError>
        <Field label="Nama" id="name" error={errors.name}>
          <input id="name" autoComplete="name" className={inputClass} {...bind("name")} />
        </Field>
        <Field label="Email" id="email" error={errors.email}>
          <input id="email" type="email" autoComplete="email" className={inputClass} {...bind("email")} />
        </Field>
        <Field label="Kata sandi" id="password" error={errors.password} hint="Minimal 8 karakter.">
          <input id="password" type="password" autoComplete="new-password" className={inputClass} {...bind("password")} />
        </Field>
        <Field label="Ulangi kata sandi" id="confirm" error={errors.confirm}>
          <input id="confirm" type="password" autoComplete="new-password" className={inputClass} {...bind("confirm")} />
        </Field>
        <Button variant="primary" size="lg" className="w-full" type="submit" loading={loading}>
          Daftar
        </Button>
      </form>
    </AuthLayout>
  );
}

export function ForgotPassword() {
  const forgot = useAuth((s) => s.forgotPassword);
  const [email, setEmail] = useState("");
  const [state, setState] = useState({ status: "idle", error: null });

  async function submit(e) {
    e.preventDefault();
    setState({ status: "loading", error: null });
    try {
      await forgot(email.trim());
      setState({ status: "sent", error: null });
    } catch (err) {
      setState({ status: "idle", error: err.message });
    }
  }

  return (
    <AuthLayout
      title="Lupa kata sandi"
      subtitle="Kami akan mengirim tautan untuk mengatur ulang kata sandi."
      footer={
        <Link to="/login" className="font-semibold text-fg hover:underline">
          Kembali ke halaman masuk
        </Link>
      }
    >
      {state.status === "sent" ? (
        <div role="status" className="flex items-start gap-3 rounded-md border border-success/30 bg-success/10 p-4 text-success">
          <CircleCheck className="mt-0.5 size-5 shrink-0" />
          <p>
            Jika <span className="font-semibold">{email}</span> terdaftar, tautan reset sudah dikirim. Periksa kotak masukmu.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormError>{state.error}</FormError>
          <Field label="Email" id="email">
            <input id="email" type="email" autoComplete="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button variant="primary" size="lg" className="w-full" type="submit" loading={state.status === "loading"}>
            Kirim tautan reset
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}

/** Target of the reset link Laravel emails: /reset-password?token=…&email=… */
export function ResetPassword() {
  const reset = useAuth((s) => s.resetPassword);
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token") ?? "";
  const email = params.get("email") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, setState] = useState({ status: "idle", error: null });

  async function submit(e) {
    e.preventDefault();
    if (password.length < 8) return setState({ status: "idle", error: "Kata sandi minimal 8 karakter." });
    if (password !== confirm) return setState({ status: "idle", error: "Kata sandi tidak sama." });
    setState({ status: "loading", error: null });
    try {
      await reset({ token, email, password, passwordConfirmation: confirm });
      setState({ status: "done", error: null });
      setTimeout(() => navigate("/login", { replace: true }), 1500);
    } catch (err) {
      setState({ status: "idle", error: err.message });
    }
  }

  return (
    <AuthLayout
      title="Atur ulang kata sandi"
      subtitle={email ? `Untuk ${email}` : undefined}
      footer={
        <Link to="/login" className="font-semibold text-fg hover:underline">
          Kembali ke halaman masuk
        </Link>
      }
    >
      {!token || !email ? (
        <FormError>Tautan reset tidak valid. Minta tautan baru dari halaman lupa kata sandi.</FormError>
      ) : state.status === "done" ? (
        <div role="status" className="flex items-start gap-3 rounded-md border border-success/30 bg-success/10 p-4 text-success">
          <CircleCheck className="mt-0.5 size-5 shrink-0" />
          <p>Kata sandi diperbarui. Mengalihkan ke halaman masuk…</p>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <FormError>{state.error}</FormError>
          <Field label="Kata sandi baru" id="password" hint="Minimal 8 karakter.">
            <input id="password" type="password" autoComplete="new-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Field label="Ulangi kata sandi" id="confirm">
            <input id="confirm" type="password" autoComplete="new-password" className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </Field>
          <Button variant="primary" size="lg" className="w-full" type="submit" loading={state.status === "loading"}>
            Simpan kata sandi
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
