export const API_URL =
  typeof window !== "undefined"
    ? `${window.location.origin}/api/v1`
    : process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("aksara_token") : null;
  const response = await fetch(API_URL + path, {
    signal: AbortSignal.timeout(15000),
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Permintaan gagal");
  return body as T;
}

export type PaginatedQuery = {
  page?: number;
  limit?: number;
  search?: string;
  params?: Record<string, string | number | boolean | undefined>;
};

export type PaginatedResult<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

const LIST_KEYS = [
  "data",
  "items",
  "rows",
  "results",
  "students",
  "teachers",
  "parents",
  "classes",
  "announcements",
  "exams",
  "schools",
  "invoices",
  "attendances",
  "users",
];

function extractListAndMeta<T>(
  raw: unknown,
  fallbackPage: number,
  fallbackLimit: number,
): PaginatedResult<T> {
  if (Array.isArray(raw)) {
    const total = raw.length;
    const totalPages = Math.max(1, Math.ceil(total / fallbackLimit));
    return {
      items: raw as T[],
      total,
      page: fallbackPage,
      limit: fallbackLimit,
      totalPages,
    };
  }

  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    const meta =
      obj.meta && typeof obj.meta === "object"
        ? (obj.meta as Record<string, unknown>)
        : obj;

    let items: T[] = [];
    for (const key of LIST_KEYS) {
      if (Array.isArray(obj[key])) {
        items = obj[key] as T[];
        break;
      }
    }
    if (items.length === 0) {
      for (const val of Object.values(obj)) {
        if (Array.isArray(val)) {
          items = val as T[];
          break;
        }
      }
    }

    const totalRaw =
      meta.total ?? meta.total_items ?? meta.count ?? obj.total ?? items.length;
    const pageRaw = meta.page ?? meta.current_page ?? obj.page ?? fallbackPage;
    const limitRaw =
      meta.limit ?? meta.per_page ?? obj.limit ?? fallbackLimit;

    const total = Number(totalRaw) || items.length;
    const page = Math.max(1, Number(pageRaw) || fallbackPage);
    const limit = Math.max(1, Number(limitRaw) || fallbackLimit);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return { items, total, page, limit, totalPages };
  }

  return {
    items: [],
    total: 0,
    page: fallbackPage,
    limit: fallbackLimit,
    totalPages: 1,
  };
}

export function buildQueryString(query: PaginatedQuery = {}): string {
  const sp = new URLSearchParams();
  if (query.page !== undefined) sp.set("page", String(query.page));
  if (query.limit !== undefined) sp.set("limit", String(query.limit));
  if (query.search && query.search.trim() !== "") {
    sp.set("search", query.search.trim());
  }
  if (query.params) {
    for (const [k, v] of Object.entries(query.params)) {
      if (v !== undefined && v !== "") sp.set(k, String(v));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export async function fetchPaginated<T>(
  endpoint: string,
  query: PaginatedQuery = {},
  init: RequestInit = {},
): Promise<PaginatedResult<T>> {
  const page = query.page ?? 1;
  const limit = query.limit ?? 10;
  const qs = buildQueryString({ ...query, page, limit });
  const raw = await api<unknown>(`${endpoint}${qs}`, init);
  return extractListAndMeta<T>(raw, page, limit);
}

export async function fetchChoices<T>(endpoint: string): Promise<T[]> {
  const res = await fetchPaginated<T>(endpoint, { page: 1, limit: 100 });
  return res.items;
}
