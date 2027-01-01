export const base = process.env.NEXT_PUBLIC_API_URL ?? (process.env.NODE_ENV === "development" ? "http://localhost:8000/api" : "/api");

async function request(path: string, init: RequestInit) {
  const res = await fetch(base + path, {
    ...init, headers: { ...init.headers, Authorization: `Bearer ${localStorage.getItem("token") ?? ""}` },
  }).catch(() => { throw new Error("Сервер не запущен"); });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Проверьте поля: email и пароль от 8 символов");
  return data;
}
export const api = (path: string, body?: object, method = body ? "POST" : "GET") =>
  request(path, { method, body: body && JSON.stringify(body), headers: { "Content-Type": "application/json" } });
export const send = (path: string, body: FormData) => request(path, { method: "POST", body });
