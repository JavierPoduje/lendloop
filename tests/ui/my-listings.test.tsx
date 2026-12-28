// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ConvexError } from "convex/values";
import "./setup";
import { mutation, queries } from "./convexMock";
import MyListingsPage from "@/app/my-listings/page";

vi.mock("convex/react", async () => (await import("./convexMock")).convexReactMock);
vi.mock("@/components/ConvexClientProvider", () => ({ useIsUserStored: () => true }));

const tool = { _id: "t1", name: "Drill", category: "power_tools", condition: "good", description: "Cordless" };

describe("My listings page", () => {
  it("opens the add form straight away when nothing is listed, with no Cancel", () => {
    queries["tools:mine"] = [];
    render(<MyListingsPage />);
    expect(screen.getByRole("heading", { name: "Add a tool" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add a tool" })).toBeNull();
  });

  it("with tools listed, Add a tool opens the form and Cancel closes it", () => {
    queries["tools:mine"] = [tool];
    render(<MyListingsPage />);
    expect(screen.queryByRole("heading", { name: "Add a tool" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add a tool" }));
    expect(screen.getByRole("heading", { name: "Add a tool" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Add a tool" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("heading", { name: "Add a tool" })).toBeNull();
    expect(mutation("tools:create")).not.toHaveBeenCalled();
  });

  it("closes the add form after adding when tools are already listed", async () => {
    queries["tools:mine"] = [tool];
    render(<MyListingsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Add a tool" }));
    const form = within(screen.getByRole("heading", { name: "Add a tool" }).closest("section")!);
    fireEvent.change(form.getByLabelText("Name"), { target: { value: "Rake" } });
    fireEvent.click(form.getByRole("button", { name: "Add tool" }));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Add a tool" })).toBeNull());
  });

  it("adds a tool and clears the form", async () => {
    queries["tools:mine"] = [];
    render(<MyListingsPage />);
    const form = within(screen.getByRole("heading", { name: "Add a tool" }).closest("section")!);
    fireEvent.change(form.getByLabelText("Name"), { target: { value: "Rake" } });
    fireEvent.change(form.getByLabelText("Category"), { target: { value: "garden" } });
    fireEvent.change(form.getByLabelText("Condition"), { target: { value: "fair" } });
    fireEvent.change(form.getByLabelText("Description"), { target: { value: "Leaf rake" } });
    expect(form.getByText("9/500")).toBeTruthy();
    fireEvent.click(form.getByRole("button", { name: "Add tool" }));
    await waitFor(() =>
      expect(mutation("tools:create")).toHaveBeenCalledWith({ name: "Rake", category: "garden", condition: "fair", description: "Leaf rake" }),
    );
    await waitFor(() => expect((form.getByLabelText("Name") as HTMLInputElement).value).toBe(""));
  });

  it("edits a tool, and cancel leaves edit mode without saving", async () => {
    queries["tools:mine"] = [tool];
    render(<MyListingsPage />);
    expect(screen.getByText("Power tools · Good")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(mutation("tools:update")).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    const item = within(screen.getByRole("button", { name: "Save changes" }).closest("li")!);
    expect((item.getByLabelText("Name") as HTMLInputElement).value).toBe("Drill");
    fireEvent.change(item.getByLabelText("Condition"), { target: { value: "worn" } });
    fireEvent.click(item.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(mutation("tools:update")).toHaveBeenCalledWith({ toolId: "t1", name: "Drill", category: "power_tools", condition: "worn", description: "Cordless" }),
    );
    await waitFor(() => expect(screen.getByRole("button", { name: "Edit" })).toBeTruthy());
  });

  it("deletes only after confirmation and shows a rule error", async () => {
    queries["tools:mine"] = [tool];
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    mutation("tools:remove").mockRejectedValueOnce(new ConvexError("This tool has an open loan; decline or cancel it first"));
    render(<MyListingsPage />);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(confirm).toHaveBeenCalledWith("Delete Drill?");
    expect(mutation("tools:remove")).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(mutation("tools:remove")).toHaveBeenCalledWith({ toolId: "t1" }));
    expect((await screen.findByRole("status")).textContent).toBe("This tool has an open loan; decline or cancel it first");
  });
});
