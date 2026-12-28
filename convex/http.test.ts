import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it } from "vitest";
import type { Id } from "./_generated/dataModel";
import { HEADER_SIG, HEADER_TS, sign } from "./lib/hmac";
import schema from "./schema";
import { modules, setTestEnv } from "./test.setup";

const SECRET = "test-n2c";
const DATE = "2030-06-01";

beforeEach(() => setTestEnv());

async function seed() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    const owner = await ctx.db.insert("users", {
      clerkId: "user_owner", name: "Ada Owner", email: "ada@example.com", role: "user", trustedLender: true,
    });
    const borrower = await ctx.db.insert("users", {
      clerkId: "user_other", name: "Bo Other", email: "bo@example.com", role: "user", trustedLender: false,
    });
    const tool = await ctx.db.insert("tools", {
      ownerId: owner, name: "Drill", category: "power_tools", condition: "good", description: "Cordless",
    });
    return { owner, borrower, tool };
  });
  const addLoan = (status: "requested" | "approved", endDate: string) =>
    t.run((ctx) =>
      ctx.db.insert("loans", {
        toolId: ids.tool, ownerId: ids.owner, borrowerId: ids.borrower, startDate: "2000-01-01", endDate, status,
      }),
    );
  return { t, ...ids, addLoan };
}

async function headers(payload: string, secret = SECRET, nowSec = Math.floor(Date.now() / 1000)) {
  const ts = String(nowSec);
  return { [HEADER_TS]: ts, [HEADER_SIG]: await sign(secret, ts, payload) };
}

async function postReminder(t: Awaited<ReturnType<typeof seed>>["t"], body: string, extra?: Record<string, string>) {
  return t.fetch("/reminders", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(extra ?? (await headers(body))) },
    body,
  });
}

describe("GET /overdue-loans", () => {
  it("rejects an unsigned request with 401", async () => {
    const { t } = await seed();
    const res = await t.fetch("/overdue-loans");
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "invalid signature" });
  });

  it("returns only overdue approved loans with exactly five keys", async () => {
    const { t, addLoan } = await seed();
    const overdue = await addLoan("approved", "2000-02-01");
    await addLoan("approved", "2999-01-01");
    await addLoan("requested", "2000-02-01");
    const res = await t.fetch("/overdue-loans", { headers: await headers("/overdue-loans") });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([
      { loanId: overdue, toolName: "Drill", borrowerFirstName: "Bo", borrowerEmail: "bo@example.com", endDate: "2000-02-01" },
    ]);
  });
});

describe("POST /reminders", () => {
  it("rejects a bad signature with 401", async () => {
    const { t, addLoan } = await seed();
    const loanId = await addLoan("approved", "2000-02-01");
    const body = JSON.stringify({ loanId, date: DATE, status: "sent" });
    const res = await postReminder(t, body, await headers(body, "wrong-secret"));
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "invalid signature" });
  });

  it("rejects a timestamp 6 minutes old with 401", async () => {
    const { t, addLoan } = await seed();
    const loanId = await addLoan("approved", "2000-02-01");
    const body = JSON.stringify({ loanId, date: DATE, status: "sent" });
    const old = await headers(body, SECRET, Math.floor(Date.now() / 1000) - 360);
    const res = await postReminder(t, body, old);
    expect(res.status).toBe(401);
  });

  it("accepts the same loanId and date twice with one reminder and one event", async () => {
    const { t, addLoan } = await seed();
    const loanId = await addLoan("approved", "2000-02-01");
    const body = JSON.stringify({ loanId, date: DATE, status: "sent" });

    const first = await postReminder(t, body);
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ ok: true, created: true });

    const second = await postReminder(t, body);
    expect(second.status).toBe(200);
    expect(await second.json()).toEqual({ ok: true, created: false });

    const { reminders, events } = await t.run(async (ctx) => ({
      reminders: await ctx.db.query("reminders").collect(),
      events: await ctx.db.query("automationEvents").collect(),
    }));
    expect(reminders).toHaveLength(1);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ loanId, kind: "overdue_reminder", status: "sent" });
  });

  it("rejects malformed JSON with 400", async () => {
    const { t } = await seed();
    const body = "{not json";
    const res = await postReminder(t, body);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "bad request" });
  });

  it("rejects an unknown loanId with 400", async () => {
    const { t, addLoan } = await seed();
    const loanId = await addLoan("approved", "2000-02-01");
    await t.run((ctx) => ctx.db.delete("loans", loanId as Id<"loans">));
    const body = JSON.stringify({ loanId, date: DATE, status: "sent" });
    const res = await postReminder(t, body);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "bad request" });
  });
});
