// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ConvexError } from "convex/values";
import "./setup";
import { mutation, queries, queryArgs } from "./convexMock";
import AdminPage from "@/app/admin/page";

vi.mock("convex/react", async () => (await import("./convexMock")).convexReactMock);
vi.mock("@/components/ConvexClientProvider", () => ({ useIsUserStored: () => true }));

const loan = { _id: "l1", toolName: "Drill", borrowerFirstName: "Bo", ownerFirstName: "Ada", startDate: "2030-07-01", endDate: "2030-07-02", status: "approved", overdue: true };
const tool = { _id: "t1", name: "Drill", ownerFirstName: "Ada", category: "power_tools" };
const member = { _id: "u1", name: "Bo Other", trustedLender: false };

function asAdmin() {
  queries["users:me"] = { _id: "u0", name: "Admin", role: "admin" };
  queries["admin:allLoans"] = [loan];
  queries["tools:list"] = [tool];
  queries["admin:listUsers"] = [member, { ...member, _id: "u2", name: "Cy Third", trustedLender: true }];
}

describe("Admin page", () => {
  it("shows loading until the user is known, then Not authorized for a member", () => {
    const { rerender } = render(<AdminPage />);
    expect(screen.getByLabelText("Loading")).toBeTruthy();
    queries["users:me"] = { _id: "u1", name: "Bo", role: "user" };
    rerender(<AdminPage />);
    expect(screen.getByRole("heading", { name: "Not authorized" })).toBeTruthy();
    expect(queryArgs["admin:allLoans"]).toBeUndefined();
  });

  it("lists loans, listings and members for an admin", () => {
    asAdmin();
    render(<AdminPage />);
    expect(screen.getByText(/Bo from Ada/)).toBeTruthy();
    expect(screen.getByText("Overdue")).toBeTruthy();
    expect(screen.getByText("Lent by Ada · Power tools")).toBeTruthy();
    const toggles = screen.getAllByRole("button", { name: "Trusted Lender" });
    expect(toggles.map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "true"]);
  });

  it("waits for all three panels before showing any, so none is pushed down", () => {
    asAdmin();
    delete queries["tools:list"];
    const { rerender } = render(<AdminPage />);
    expect(screen.getByLabelText("Loading admin")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "All loans" })).toBeNull();
    queries["tools:list"] = [tool];
    rerender(<AdminPage />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["All loans", "Listings", "Members"]);
  });

  it("toggles Trusted Lender to the opposite value", async () => {
    asAdmin();
    render(<AdminPage />);
    const [off, on] = screen.getAllByRole("button", { name: "Trusted Lender" });
    fireEvent.click(off);
    await waitFor(() => expect(mutation("admin:setTrustedLender")).toHaveBeenCalledWith({ userId: "u1", value: true }));
    fireEvent.click(on);
    await waitFor(() => expect(mutation("admin:setTrustedLender")).toHaveBeenCalledWith({ userId: "u2", value: false }));
  });

  it("removes a tool only after confirmation and shows a rule error", async () => {
    asAdmin();
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    mutation("admin:removeTool").mockRejectedValueOnce(new ConvexError("This tool is out on loan; wait for it to be returned"));
    render(<AdminPage />);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(confirm).toHaveBeenCalledWith("Remove Drill?");
    expect(mutation("admin:removeTool")).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(mutation("admin:removeTool")).toHaveBeenCalledWith({ toolId: "t1" }));
    expect((await screen.findByRole("status")).textContent).toBe("This tool is out on loan; wait for it to be returned");
  });
});
