import { ConvexError, v } from "convex/values";
import { query } from "./_generated/server";
import { requireUser } from "./lib/auth";

export const byLoan = query({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const me = await requireUser(ctx);
    const loan = await ctx.db.get("loans", loanId);
    if (!loan) throw new ConvexError("Loan not found");
    if (me._id !== loan.borrowerId && me._id !== loan.ownerId && me.role !== "admin") {
      throw new ConvexError("Not authorized");
    }
    const events = await ctx.db
      .query("automationEvents")
      .withIndex("by_loan", (q) => q.eq("loanId", loanId))
      .order("desc")
      .take(5);
    return events.map(({ kind, status, at }) => ({ kind, status, at }));
  },
});
