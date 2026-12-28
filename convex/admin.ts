import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { requireAdmin } from "./lib/auth";
import { isIsoDate, isOverdue } from "./lib/dates";
import { loansInStatus } from "./lib/loans";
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
          overdue: isOverdue(loan, today),
        };
      }),
    );
  },
});

export const removeTool = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, { toolId }) => {
    await requireAdmin(ctx);
    const tool = await ctx.db.get("tools", toolId);
    if (!tool) throw new ConvexError("Tool not found");
    if ((await loansInStatus(ctx, toolId, "approved")).length > 0) {
      throw new ConvexError("This tool is out on loan; wait for it to be returned");
    }
    for (const loan of await loansInStatus(ctx, toolId, "requested")) {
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
