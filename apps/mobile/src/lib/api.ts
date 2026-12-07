import type {
  ApiError,
  BookSummary,
  HomePayload,
  LoginRequest,
  LoginResponse,
} from "@linooks/contracts";

/**
 * API istemcisi — sözleşme tipleriyle tip güvenli.
 * Hafta 1: mock modu; API hazır olduğunda USE_MOCK=false.
 */
const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";
const USE_MOCK = true;

export async function apiFetch<T>(
  path: string,
  init?: RequestInit & { auth?: boolean },
): Promise<T> {
  if (USE_MOCK) {
    throw new Error(`mock mode: ${path}`);
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiError | null;
    throw new Error(body?.error?.message ?? `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export const authApi = {
  login: (req: LoginRequest) =>
    apiFetch<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(req),
    }),
};

export const booksApi = {
  list: () => apiFetch<{ data: BookSummary[] }>("/books"),
  home: () => apiFetch<HomePayload>("/home"),
};
