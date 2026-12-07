/** Sentetik kapaklar: ağ isteği yok, sözleşmedeki `url()` şartını `data:` ile karşılar. */
const palettes = [
  ["#EA792C", "#FFC83D"],
  ["#1F77A6", "#8FD3F4"],
  ["#22A06B", "#B7E4A0"],
  ["#6C4BC4", "#C7B6FF"],
  ["#C93A62", "#FFB3C1"],
] as const;

const escapeXml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function wrap(title: string, width = 11): string[] {
  const lines: string[] = [];
  for (const word of title.split(" ")) {
    const last = lines.at(-1);
    if (last && `${last} ${word}`.length <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.slice(0, 4);
}

export function coverDataUri(title: string, seed: number): string {
  const [dark, light] = palettes[seed % palettes.length] ?? palettes[0];
  const text = wrap(title)
    .map((line, i) => `<tspan x="150" y="${70 + i * 40}">${escapeXml(line)}</tspan>`)
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="${dark}"/><circle cx="${70 + (seed % 3) * 80}" cy="330" r="110" fill="${light}" opacity="0.85"/><circle cx="${230 - (seed % 4) * 50}" cy="270" r="34" fill="#fff" opacity="0.8"/><text font-family="Arial Rounded MT Bold,Arial,sans-serif" font-size="32" font-weight="800" fill="#fff" text-anchor="middle">${text}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
