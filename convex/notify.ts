import { v, type Infer } from "convex/values";
import { env, internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import { HEADER_SIG, HEADER_TS, sign } from "./lib/hmac";
import { firstName } from "./lib/names";

export const loanEventValidator = v.union(
  v.literal("requested"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("cancelled"),
  v.literal("returned"),
);
export type LoanEvent = Infer<typeof loanEventValidator>;

export const RETRY_DELAYS_MS = [2000, 8000, 32000];
// Convex sorts object keys across ctx.runQuery; this replacer restores the order n8n hashes.
const PAYLOAD_KEYS = ["event", "toolName", "recipientFirstName", "recipientEmail", "startDate", "endDate", "status"];

export const payload = internalQuery({
  args: { loanId: v.id("loans"), event: loanEventValidator },
  handler: async (ctx, { loanId, event }) => {
    const loan = await ctx.db.get("loans", loanId);
    if (!loan) return null;
    // An admin removal deletes the tool after cancelling its requests; the owner is still notified.
    const tool = await ctx.db.get("tools", loan.toolId);
    const recipientId = event === "requested" || event === "cancelled" ? loan.ownerId : loan.borrowerId;
    const recipient = await ctx.db.get("users", recipientId);
    if (!recipient) return null;
    return {
      event,
      toolName: tool?.name ?? "(removed)",
      recipientFirstName: firstName(recipient.name),
      recipientEmail: recipient.email,
      startDate: loan.startDate,
      endDate: loan.endDate,
      status: loan.status,
    };
  },
});

export const record = internalMutation({
  args: {
    loanId: v.id("loans"),
    kind: v.union(v.literal("request_notification"), v.literal("overdue_reminder")),
    status: v.union(v.literal("sent"), v.literal("failed")),
  },
  handler: async (ctx, { loanId, kind, status }) => {
    await ctx.db.insert("automationEvents", { loanId, kind, status, at: Date.now() });
  },
});

export const sendLoanEvent = internalAction({
  args: { loanId: v.id("loans"), event: loanEventValidator, attempt: v.number() },
  handler: async (ctx, { loanId, event, attempt }): Promise<null> => {
    const body = await ctx.runQuery(internal.notify.payload, { loanId, event });
    if (!body) return null;
    const json = JSON.stringify(body, PAYLOAD_KEYS);
    const ts = Math.floor(Date.now() / 1000).toString();
    const signature = await sign(env.CONVEX_TO_N8N_SECRET, ts, json);
    let ok = false;
    try {
      const res = await fetch(env.N8N_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", [HEADER_TS]: ts, [HEADER_SIG]: signature },
        body: json,
      });
      ok = res.ok;
    } catch {
      ok = false;
    }
    if (ok) {
      await ctx.runMutation(internal.notify.record, { loanId, kind: "request_notification", status: "sent" });
    } else if (attempt < RETRY_DELAYS_MS.length) {
      await ctx.scheduler.runAfter(RETRY_DELAYS_MS[attempt], internal.notify.sendLoanEvent, {
        loanId,
        event,
        attempt: attempt + 1,
      });
    } else {
      await ctx.runMutation(internal.notify.record, { loanId, kind: "request_notification", status: "failed" });
    }
    return null;
  },
});
