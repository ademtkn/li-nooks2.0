export const toolSlugs = [
  "languages",
  "levels",
  "categories",
  "authors",
  "publishers",
  "topics",
] as const;

export type ToolSlug = (typeof toolSlugs)[number];

export const toolTitles: Record<ToolSlug, string> = {
  languages: "Diller",
  levels: "Seviyeler",
  categories: "Kategoriler",
  authors: "Yazarlar",
  publishers: "Yayınevleri",
  topics: "Konular",
};

export function asTool(value: string): ToolSlug | null {
  return toolSlugs.find((slug) => slug === value) ?? null;
}
