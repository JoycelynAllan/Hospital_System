const BASE = "/api";

export function getToken() {
  return localStorage.getItem("hapms_token");
}

export function setToken(t) {
  if (t) localStorage.setItem("hapms_token", t);
  else localStorage.removeItem("hapms_token");
}

export async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...options.headers };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || res.statusText);
    err.status = res.status;
    throw err;
  }
  return data;
}
