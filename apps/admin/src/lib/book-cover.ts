/** Original local placeholder for mock records; never requests a fictitious CDN URL. */
export function demoCover(title: string): string {
  const text = title
    .slice(0, 32)
    .replace(
      /[&<>"']/g,
      (character) =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[character] ??
        character,
    );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="320" viewBox="0 0 240 320"><rect width="240" height="320" rx="14" fill="#10182b"/><path d="M24 40h130v8H24zm0 24h86v4H24z" fill="#65d6c2"/><circle cx="190" cy="160" r="85" fill="#65d6c2" opacity=".15"/><circle cx="92" cy="178" r="58" fill="none" stroke="#65d6c2" stroke-width="1"/><path d="M50 120v116m28-132v150m28-146v150m28-138v120" stroke="#65d6c2" stroke-opacity=".25"/><text x="24" y="282" font-family="Arial,sans-serif" font-size="12" fill="#fff">${text}</text><text x="24" y="302" font-family="Arial,sans-serif" font-size="8" letter-spacing="2" fill="#65d6c2">DEMO · LI-NOOKS</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
