import {
  ApiError,
  type Locale,
  LoginResponse,
  OAuthLoginRequest,
  OAuthProvider,
  OAuthUrlResponse,
} from "@linooks/contracts";

export class OAuthClientError extends Error {
  constructor(public readonly kind: "cancelled" | "unavailable" | "failed" | "offline" = "failed") {
    super(kind);
  }
}
const allowedNext = new Set(["/kid", "/pricing", "/dashboard", "/deputy-dashboard"]);
async function read(response: Response) {
  if (!response.ok) {
    ApiError.safeParse(await response.json().catch(() => null));
    throw new OAuthClientError(response.status === 503 ? "unavailable" : "failed");
  }
  return response.json();
}
export async function beginOAuth(
  provider: OAuthProvider,
  locale: Locale,
  next = "/kid",
  fetcher = fetch,
) {
  if (!allowedNext.has(next)) throw new OAuthClientError();
  let response: Response;
  try {
    response = await fetcher(
      `/api/oauth/start?${new URLSearchParams({ provider, lang: locale, next })}`,
      {
        cache: "no-store",
        credentials: "same-origin",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      },
    );
  } catch {
    throw new OAuthClientError("offline");
  }
  const payload = OAuthUrlResponse.parse(await read(response));
  const url = new URL(payload.url);
  if (
    url.protocol !== "https:" ||
    url.hostname !== (provider === "google" ? "accounts.google.com" : "appleid.apple.com")
  )
    throw new OAuthClientError();
  return url.href;
}
export async function finishOAuth(href: string, fetcher = fetch) {
  const url = new URL(href);
  const fragment = new URLSearchParams(url.hash.slice(1));
  if (fragment.has("error") || url.searchParams.has("error"))
    throw new OAuthClientError(
      fragment.get("error") === "access_denied" || url.searchParams.get("error") === "cancelled"
        ? "cancelled"
        : "failed",
    );
  const provider = OAuthProvider.safeParse(url.searchParams.get("provider"));
  if (!provider.success) throw new OAuthClientError();
  let response: Response;
  try {
    if (provider.data === "apple")
      response = await fetcher("/api/oauth/consume", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        redirect: "error",
      });
    else {
      const state = fragment.get("state");
      const token = fragment.get("id_token");
      if (
        fragment.getAll("id_token").length !== 1 ||
        fragment.getAll("state").length !== 1 ||
        !state ||
        !/^[a-f0-9]{64}$/.test(state) ||
        !token ||
        token.length > 12000
      )
        throw new OAuthClientError();
      const body = OAuthLoginRequest.parse({ provider: provider.data, idToken: token });
      response = await fetcher("/api/oauth/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-OAuth-State": state },
        body: JSON.stringify(body),
        credentials: "same-origin",
        cache: "no-store",
        redirect: "error",
      });
    }
  } catch (error) {
    if (error instanceof OAuthClientError) throw error;
    throw new OAuthClientError("offline");
  }
  const session = LoginResponse.parse(await read(response));
  const target = response.headers.get("x-oauth-return") ?? "/kid";
  if (!allowedNext.has(target.split("?")[0]) || target.startsWith("//"))
    throw new OAuthClientError();
  return { session, target };
}
