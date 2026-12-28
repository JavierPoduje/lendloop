import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { firstName } from "./lib/names";

export const existingLoanId = internalQuery({
  args: { loanId: v.string() },
  handler: async (ctx, { loanId }) => {
    const id = ctx.db.normalizeId("loans", loanId);
    if (!id) return null;
    return (await ctx.db.get("loans", id)) ? id : null;
  },
});

export const overdue = internalQuery({
  args: { today: v.string() },
  handler: async (ctx, { today }) => {
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_status_endDate", (q) => q.eq("status", "approved").lt("endDate", today))
      .take(500);
    const rows = [];
    for (const loan of loans) {
      const tool = await ctx.db.get("tools", loan.toolId);
      const borrower = await ctx.db.get("users", loan.borrowerId);
      if (!tool || !borrower) continue;
      rows.push({
        loanId: loan._id,
        toolName: tool.name,
        borrowerFirstName: firstName(borrower.name),
        borrowerEmail: borrower.email,
        endDate: loan.endDate,
      });
    }
    return rows;
  },
});

// Idempotent per loan and date: a retried POST never adds a second reminder or event.
export const upsert = internalMutation({
  args: { loanId: v.id("loans"), date: v.string(), status: v.union(v.literal("sent"), v.literal("failed")) },
  handler: async (ctx, { loanId, date, status }) => {
    const idempotencyKey = `${loanId}:${date}`;
    const existing = await ctx.db
      .query("reminders")
      .withIndex("by_idempotencyKey", (q) => q.eq("idempotencyKey", idempotencyKey))
      .unique();
    if (existing) {
      await ctx.db.patch("reminders", existing._id, { status });
      return { created: false };
    }
    await ctx.db.insert("reminders", { loanId, date, status, idempotencyKey });
    await ctx.db.insert("automationEvents", { loanId, kind: "overdue_reminder", status, at: Date.now() });
    return { created: true };
  },
});
