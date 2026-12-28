import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { requireAdmin } from "./lib/auth";
import { isIsoDate } from "./lib/dates";
import { firstName } from "./lib/names";

export const allLoans = query({
  args: { today: v.string() },
  handler: async (ctx, { today }) => {
    await requireAdmin(ctx);
    if (!isIsoDate(today)) throw new ConvexError("Invalid date");
    const loans = await ctx.db.query("loans").take(500);
    return Promise.all(
      loans.map(async (loan) => {
        const tool = await ctx.db.get("tools", loan.toolId);
        const borrower = await ctx.db.get("users", loan.borrowerId);
        const owner = await ctx.db.get("users", loan.ownerId);
        return {
          _id: loan._id,
          toolName: tool?.name ?? "(removed)",
          borrowerFirstName: borrower ? firstName(borrower.name) : "",
          ownerFirstName: owner ? firstName(owner.name) : "",
          startDate: loan.startDate,
          endDate: loan.endDate,
          status: loan.status,
          overdue: loan.status === "approved" && loan.endDate < today,
        };
      }),
    );
  },
});

// shortcut: reads at most 200 loans per tool, enough for a personal lending app, upgrade to paginate if a tool passes that.
export const removeTool = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, { toolId }) => {
    await requireAdmin(ctx);
    const tool = await ctx.db.get("tools", toolId);
    if (!tool) throw new ConvexError("Tool not found");
    const loans = await ctx.db.query("loans").withIndex("by_tool", (q) => q.eq("toolId", toolId)).take(200);
    if (loans.some((l) => l.status === "approved")) {
      throw new ConvexError("This tool is out on loan; wait for it to be returned");
    }
    for (const loan of loans) {
      if (loan.status !== "requested") continue;
      await ctx.db.patch("loans", loan._id, { status: "cancelled" });
      await ctx.scheduler.runAfter(0, internal.notify.sendLoanEvent, { loanId: loan._id, event: "cancelled", attempt: 0 });
    }
    await ctx.db.delete("tools", toolId);
  },
});

export const setTrustedLender = mutation({
  args: { userId: v.id("users"), value: v.boolean() },
  handler: async (ctx, { userId, value }) => {
    await requireAdmin(ctx);
    const user = await ctx.db.get("users", userId);
    if (!user) throw new ConvexError("User not found");
    await ctx.db.patch("users", userId, { trustedLender: value });
  },
});

export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").take(500);
    return users.map((u) => ({ _id: u._id, name: u.name, trustedLender: u.trustedLender }));
  },
});
