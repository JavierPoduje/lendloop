import { describe, expect, it } from "vitest";
import { clerkAppearance } from "@/lib/clerkAppearance";

describe("Clerk appearance", () => {
  it("passes Clerk real colours from the tokens, aliases resolved", () => {
    const { variables } = clerkAppearance;
    expect(variables.colorPrimary).toBe("#3e5b30");
    expect(variables.colorRing).toBe(variables.colorPrimary); // focus is {moss}
    for (const [key, value] of Object.entries(variables)) {
      if (key.startsWith("color") && key !== "colorShadow") expect(value, key).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});
