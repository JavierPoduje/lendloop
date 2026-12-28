import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import schema from "./schema";
import { modules, setTestEnv } from "./test.setup";

// Scheduled notifications can run after a test body returns, so keep env and a 200 fetch in place between tests.
beforeEach(() => {
  setTestEnv();
  vi.stubGlobal("fetch", vi.fn<typeof fetch>(async () => new Response(null, { status: 200 })));
});
afterEach(() => vi.useRealTimers());

const TODAY = "2030-06-01";

async function seed() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    const admin = await ctx.db.insert("users", {
      clerkId: "user_admin", name: "Ana Admin", email: "admin@example.com", role: "admin", trustedLender: false,
    });
    const owner = await ctx.db.insert("users", {
      clerkId: "user_owner", name: "Ada Owner", email: "ada@example.com", role: "user", trustedLender: true,
    });
    const other = await ctx.db.insert("users", {
      clerkId: "user_other", name: "Bo Other", email: "bo@example.com", role: "user", trustedLender: false,
    });
    const stranger = await ctx.db.insert("users", {
      clerkId: "user_third", name: "Cy Third", email: "cy@example.com", role: "user", trustedLender: false,
    });
    const tool = await ctx.db.insert("tools", {
      ownerId: owner, name: "Drill", category: "power_tools", condition: "good", description: "Cordless",
    });
    return { admin, owner, other, stranger, tool };
  });
  return {
    t,
    ...ids,
    asAdmin: t.withIdentity({ subject: "user_admin", name: "Ana Admin", email: "admin@example.com" }),
    asOwner: t.withIdentity({ subject: "user_owner", name: "Ada Owner", email: "ada@example.com" }),
    asOther: t.withIdentity({ subject: "user_other", name: "Bo Other", email: "bo@example.com" }),
    asStranger: t.withIdentity({ subject: "user_third", name: "Cy Third", email: "cy@example.com" }),
  };
}

type Seeded = Awaited<ReturnType<typeof seed>>;

function addLoan(s: Seeded, status: Doc<"loans">["status"], startDate = "2030-07-01", endDate = "2030-07-02") {
  return s.t.run((ctx) =>
    ctx.db.insert("loans", { toolId: s.tool, ownerId: s.owner, borrowerId: s.other, startDate, endDate, status }),
  );
}

async function statusOf(s: Seeded, loanId: Doc<"loans">["_id"]) {
  return (await s.t.run((ctx) => ctx.db.get("loans", loanId)))?.status;
}

describe("admin access", () => {
  it("non-admin cannot call allLoans, removeTool or setTrustedLender", async () => {
    const s = await seed();
    await expect(s.asOwner.query(api.admin.allLoans, { today: TODAY })).rejects.toThrow("Not authorized");
    await expect(s.asOwner.mutation(api.admin.removeTool, { toolId: s.tool })).rejects.toThrow("Not authorized");
    await expect(s.asOwner.mutation(api.admin.setTrustedLender, { userId: s.other, value: true })).rejects.toThrow("Not authorized");
    expect((await s.t.run((ctx) => ctx.db.get("tools", s.tool)))).not.toBeNull();
    expect((await s.t.run((ctx) => ctx.db.get("users", s.other)))?.trustedLender).toBe(false);
  });

  it("admin lists loans with names and overdue flags", async () => {
    const s = await seed();
    await addLoan(s, "approved", "2030-05-01", "2030-05-03");
    const rows = await s.asAdmin.query(api.admin.allLoans, { today: TODAY });
    expect(rows).toEqual([
      expect.objectContaining({
        toolName: "Drill", borrowerFirstName: "Bo", ownerFirstName: "Ada", status: "approved", overdue: true,
      }),
    ]);
  });

  it("non-admin cannot list users", async () => {
    const s = await seed();
    await expect(s.asOwner.query(api.admin.listUsers, {})).rejects.toThrow("Not authorized");
  });

  it("admin sets the trusted lender flag", async () => {
    const s = await seed();
    await s.asAdmin.mutation(api.admin.setTrustedLender, { userId: s.other, value: true });
    expect((await s.t.run((ctx) => ctx.db.get("users", s.other)))?.trustedLender).toBe(true);
  });
});

describe("admin.removeTool", () => {
  it("cancels a requested loan, notifies the owner and deletes the tool", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const s = await seed();
    const loan = await addLoan(s, "requested");
    await s.asAdmin.mutation(api.admin.removeTool, { toolId: s.tool });
    expect(await statusOf(s, loan)).toBe("cancelled");
    expect(await s.t.run((ctx) => ctx.db.get("tools", s.tool))).toBeNull();
    await s.t.finishAllScheduledFunctions(vi.runAllTimers);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toMatchObject({ event: "cancelled", recipientFirstName: "Ada" });
  });

  it("rejects removal while a loan is approved", async () => {
    const s = await seed();
    const loan = await addLoan(s, "approved");
    await expect(s.asAdmin.mutation(api.admin.removeTool, { toolId: s.tool })).rejects.toThrow("out on loan");
    expect(await statusOf(s, loan)).toBe("approved");
    expect(await s.t.run((ctx) => ctx.db.get("tools", s.tool))).not.toBeNull();
  });
});

describe("automationEvents.byLoan", () => {
  it("returns the newest events to the borrower, owner and admin", async () => {
    const s = await seed();
    const loan = await addLoan(s, "requested");
    await s.t.run(async (ctx) => {
      await ctx.db.insert("automationEvents", { loanId: loan, kind: "request_notification", status: "sent", at: 1 });
      await ctx.db.insert("automationEvents", { loanId: loan, kind: "request_notification", status: "failed", at: 2 });
    });
    const expected = [
      { kind: "request_notification", status: "failed", at: 2 },
      { kind: "request_notification", status: "sent", at: 1 },
    ];
    expect(await s.asOther.query(api.automationEvents.byLoan, { loanId: loan })).toEqual(expected);
    expect(await s.asOwner.query(api.automationEvents.byLoan, { loanId: loan })).toEqual(expected);
    expect(await s.asAdmin.query(api.automationEvents.byLoan, { loanId: loan })).toEqual(expected);
  });

  it("rejects a stranger", async () => {
    const s = await seed();
    const loan = await addLoan(s, "requested");
    await expect(s.asStranger.query(api.automationEvents.byLoan, { loanId: loan })).rejects.toThrow("Not authorized");
  });
});
