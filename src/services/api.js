const API_URL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:5001/api";

export async function api(path, options = {}) {
  const token = localStorage.getItem("iitu_token");
  const headers = new Headers(options.headers || {});
  let body = options.body;

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (body && !(body instanceof FormData)) {
    headers.set("Content-Type", "application/json");

    if (typeof body !== "string") {
      body = JSON.stringify(body);
    }
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    body
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || data.error || "Request failed"
    );
  }

  return data;
}

export default api;