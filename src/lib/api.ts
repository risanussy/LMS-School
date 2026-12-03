export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
 const token = typeof window !== "undefined" ? localStorage.getItem("aksara_token") : null;
 const response = await fetch(API_URL + path, {signal: AbortSignal.timeout(15000), ...init, headers: {"Content-Type":"application/json", ...(token ? {Authorization: `Bearer ${token}`} : {}), ...init.headers}});
 const body = await response.json().catch(() => ({}));
 if (!response.ok) throw new Error(body.error || "Permintaan gagal");
 return body as T;
}
