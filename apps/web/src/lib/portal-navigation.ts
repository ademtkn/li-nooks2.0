/** Keep familiar legacy classroom links useful without permitting arbitrary redirects. */
const legacy = new Map<string, string>([
  ["roster", "/dashboard/students"],
  ["assignments", "/dashboard/assignments"],
  ["quizzes", "/dashboard/quizzes"],
  ["explore", "/dashboard/library"],
  ["report/daily-reading", "/dashboard/reading"],
  ["report/quizzes", "/dashboard/quizzes"],
]);
export function legacyPortalPath(segments: readonly string[]): string | undefined {
  return legacy.get(segments.join("/"));
}
