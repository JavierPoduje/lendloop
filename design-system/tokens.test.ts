// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildCss, type Tokens } from "./build-tokens";

const tokens = JSON.parse(readFileSync(new URL("tokens.json", import.meta.url), "utf8")) as Tokens;
const colors = Object.fromEntries(tokens.color.tokens.map((t) => [t.name, t.value as string]));

function luminance(hex: string): number {
  const [r, g, b] = hex.slice(1).match(/../g)!.map((x) => {
    const c = parseInt(x, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(colors[a]), luminance(colors[b])].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("design tokens", () => {
  it("tokens.css is generated from tokens.json (run `npm run tokens` after editing)", () => {
    expect(readFileSync(new URL("tokens.css", import.meta.url), "utf8")).toBe(buildCss(tokens));
  });

  it("every token has a usage note and a unique name", () => {
    const all = [...tokens.color.tokens, ...tokens.spacing.tokens, ...tokens.radius.tokens, ...tokens.shadow.tokens, ...tokens.size.tokens];
    for (const t of all) expect(t.usage, t.name).toBeTruthy();
    expect(new Set(all.map((t) => t.name)).size).toBe(all.length);
  });

  it("spacing matches Tailwind's 4px scale, so space-N is p-N", () => {
    for (const t of tokens.spacing.tokens) expect(t.value).toBe(`${Number(t.name.replace("space-", "")) * 4}px`);
  });

  // The text and ground pairs each token's usage note promises (WCAG 2: 4.5:1 text, 3:1 control borders and focus).
  it.each([
    ["ink", "canvas", 4.5], ["ink", "surface", 4.5], ["ink", "surface-sunken", 4.5],
    ["ink-muted", "canvas", 4.5], ["ink-muted", "surface", 4.5], ["ink-muted", "surface-sunken", 4.5],
    ["on-moss", "moss", 4.5], ["on-moss", "moss-hover", 4.5],
    ["moss-ink", "moss-tint", 4.5], ["moss-ink", "surface", 4.5],
    ["honey-ink", "honey-tint", 4.5], ["brick-ink", "brick-tint", 4.5],
    ["dusk-ink", "dusk-tint", 4.5], ["stone-ink", "stone-tint", 4.5],
    ["brick", "surface", 4.5], ["brick", "canvas", 4.5],
    ["line-control", "surface", 3], ["line-control", "canvas", 3],
    ["moss", "canvas", 3], ["moss", "surface", 3],
  ] as const)("%s on %s meets %s:1", (fg, bg, min) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(min);
  });
});
