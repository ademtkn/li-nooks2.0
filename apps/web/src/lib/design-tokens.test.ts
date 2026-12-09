import assert from "node:assert/strict";
import { test } from "node:test";
import { semanticThemes } from "@linooks/ui";

function luminance(hex: string): number {
  const rgb = hex
    .slice(1)
    .match(/.{2}/g)
    ?.map((value) => Number.parseInt(value, 16) / 255);
  assert.ok(rgb?.length === 3);
  const linear = rgb.map((value) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}
function contrast(a: string, b: string): number {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
for (const [name, theme] of Object.entries(semanticThemes)) {
  test(`${name} semantic text and action colors meet WCAG AA`, () => {
    const pairs = [
      ["text", "bg"],
      ["text", "surface"],
      ["muted", "surface"],
      ["onAccent", "accent"],
      ["onHighlight", "highlight"],
      ["onDanger", "danger"],
    ] as const;
    for (const [foreground, background] of pairs)
      assert.ok(
        contrast(theme[foreground], theme[background]) >= 4.5,
        `${name}: ${foreground}/${background}`,
      );
    assert.ok(contrast(theme.focus, theme.surface) >= 3, `${name}: focus/surface`);
    assert.ok(contrast(theme.controlBorder, theme.surface) >= 3, `${name}: input boundary/surface`);
  });
}
