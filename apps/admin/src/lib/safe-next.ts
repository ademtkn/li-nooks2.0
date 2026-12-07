/** Keeps post-login redirects inside this app. */
export function safeNextPath(path: string | undefined) {
  if (!path || !path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/";
  if (path.startsWith("/login")) return "/";
  return path;
}
