import { create } from "zustand";
import { api, onUnauthenticated } from "../api/client";
import { useLibrary } from "./library";
import { usePlayer } from "./player";

/** Session-backed auth (Sanctum). The server session is the source of truth. */
export const useAuth = create((set, get) => ({
  user: null,
  status: "loading", // loading | ready

  async init() {
    try {
      const { data } = await api.get("user");
      set({ user: data, status: "ready" });
      useLibrary.getState().load();
    } catch {
      set({ user: null, status: "ready" });
    }
  },

  async login({ email, password, remember }) {
    const { data } = await api.post("login", { email, password, remember: !!remember });
    set({ user: data });
    await useLibrary.getState().load();
    return data;
  },

  async register({ name, email, password, passwordConfirmation }) {
    const { data } = await api.post("register", { name, email, password, password_confirmation: passwordConfirmation });
    set({ user: data });
    await useLibrary.getState().load();
    return data;
  },

  async logout() {
    try {
      await api.post("logout");
    } finally {
      get().clearSession();
    }
  },

  /** Local cleanup after logout or when the server says the session is gone. */
  clearSession() {
    set({ user: null });
    useLibrary.getState().reset();
    usePlayer.getState().reset();
  },

  async updateProfile(patch) {
    const { data } = await api.put("user/profile", patch);
    set({ user: data });
    return data;
  },

  async updatePassword({ currentPassword, password, passwordConfirmation }) {
    return api.put("user/password", { current_password: currentPassword, password, password_confirmation: passwordConfirmation });
  },

  async deleteAccount(password) {
    await api.del("user", { password });
    get().clearSession();
  },

  forgotPassword: (email) => api.post("password/forgot", { email }),
  resetPassword: ({ token, email, password, passwordConfirmation }) =>
    api.post("password/reset", { token, email, password, password_confirmation: passwordConfirmation }),
}));

onUnauthenticated(() => {
  if (useAuth.getState().user) useAuth.getState().clearSession();
});
