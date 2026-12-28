// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ConvexError } from "convex/values";
import "./setup";
import { mutation, queries, queryArgs } from "./convexMock";
import ToolsPage from "@/app/tools/page";
import { todayUtc } from "@/convex/lib/dates";
import { formatDate } from "@/lib/formatDate";

vi.mock("convex/react", async () => (await import("./convexMock")).convexReactMock);
vi.mock("@/components/ConvexClientProvider", () => ({ useIsUserStored: () => true }));

const tool = {
  _id: "t1", name: "Drill", category: "power_tools", condition: "good", description: "Cordless",
  ownerFirstName: "Ada", ownerTrusted: false, isMine: false, onLoanUntil: null,
};

describe("Tools page", () => {
  it("shows a loading grid, then the empty message", () => {
    const { rerender } = render(<ToolsPage />);
    expect(screen.getByLabelText("Loading tools")).toBeTruthy();
    queries["tools:list"] = [];
    rerender(<ToolsPage />);
    expect(screen.getByText("Nothing on the shelf yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Add a tool" }).getAttribute("href")).toBe("/my-listings");
  });

  it("names the category when a filter has no matches", () => {
    queries["tools:list"] = [];
    render(<ToolsPage />);
    fireEvent.change(screen.getByLabelText("Category"), { target: { value: "garden" } });
    expect(screen.getByText("Nothing in Garden yet")).toBeTruthy();
  });

  it("shows details, trust and availability badges, and hides the form on your own tool", () => {
    queries["tools:list"] = [
      { ...tool, ownerTrusted: true },
      { ...tool, _id: "t2", name: "Saw", onLoanUntil: "2999-01-01" },
      { ...tool, _id: "t3", name: "Rake", onLoanUntil: "2000-01-01" },
      { ...tool, _id: "t4", name: "Ladder", isMine: true },
    ];
    render(<ToolsPage />);
    const card = (name: string) => within(screen.getByRole("heading", { name }).closest("li")!);
    expect(card("Drill").getByText("Power tools · Good")).toBeTruthy();
    expect(card("Drill").getByText("Trusted Lender")).toBeTruthy();
    expect(card("Drill").getByText("Available")).toBeTruthy();
    expect(card("Saw").getByText(`On loan until ${formatDate("2999-01-01", todayUtc(), { weekday: false })}`)).toBeTruthy();
    expect(card("Rake").getByText(`On loan until ${formatDate("2000-01-01", todayUtc(), { weekday: false })}`)).toBeTruthy();
    expect(card("Rake").getByText("Overdue")).toBeTruthy();
    expect(card("Saw").queryByText("Overdue")).toBeNull();
    expect(card("Ladder").getByText("Your tool")).toBeTruthy();
    expect(card("Ladder").getByRole("link", { name: "Manage" }).getAttribute("href")).toBe("/my-listings");
    expect(card("Ladder").queryByRole("button", { name: "Request to borrow" })).toBeNull();
    expect(card("Saw").queryByText("Trusted Lender")).toBeNull();
  });

  it("passes the chosen category to the list query", () => {
    queries["tools:list"] = [];
    render(<ToolsPage />);
    fireEvent.change(screen.getByLabelText("Category"), { target: { value: "garden" } });
    expect(queryArgs["tools:list"].at(-1)).toEqual({ category: "garden", today: todayUtc() });
  });

  it("shows the dates only after Request to borrow, and Cancel hides them again", () => {
    queries["tools:list"] = [tool];
    render(<ToolsPage />);
    expect(screen.queryByLabelText("From")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Request to borrow" }));
    expect(screen.getByLabelText("From")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByLabelText("From")).toBeNull();
    expect(mutation("loans:request")).not.toHaveBeenCalled();
  });

  it("sends a request and confirms it", async () => {
    queries["tools:list"] = [tool];
    render(<ToolsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Request to borrow" }));
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2030-07-01" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2030-07-03" } });
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    await waitFor(() =>
      expect(mutation("loans:request")).toHaveBeenCalledWith({ toolId: "t1", startDate: "2030-07-01", endDate: "2030-07-03" }),
    );
    expect((await screen.findByRole("status")).textContent).toBe("Request sent. Ada will hear about it.");
    expect(screen.queryByLabelText("From")).toBeNull();
  });

  it("shows a request error inline", async () => {
    queries["tools:list"] = [tool];
    mutation("loans:request").mockRejectedValueOnce(new ConvexError("You already have a pending request for this tool"));
    render(<ToolsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Request to borrow" }));
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2030-07-01" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2030-07-03" } });
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));
    expect((await screen.findByRole("status")).textContent).toBe("You already have a pending request for this tool");
    expect(screen.getByLabelText("From")).toBeTruthy();
  });
});
