// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
    expect(screen.getByText("No requests for your tools yet.")).toBeTruthy();
  });

  it("approves and declines a requested loan", async () => {
    queries["loans:incoming"] = [{ _id: "l1", status: "requested", ...base }];
    render(<IncomingPage />);
    expect(screen.getByText("requested by Bo · 2030-07-01 to 2030-07-02")).toBeTruthy();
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

  it("shows each loan's activity", () => {
    queries["loans:incoming"] = [{ _id: "l4", status: "declined", ...base }];
    queries["automationEvents:byLoan"] = [{ kind: "request_notification", status: "failed", at: Date.now() }];
    render(<IncomingPage />);
    expect(screen.getByText(/Notification failed/)).toBeTruthy();
  });
});
