// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import "./setup";
import { queries } from "./convexMock";
import Home from "@/app/page";

vi.mock("convex/react", async () => (await import("./convexMock")).convexReactMock);
const auth = vi.hoisted(() => ({ signedIn: false }));
vi.mock("@clerk/nextjs", () => ({
  Show: ({ when, fallback, children }: { when: string; fallback?: ReactNode; children: ReactNode }) =>
    (when === "signed-out") !== auth.signedIn ? children : fallback,
  SignInButton: ({ children }: { children: ReactNode }) => children,
}));

describe("Home page", () => {
  it("lists public tools by name and category", () => {
    queries["tools:publicList"] = [{ _id: "t1", name: "Drill", category: "power_tools" }];
    render(<Home />);
    expect(screen.getByText("Drill")).toBeTruthy();
    expect(screen.getByText("Power tools")).toBeTruthy();
  });

  it("offers sign-in when signed out and Browse tools when signed in", () => {
    queries["tools:publicList"] = [];
    auth.signedIn = false;
    const { unmount } = render(<Home />);
    expect(screen.getByRole("button", { name: "Sign in to lend or borrow" })).toBeTruthy();
    expect(screen.getByText("Nothing on the shelf right now")).toBeTruthy();
    unmount();
    auth.signedIn = true;
    render(<Home />);
    expect(screen.getByRole("link", { name: "Browse tools" }).getAttribute("href")).toBe("/tools");
  });
});
