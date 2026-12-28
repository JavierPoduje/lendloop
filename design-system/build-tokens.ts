// Turns tokens.json into tokens.css, a Tailwind 4 theme. Run with `npm run tokens`.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

type Token = { name: string; value: string | Record<string, string>; usage?: string };
type Style = { name: string; fontSize: string; lineHeight: string; fontWeight: number; letterSpacing?: string };
export type Tokens = {
  color: { themes: { id: string }[]; tokens: Token[] };
  type: { families: Record<string, string>; groups: { name: string; family: string; styles: Style[] }[] };
  spacing: { tokens: Token[] };
  radius: { tokens: Token[] };
  shadow: { tokens: Token[] };
  size: { tokens: Token[] };
};

const HEADER = "/* LendLoop design tokens. Generated from design-system/tokens.json by `npm run tokens`: edit the JSON, not this file. */";

// The value for the first theme; "{other}" aliases become a reference to that token.
function colorValue(token: Token, theme: string): string {
  const raw = typeof token.value === "string" ? token.value : token.value[theme];
  const alias = /^\{(.+)\}$/.exec(raw);
  return alias ? `var(--color-${alias[1]})` : raw;
}

// Size tokens map onto the Tailwind namespace that gives them a useful class.
const SIZE_NAMESPACE: Record<string, string> = {
  "page-width": "--container-page", // max-w-page
  "control-height": "--spacing-control", // h-control
  avatar: "--spacing-avatar", // size-avatar
};

export function buildCss(t: Tokens): string {
  const theme = t.color.themes[0].id;
  const lines: string[] = [HEADER, "", "@theme static {"];
  const section = (title: string, decls: string[]) => lines.push(`  /* ${title} */`, ...decls.map((d) => `  ${d}`), "");

  section("Colour: bg-canvas, text-ink-muted, border-line, ring-focus …", t.color.tokens.map((c) => `--color-${c.name}: ${colorValue(c, theme)};`));
  section("Type families: font-display, font-text", Object.entries(t.type.families).map(([k, v]) => `--font-${k}: ${v};`));
  section(
    "Type styles: text-title, text-meta … (size, line height, weight, tracking)",
    t.type.groups.flatMap((g) =>
      g.styles.flatMap((s) => [
        `--text-${s.name}: ${s.fontSize};`,
        `--text-${s.name}--line-height: ${s.lineHeight};`,
        `--text-${s.name}--font-weight: ${s.fontWeight};`,
        ...(s.letterSpacing ? [`--text-${s.name}--letter-spacing: ${s.letterSpacing};`] : []),
      ]),
    ),
  );
  section("Corners: rounded-sm, rounded-md, rounded-lg, rounded-pill", t.radius.tokens.map((r) => `--${r.name}: ${r.value};`));
  section("Depth: shadow-rest, shadow-lift", t.shadow.tokens.map((s) => `--${s.name}: ${s.value};`));
  section(
    "Sizes: max-w-page, h-control, size-avatar",
    t.size.tokens.map((s) => {
      const ns = SIZE_NAMESPACE[s.name];
      if (!ns) throw new Error(`No Tailwind namespace for size token "${s.name}"`);
      return `${ns}: ${s.value};`;
    }),
  );
  lines.pop();
  lines.push("}", "");
  return lines.join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = new URL(".", import.meta.url);
  const tokens = JSON.parse(readFileSync(new URL("tokens.json", dir), "utf8")) as Tokens;
  writeFileSync(new URL("tokens.css", dir), buildCss(tokens));
  console.log("Wrote design-system/tokens.css");
}
