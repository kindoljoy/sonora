import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Disc3 } from "lucide-react";
import { AppShell } from "./components/layout/AppShell";
import { useAuth } from "./store/auth";
import Home from "./pages/Home";
import Explore from "./pages/Explore";
import NowPlaying from "./pages/NowPlaying";
import Library from "./pages/Library";
import PlaylistDetail from "./pages/PlaylistDetail";
import Settings from "./pages/Settings";
import Admin from "./pages/Admin";
import { Login, Register, ForgotPassword, ResetPassword } from "./pages/Auth";
import NotFound from "./pages/NotFound";

function RequireAuth({ children }) {
  const user = useAuth((s) => s.user);
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return children;
}

function RequireAdmin({ children }) {
  const user = useAuth((s) => s.user);
  if (user?.role !== "admin") return <NotFound forbidden />;
  return children;
}

function GuestOnly({ children }) {
  const user = useAuth((s) => s.user);
  return user ? <Navigate to="/" replace /> : children;
}

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-label="Memuat SONORA">
      <Disc3 className="size-10 animate-spin text-brand [animation-duration:2s]" />
    </div>
  );
}

export default function App() {
  const status = useAuth((s) => s.status);
  useEffect(() => {
    useAuth.getState().init();
  }, []);
  if (status === "loading") return <Splash />;

  return (
    <Routes>
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
      <Route path="/forgot-password" element={<GuestOnly><ForgotPassword /></GuestOnly>} />
      <Route element={<RequireAuth><AppShell /></RequireAuth>}>
        <Route index element={<Home />} />
        <Route path="explore" element={<Explore />} />
        <Route path="now-playing" element={<NowPlaying />} />
        <Route path="library" element={<Library />} />
        <Route path="playlist/:id" element={<PlaylistDetail />} />
        <Route path="settings" element={<Settings />} />
        <Route path="admin" element={<RequireAdmin><Admin /></RequireAdmin>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
