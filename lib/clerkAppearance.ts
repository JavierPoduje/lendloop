import tokens from "@/design-system/tokens.json";

// Clerk mixes its own shades from these, so it needs real colours rather than CSS variables: read them from the tokens.
const color = (name: string): string => {
  const token = tokens.color.tokens.find((t) => t.name === name);
  if (!token) throw new Error(`Unknown colour token: ${name}`);
  const alias = token.value.match(/^\{(.+)\}$/); // e.g. focus is "{moss}"
  return alias ? color(alias[1]) : token.value;
};
const radius = (name: string) => tokens.radius.tokens.find((t) => t.name === name)!.value;
const shadow = (name: string) => tokens.shadow.tokens.find((t) => t.name === name)!.value;

// Clerk's user menu and account pages, dressed in the design system.
export const clerkAppearance = {
  variables: {
    colorPrimary: color("moss"),
    colorPrimaryForeground: color("on-moss"),
    colorDanger: color("brick"),
    colorBackground: color("surface"),
    colorForeground: color("ink"),
    colorMutedForeground: color("ink-muted"),
    colorMuted: color("surface-sunken"),
    colorNeutral: color("ink"),
    colorBorder: color("line"),
    colorInput: color("surface"),
    colorInputForeground: color("ink"),
    colorRing: color("focus"),
    colorShadow: "rgb(64 44 20)",
    fontFamily: "inherit",
    borderRadius: radius("radius-md"),
  },
  // Clerk scales the card's corners up from borderRadius; pin it to a card's own radius, border and lift.
  elements: {
    userButtonPopoverCard: {
      borderRadius: radius("radius-lg"),
      border: `1px solid ${color("line")}`,
      boxShadow: shadow("shadow-lift"),
    },
    // Clerk fades ink to 62% here, below 4.5:1 on surface; ink-muted is the tested text colour.
    userButtonPopoverActionButton: { color: color("ink-muted") },
  },
};
