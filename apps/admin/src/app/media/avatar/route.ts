import { readFile } from "node:fs/promises";
import path from "node:path";
import { freeAvatarFiles, paidAvatarFiles } from "@linooks/ui";

function allowed(set: string, name: string) {
  if (name.includes("/") || name.includes("\\") || name.includes("..")) return false;
  if (set === "free") return (freeAvatarFiles as readonly string[]).includes(name);
  if (set === "paid") return (paidAvatarFiles as readonly string[]).includes(name);
  return false;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const set = url.searchParams.get("set") ?? "";
  const name = url.searchParams.get("name") ?? "";
  if (!allowed(set, name)) return new Response(null, { status: 404 });

  const roots = [
    path.resolve(process.cwd(), "../../assets/avatars"),
    path.resolve(process.cwd(), "assets/avatars"),
  ];
  for (const root of roots) {
    const file = path.resolve(root, set, name);
    const folder = path.resolve(root, set);
    if (file !== path.join(folder, name)) continue;
    try {
      const bytes = await readFile(file);
      return new Response(new Uint8Array(bytes), {
        headers: {
          "Content-Type": "image/png",
          "Cache-Control": "private, max-age=86400",
        },
      });
    } catch {
      // Try the next root. Next's cwd is the admin app or the repo.
    }
  }
  return new Response(null, { status: 404 });
}
