// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ConvexError } from "convex/values";
import "./setup";
import { mutation, queries } from "./convexMock";
import IncomingPage from "@/app/incoming/page";

vi.mock("convex/react", async () => (await import("./convexMock")).convexReactMock);
vi.mock("@/components/ConvexClientProvider", () => ({ useIsUserStored: () => true }));

const base = { toolName: "Drill", otherFirstName: "Bo", startDate: "2030-07-01", endDate: "2030-07-02", overdue: false };

describe("Incoming page", () => {
  it("shows a loading list, then the empty message", () => {
    const { rerender } = render(<IncomingPage />);
    expect(screen.getByLabelText("Loading requests")).toBeTruthy();
    queries["loans:incoming"] = [];
    rerender(<IncomingPage />);
    expect(screen.getByText("No requests yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: "List a tool" }).getAttribute("href")).toBe("/my-listings");
  });

  it("approves and declines a requested loan", async () => {
    queries["loans:incoming"] = [{ _id: "l1", status: "requested", ...base }];
    render(<IncomingPage />);
    const row = within(screen.getByRole("list", { name: "Waiting for you" }));
    expect(row.getByText(/Bo wants to borrow it/)).toBeTruthy();
    expect([...document.querySelectorAll("time")].map((t) => t.getAttribute("datetime"))).toEqual(["2030-07-01", "2030-07-02"]);
    expect(row.getByText(/2 days/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    await waitFor(() => expect(mutation("loans:approve")).toHaveBeenCalledWith({ loanId: "l1" }));
    fireEvent.click(screen.getByRole("button", { name: "Decline" }));
    await waitFor(() => expect(mutation("loans:decline")).toHaveBeenCalledWith({ loanId: "l1" }));
    expect(screen.queryByRole("button", { name: "Mark returned" })).toBeNull();
  });

  it("marks an approved loan returned and flags it overdue", async () => {
    queries["loans:incoming"] = [{ _id: "l2", status: "approved", ...base, overdue: true }];
    render(<IncomingPage />);
    expect(screen.getByText("Overdue")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Mark returned" }));
    await waitFor(() => expect(mutation("loans:markReturned")).toHaveBeenCalledWith({ loanId: "l2" }));
  });

  it("shows a rule error inline", async () => {
    queries["loans:incoming"] = [{ _id: "l3", status: "requested", ...base }];
    mutation("loans:approve").mockRejectedValueOnce(new ConvexError("These dates overlap an approved loan"));
    render(<IncomingPage />);
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect((await screen.findByRole("status")).textContent).toBe("These dates overlap an approved loan");
  });

  it("groups loans into waiting, out on loan and earlier, with counts", () => {
    queries["loans:incoming"] = [
      { _id: "a", status: "requested", ...base },
      { _id: "b", status: "approved", ...base, toolName: "Saw" },
      { _id: "c", status: "returned", ...base, toolName: "Rake" },
      { _id: "d", status: "declined", ...base, toolName: "Hose" },
    ];
    render(<IncomingPage />);
    const names = (title: string) => within(screen.getByRole("list", { name: title })).getAllByRole("heading").map((h) => h.textContent);
    expect(names("Waiting for you")).toEqual(["Drill"]);
    expect(names("Out on loan")).toEqual(["Saw"]);
    expect(names("Earlier")).toEqual(["Rake", "Hose"]);
    expect(within(screen.getByRole("heading", { name: "Earlier" }).parentElement!).getByText("2")).toBeTruthy();
  });

  it("leaves out empty groups", () => {
    queries["loans:incoming"] = [{ _id: "a", status: "requested", ...base }];
    render(<IncomingPage />);
    expect(screen.queryByRole("heading", { name: "Out on loan" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Earlier" })).toBeNull();
  });

  it("shows the latest activity and keeps earlier events behind a disclosure", () => {
    queries["loans:incoming"] = [{ _id: "l5", status: "approved", ...base }];
    queries["automationEvents:byLoan"] = [
      { kind: "overdue_reminder", status: "sent", at: Date.now() - 1000 },
      { kind: "request_notification", status: "sent", at: Date.now() - 86_400_000 },
    ];
    render(<IncomingPage />);
    expect(screen.getByText("Reminder sent")).toBeTruthy();
    expect(document.querySelector("summary")!.textContent).toMatch(/Reminder sent · .+ · 1 earlier$/);
    expect(screen.getByText("Notification sent").closest("details")).toBeTruthy();
  });

  it("shows each loan's activity", () => {
    queries["loans:incoming"] = [{ _id: "l4", status: "declined", ...base }];
    queries["automationEvents:byLoan"] = [{ kind: "request_notification", status: "failed", at: Date.now() }];
    render(<IncomingPage />);
    expect(screen.getByText(/Notification failed/)).toBeTruthy();
  });
});
