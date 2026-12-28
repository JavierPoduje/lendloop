import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { internal } from "./_generated/api";
import { HEADER_SIG, HEADER_TS, verifySignature } from "./lib/hmac";
import schema from "./schema";
import { modules, setTestEnv } from "./test.setup";

beforeEach(() => setTestEnv());
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const PAYLOAD_KEYS = ["event", "toolName", "recipientFirstName", "recipientEmail", "startDate", "endDate", "status"];

async function seed(toolName = "Drill") {
  const t = convexTest(schema, modules);
  const loan = await t.run(async (ctx) => {
    const owner = await ctx.db.insert("users", {
      clerkId: "user_owner", name: "Ada Owner", email: "ada@example.com", role: "user", trustedLender: true,
    });
    const borrower = await ctx.db.insert("users", {
      clerkId: "user_other", name: "Bo Other", email: "bo@example.com", role: "user", trustedLender: false,
    });
    const tool = await ctx.db.insert("tools", {
      ownerId: owner, name: toolName, category: "power_tools", condition: "good", description: "Cordless",
    });
    return ctx.db.insert("loans", {
      toolId: tool, ownerId: owner, borrowerId: borrower, startDate: "2030-07-01", endDate: "2030-07-02", status: "requested",
    });
  });
  return { t, loan };
}

function stubFetch(status: number) {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response(null, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("sendLoanEvent", () => {
  it("posts a signed flat payload and records one sent event on 2xx", async () => {
    const fetchMock = stubFetch(200);
    const { t, loan } = await seed('Drill "Pro" / Größe');
    await t.action(internal.notify.sendLoanEvent, { loanId: loan, event: "requested", attempt: 0 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("https://n8n.test/webhook/lendloop");
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    const headers = init.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBe("application/json");
    const body = init.body as string;
    expect(Object.keys(JSON.parse(body))).toEqual(PAYLOAD_KEYS);
    expect(JSON.parse(body)).toEqual({
      event: "requested",
      toolName: 'Drill "Pro" / Größe',
      recipientFirstName: "Ada",
      recipientEmail: "ada@example.com",
      startDate: "2030-07-01",
      endDate: "2030-07-02",
      status: "requested",
    });
    expect(JSON.stringify(JSON.parse(body))).toBe(body);
    expect(
      await verifySignature({
        secret: "test-c2n",
        ts: headers[HEADER_TS],
        signature: headers[HEADER_SIG],
        payload: body,
        nowSec: Math.floor(Date.now() / 1000),
      }),
    ).toBe(true);

    const events = await t.run((ctx) => ctx.db.query("automationEvents").collect());
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ loanId: loan, kind: "request_notification", status: "sent" });
  });

  it("retries until four attempts fail, then records one failed event", async () => {
    vi.useFakeTimers();
    const fetchMock = stubFetch(500);
    const { t, loan } = await seed();
    await t.action(internal.notify.sendLoanEvent, { loanId: loan, event: "requested", attempt: 0 });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(fetchMock).toHaveBeenCalledTimes(4);
    const events = await t.run((ctx) => ctx.db.query("automationEvents").collect());
    expect(events).toHaveLength(1);
    expect(events[0].status).toBe("failed");
  });
});
