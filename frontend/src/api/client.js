// Thin fetch wrapper for the Laravel API (Sanctum SPA cookie auth).
// In development Vite proxies /api and /sanctum to Laravel, so requests
// are same-origin and cookies just work.

export class ApiError extends Error {
  constructor(message, { status, code, errors } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
  /** First validation message for a field, if any. */
  field(name) {
    return this.errors?.[name]?.[0];
  }
}

function readCookie(name) {
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : null;
}

let csrfReady = null;
function ensureCsrf(force = false) {
  if (force || !readCookie("XSRF-TOKEN")) csrfReady = null;
  csrfReady ??= fetch("/sanctum/csrf-cookie", { credentials: "same-origin" });
  return csrfReady;
}

const listeners = new Set();
/** Called with no args whenever the API answers 401 (session gone). */
export function onUnauthenticated(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

async function request(method, path, { body, query, retry = true } = {}) {
  const unsafe = method !== "GET";
  if (unsafe) await ensureCsrf();

  const qs = query ? "?" + new URLSearchParams(Object.entries(query).filter(([, v]) => v != null && v !== "")) : "";
  const headers = { Accept: "application/json", "X-Requested-With": "XMLHttpRequest" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const xsrf = readCookie("XSRF-TOKEN");
  if (unsafe && xsrf) headers["X-XSRF-TOKEN"] = xsrf;

  let res;
  try {
    res = await fetch(`/api/${path}${qs}`, {
      method,
      headers,
      credentials: "same-origin",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.", { status: 0, code: "NETWORK" });
  }

  // Expired CSRF token: refresh once and retry
  if (res.status === 419 && retry) {
    await ensureCsrf(true);
    return request(method, path, { body, query, retry: false });
  }

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401) listeners.forEach((fn) => fn());
    const message =
      res.status === 422 ? Object.values(data?.errors ?? {})[0]?.[0] ?? data?.message : data?.message;
    throw new ApiError(message || "Terjadi kesalahan. Coba lagi.", { status: res.status, code: data?.code, errors: data?.errors });
  }
  return data;
}

export const api = {
  get: (path, query) => request("GET", path, { query }),
  post: (path, body = {}) => request("POST", path, { body }),
  put: (path, body = {}) => request("PUT", path, { body }),
  del: (path, body) => request("DELETE", path, { body }),
};
