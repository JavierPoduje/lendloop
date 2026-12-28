import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { internal } from "./_generated/api";
import { requireUser } from "./lib/auth";
import { heldRange, isIsoDate, isOverdue, overlaps, todayUtc } from "./lib/dates";
import { loansInStatus } from "./lib/loans";
import { firstName } from "./lib/names";
import type { LoanEvent } from "./notify";

const ACTOR: Partial<Record<LoanEvent, Partial<Record<LoanEvent, "owner" | "borrower">>>> = {
  requested: { approved: "owner", declined: "owner", cancelled: "borrower" },
  approved: { returned: "owner" },
};

// The caller is checked first: anyone who is not the loan's owner or borrower gets "Not authorized",
// whether or not the loan exists, and learns nothing of its status. `guard` runs last.
async function transition(
  ctx: MutationCtx,
  loanId: Id<"loans">,
  to: LoanEvent,
  guard?: (loan: Doc<"loans">) => Promise<void>,
) {
  const me = await requireUser(ctx);
  const loan = await ctx.db.get("loans", loanId);
  if (!loan || (me._id !== loan.ownerId && me._id !== loan.borrowerId)) throw new ConvexError("Not authorized");
  const actor = ACTOR[loan.status]?.[to];
  if (!actor) throw new ConvexError("Invalid status change");
  if (me._id !== (actor === "owner" ? loan.ownerId : loan.borrowerId)) throw new ConvexError("Not authorized");
  if (guard) await guard(loan);
  await ctx.db.patch("loans", loanId, { status: to });
  await ctx.scheduler.runAfter(0, internal.notify.sendLoanEvent, { loanId, event: to, attempt: 0 });
}

async function loanRow(ctx: QueryCtx, loan: Doc<"loans">, otherId: Id<"users">, today: string) {
  const tool = await ctx.db.get("tools", loan.toolId);
  const other = await ctx.db.get("users", otherId);
  return {
    _id: loan._id,
    toolName: tool?.name ?? "(removed)",
    otherFirstName: other ? firstName(other.name) : "",
    startDate: loan.startDate,
    endDate: loan.endDate,
    status: loan.status,
    overdue: isOverdue(loan, today),
  };
}

export const request = mutation({
  args: { toolId: v.id("tools"), startDate: v.string(), endDate: v.string() },
  handler: async (ctx, { toolId, startDate, endDate }) => {
    const me = await requireUser(ctx);
    const tool = await ctx.db.get("tools", toolId);
    if (!tool) throw new ConvexError("Tool not found");
    if (tool.ownerId === me._id) throw new ConvexError("You cannot borrow your own tool");
    if (!isIsoDate(startDate) || !isIsoDate(endDate)) throw new ConvexError("Invalid date");
    if (startDate < todayUtc()) throw new ConvexError("Start date is in the past");
    if (endDate < startDate) throw new ConvexError("End date is before start date");
    const pending = await loansInStatus(ctx, toolId, "requested");
    if (pending.some((l) => l.borrowerId === me._id)) {
      throw new ConvexError("You already have a pending request for this tool; cancel it to ask for other dates");
    }
    const loanId = await ctx.db.insert("loans", {
      toolId,
      ownerId: tool.ownerId,
      borrowerId: me._id,
      startDate,
      endDate,
      status: "requested",
    });
    await ctx.scheduler.runAfter(0, internal.notify.sendLoanEvent, { loanId, event: "requested", attempt: 0 });
    return loanId;
  },
});

export const approve = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    await transition(ctx, loanId, "approved", async (loan) => {
      const today = todayUtc();
      const approved = await loansInStatus(ctx, loan.toolId, "approved");
      if (approved.some((o) => overlaps(heldRange(o, today), loan))) {
        throw new ConvexError("These dates overlap an approved loan");
      }
    });
  },
});

export const decline = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    await transition(ctx, loanId, "declined");
  },
});

export const cancel = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    await transition(ctx, loanId, "cancelled");
  },
});

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    await transition(ctx, loanId, "returned");
  },
});

export const myRequests = query({
  args: { today: v.string() },
  handler: async (ctx, { today }) => {
    const me = await requireUser(ctx);
    if (!isIsoDate(today)) throw new ConvexError("Invalid date");
    const loans = await ctx.db.query("loans").withIndex("by_borrower", (q) => q.eq("borrowerId", me._id)).take(200);
    return Promise.all(loans.map((loan) => loanRow(ctx, loan, loan.ownerId, today)));
  },
});

export const incoming = query({
  args: { today: v.string() },
  handler: async (ctx, { today }) => {
    const me = await requireUser(ctx);
    if (!isIsoDate(today)) throw new ConvexError("Invalid date");
    const loans = await ctx.db.query("loans").withIndex("by_owner", (q) => q.eq("ownerId", me._id)).take(200);
    return Promise.all(loans.map((loan) => loanRow(ctx, loan, loan.borrowerId, today)));
  },
});
