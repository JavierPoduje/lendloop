// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "./setup";
import { mutation, queries } from "./convexMock";
import MyRequestsPage from "@/app/my-requests/page";

vi.mock("convex/react", async () => (await import("./convexMock")).convexReactMock);
vi.mock("@/components/ConvexClientProvider", () => ({ useIsUserStored: () => true }));

const base = { toolName: "Drill", otherFirstName: "Ada", startDate: "2030-07-01", endDate: "2030-07-02", overdue: false };

describe("My requests page", () => {
  it("shows the empty message", () => {
    queries["loans:myRequests"] = [];
    render(<MyRequestsPage />);
    expect(screen.getByText("You haven't asked for anything yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Browse tools" }).getAttribute("href")).toBe("/tools");
  });

  it("cancels a requested loan and offers no cancel on other statuses", async () => {
    queries["loans:myRequests"] = [
      { _id: "l1", status: "requested", ...base },
      { _id: "l2", status: "approved", ...base, toolName: "Saw", overdue: true },
    ];
    render(<MyRequestsPage />);
    expect(screen.getAllByText(/From Ada/)).toHaveLength(2);
    // Straight under the h1, so the rows are h2: no skipped heading level.
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Cancel request" })).toHaveLength(1);
    expect(screen.getByText("Overdue")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel request" }));
    await waitFor(() => expect(mutation("loans:cancel")).toHaveBeenCalledWith({ loanId: "l1" }));
  });

  it("shows a cancel error inline", async () => {
    queries["loans:myRequests"] = [{ _id: "l1", status: "requested", ...base }];
    mutation("loans:cancel").mockRejectedValueOnce(new Error("network"));
    render(<MyRequestsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Cancel request" }));
    expect((await screen.findByRole("status")).textContent).toBe("Something went wrong");
  });
});
