import { create } from "zustand";

let nextId = 1;

export const useToast = create((set, get) => ({
  toasts: [],
  show(message, { tone = "default", action } = {}) {
    const id = nextId++;
    set({ toasts: [...get().toasts.slice(-2), { id, message, tone, action }] });
    setTimeout(() => get().dismiss(id), 3600);
  },
  dismiss(id) {
    set({ toasts: get().toasts.filter((t) => t.id !== id) });
  },
}));

export const toast = (message, opts) => useToast.getState().show(message, opts);
