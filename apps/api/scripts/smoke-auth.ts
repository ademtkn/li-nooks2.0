import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { ApiError, LoginRequest, LoginResponse, SessionResponse } from "@linooks/contracts";

const baseUrl = process.env.API_BASE_URL ?? "http://localhost:3001/api/v1";

function request(path: string, body?: unknown, accessToken?: string) {
  const headers = [
    "Content-Type: application/json",
    ...(accessToken ? [`Authorization: Bearer ${accessToken}`] : []),
  ];
  const args = [
    "--silent",
    "--show-error",
    "--max-time",
    "10",
    "--write-out",
    "\n%{http_code}",
    ...headers.flatMap((header) => ["--header", header]),
    ...(body ? ["--data-binary", "@-"] : []),
    `${baseUrl}${path}`,
  ];
  const result = spawnSync("curl", args, {
    input: body ? JSON.stringify(body) : undefined,
    encoding: "utf8",
  });
  if (result.status !== 0) throw new Error("curl request failed");
  const separator = result.stdout.lastIndexOf("\n");
  const status = Number(result.stdout.slice(separator + 1));
  const text = result.stdout.slice(0, separator);
  return { status, body: text ? JSON.parse(text) : undefined };
}

function smoke(): void {
  const credentials = LoginRequest.parse({
    username: "synthetic-parent",
    password: process.env.SEED_PASSWORD,
  });
  const login = request("/auth/login", credentials);
  assert.equal(login.status, 200);
  const session = LoginResponse.parse(login.body);
  const me = request("/auth/me", undefined, session.accessToken);
  assert.equal(me.status, 200);
  assert.equal(SessionResponse.parse(me.body).user.id, session.user.id);
  const refreshed = request("/auth/refresh", { refreshToken: session.refreshToken });
  assert.equal(refreshed.status, 200);
  const rotated = LoginResponse.parse(refreshed.body);
  const replay = request("/auth/refresh", { refreshToken: session.refreshToken });
  assert.equal(replay.status, 401);
  assert.equal(ApiError.parse(replay.body).error.code, "UNAUTHENTICATED");
  const logout = request("/auth/logout", {}, rotated.accessToken);
  assert.equal(logout.status, 204);
  const revoked = request("/auth/me", undefined, rotated.accessToken);
  assert.equal(revoked.status, 401);
  assert.equal(ApiError.parse(revoked.body).error.code, "UNAUTHENTICATED");
  const refreshRevoked = request("/auth/refresh", { refreshToken: rotated.refreshToken });
  assert.equal(refreshRevoked.status, 401);
  ApiError.parse(refreshRevoked.body);
  process.stdout.write(
    "curl auth smoke passed: login, me, refresh, replay rejection, logout, access/refresh revocation.\n",
  );
}

try {
  smoke();
} catch {
  process.stderr.write(
    "curl auth smoke failed; check the API, SEED_PASSWORD and the synthetic seed account.\n",
  );
  process.exitCode = 1;
}
