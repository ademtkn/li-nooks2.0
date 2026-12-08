import { Locale } from "@linooks/contracts";

export function requestLocale(
  header: string | string[] | undefined,
  fallback: Locale = "en",
): Locale {
  const first = (Array.isArray(header) ? header[0] : header)
    ?.split(",")[0]
    ?.split(";")[0]
    ?.trim()
    .toLowerCase()
    .split("-")[0];
  const parsed = Locale.safeParse(first);
  return parsed.success ? parsed.data : fallback;
}
