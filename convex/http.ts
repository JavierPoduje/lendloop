import { httpRouter } from "convex/server";
import { env, httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { HEADER_SIG, HEADER_TS, verifySignature } from "./lib/hmac";
import { isIsoDate, todayUtc } from "./lib/dates";

const http = httpRouter();

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

async function verified(request: Request, payload: string) {
  return verifySignature({
    secret: env.N8N_TO_CONVEX_SECRET,
    ts: request.headers.get(HEADER_TS),
    signature: request.headers.get(HEADER_SIG),
    payload,
    nowSec: Math.floor(Date.now() / 1000),
  });
}

http.route({
  path: "/overdue-loans",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const url = new URL(request.url);
    if (!(await verified(request, url.pathname + url.search))) {
      return json({ error: "invalid signature" }, 401);
    }
    const rows = await ctx.runQuery(internal.reminders.overdue, { today: todayUtc() });
    return json(rows);
  }),
});

http.route({
  path: "/reminders",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const text = await request.text();
    if (!(await verified(request, text))) {
      return json({ error: "invalid signature" }, 401);
    }
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return json({ error: "bad request" }, 400);
    }
    const { loanId, date, status } = (body ?? {}) as Record<string, unknown>;
    if (typeof loanId !== "string" || typeof date !== "string" || !isIsoDate(date)) {
      return json({ error: "bad request" }, 400);
    }
    if (status !== "sent" && status !== "failed") return json({ error: "bad request" }, 400);
    const id = await ctx.runQuery(internal.reminders.existingLoanId, { loanId });
    if (!id) return json({ error: "bad request" }, 400);
    const result = await ctx.runMutation(internal.reminders.upsert, { loanId: id, date, status });
    return json({ ok: true, created: result.created });
  }),
});

export default http;
