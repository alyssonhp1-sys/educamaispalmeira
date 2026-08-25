export async function request(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  const isForm = options.body instanceof FormData;
  if (!isForm && options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(url, {
    credentials: "include",
    ...options,
    headers,
  });
  const body = await res.json().catch(() => ({}));
  if (body && Object.prototype.hasOwnProperty.call(body, "error")) {
    if (!res.ok || body.error) {
      const err = new Error(body.error || "Erro na requisição");
      err.status = res.status;
      throw err;
    }
    return body.data;
  }
  if (!res.ok) {
    throw new Error(body.erro || body.error || "Erro na requisição");
  }
  return body;
}

export function jsonBody(payload) {
  return JSON.stringify(payload);
}
