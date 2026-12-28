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
    return { owner, other, stranger, tool };
  });
  return {
    t,
    ...ids,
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

describe("loans.request", () => {
  it("inserts a requested loan with the owner copied from the tool", async () => {
    const { t, asOther, owner, tool } = await seed();
    const loanId = await asOther.mutation(api.loans.request, { toolId: tool, startDate: "2030-07-01", endDate: "2030-07-02" });
    const row = await t.run((ctx) => ctx.db.get("loans", loanId));
    expect(row).toMatchObject({ ownerId: owner, borrowerId: expect.anything(), status: "requested" });
  });

  it("rejects requesting your own tool", async () => {
    const { asOwner, tool } = await seed();
    await expect(asOwner.mutation(api.loans.request, { toolId: tool, startDate: "2030-07-01", endDate: "2030-07-02" })).rejects.toThrow();
  });

  it("rejects a start date in the past", async () => {
    const { asOther, tool } = await seed();
    await expect(asOther.mutation(api.loans.request, { toolId: tool, startDate: "2000-01-01", endDate: "2000-01-02" })).rejects.toThrow();
  });

  it("rejects an end date before the start date", async () => {
    const { asOther, tool } = await seed();
    await expect(asOther.mutation(api.loans.request, { toolId: tool, startDate: "2030-07-05", endDate: "2030-07-02" })).rejects.toThrow();
  });

  it("rejects a second pending request from the same borrower for the same tool", async () => {
    const { asOther, tool } = await seed();
    await asOther.mutation(api.loans.request, { toolId: tool, startDate: "2030-07-01", endDate: "2030-07-02" });
    await expect(
      asOther.mutation(api.loans.request, { toolId: tool, startDate: "2030-08-01", endDate: "2030-08-02" }),
    ).rejects.toThrow("pending request");
  });

  it("throws when signed out", async () => {
    const { t, tool } = await seed();
    await expect(t.mutation(api.loans.request, { toolId: tool, startDate: "2030-07-01", endDate: "2030-07-02" })).rejects.toThrow();
  });

  it("schedules one sent notification for the request", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { t, asOther, tool } = await seed();
    await asOther.mutation(api.loans.request, { toolId: tool, startDate: "2031-03-17", endDate: "2031-03-18" });
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    // Earlier tests' scheduled notifications can land on the global stub, so count only this request's calls.
    const mine = fetchMock.mock.calls.filter(([, init]) => JSON.parse(String(init?.body)).startDate === "2031-03-17");
    expect(mine).toHaveLength(1);
    const events = await t.run((ctx) => ctx.db.query("automationEvents").collect());
    expect(events).toHaveLength(1);
    expect(events[0].status).toBe("sent");
  });
});

describe("loans transitions", () => {
  it("borrower cannot approve", async () => {
    const s = await seed();
    const loan = await addLoan(s, "requested");
    await expect(s.asOther.mutation(api.loans.approve, { loanId: loan })).rejects.toThrow("Not authorized");
    expect(await statusOf(s, loan)).toBe("requested");
  });

  it("stranger cannot approve, decline or mark returned", async () => {
    const s = await seed();
    const requested = await addLoan(s, "requested");
    const approved = await addLoan(s, "approved", "2030-08-01", "2030-08-02");
    await expect(s.asStranger.mutation(api.loans.approve, { loanId: requested })).rejects.toThrow("Not authorized");
    await expect(s.asStranger.mutation(api.loans.decline, { loanId: requested })).rejects.toThrow("Not authorized");
    await expect(s.asStranger.mutation(api.loans.markReturned, { loanId: approved })).rejects.toThrow("Not authorized");
    expect(await statusOf(s, requested)).toBe("requested");
    expect(await statusOf(s, approved)).toBe("approved");
  });

  it("owner and stranger cannot cancel", async () => {
    const s = await seed();
    const loan = await addLoan(s, "requested");
    await expect(s.asOwner.mutation(api.loans.cancel, { loanId: loan })).rejects.toThrow("Not authorized");
    await expect(s.asStranger.mutation(api.loans.cancel, { loanId: loan })).rejects.toThrow("Not authorized");
    expect(await statusOf(s, loan)).toBe("requested");
  });

  it("requested to returned is rejected", async () => {
    const s = await seed();
    const loan = await addLoan(s, "requested");
    await expect(s.asOwner.mutation(api.loans.markReturned, { loanId: loan })).rejects.toThrow("Invalid status change");
    expect(await statusOf(s, loan)).toBe("requested");
  });

  it("declined to approved is rejected", async () => {
    const s = await seed();
    const loan = await addLoan(s, "declined");
    await expect(s.asOwner.mutation(api.loans.approve, { loanId: loan })).rejects.toThrow("Invalid status change");
    expect(await statusOf(s, loan)).toBe("declined");
  });

  it("overlapping approval is rejected", async () => {
    const s = await seed();
    await addLoan(s, "approved", "2030-07-01", "2030-07-05");
    const loan = await addLoan(s, "requested", "2030-07-03", "2030-07-08");
    await expect(s.asOwner.mutation(api.loans.approve, { loanId: loan })).rejects.toThrow("overlap");
    expect(await statusOf(s, loan)).toBe("requested");
  });

  it("an overdue loan that is not returned blocks approval through today", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2030-07-10T12:00:00Z"));
    const s = await seed();
    await addLoan(s, "approved", "2030-07-01", "2030-07-05");
    const loan = await addLoan(s, "requested", "2030-07-08", "2030-07-09");
    await expect(s.asOwner.mutation(api.loans.approve, { loanId: loan })).rejects.toThrow("overlap");
    expect(await statusOf(s, loan)).toBe("requested");
  });

  it("201 cancelled loans do not hide an approved loan from the overlap check", async () => {
    const s = await seed();
    await s.t.run(async (ctx) => {
      for (let i = 0; i < 201; i++) {
        await ctx.db.insert("loans", {
          toolId: s.tool, ownerId: s.owner, borrowerId: s.other, startDate: "2030-07-01", endDate: "2030-07-02", status: "cancelled",
        });
      }
    });
    await addLoan(s, "approved", "2030-07-01", "2030-07-05");
    const loan = await addLoan(s, "requested", "2030-07-03", "2030-07-08");
    await expect(s.asOwner.mutation(api.loans.approve, { loanId: loan })).rejects.toThrow("overlap");
  });

  it("a stranger gets Not authorized on an approved loan, without learning its status", async () => {
    const s = await seed();
    const loan = await addLoan(s, "approved");
    await expect(s.asStranger.mutation(api.loans.approve, { loanId: loan })).rejects.toThrow("Not authorized");
    await expect(s.asStranger.mutation(api.loans.cancel, { loanId: loan })).rejects.toThrow("Not authorized");
  });

  it("borrower cannot decline or mark returned", async () => {
    const s = await seed();
    const requested = await addLoan(s, "requested");
    const approved = await addLoan(s, "approved", "2030-08-01", "2030-08-02");
    await expect(s.asOther.mutation(api.loans.decline, { loanId: requested })).rejects.toThrow("Not authorized");
    await expect(s.asOther.mutation(api.loans.markReturned, { loanId: approved })).rejects.toThrow("Not authorized");
    expect(await statusOf(s, requested)).toBe("requested");
    expect(await statusOf(s, approved)).toBe("approved");
  });

  it("owner declines and marks returned; borrower cancels", async () => {
    const s = await seed();
    const toDecline = await addLoan(s, "requested");
    const toReturn = await addLoan(s, "approved", "2030-08-01", "2030-08-02");
    const toCancel = await addLoan(s, "requested", "2030-09-01", "2030-09-02");
    await s.asOwner.mutation(api.loans.decline, { loanId: toDecline });
    await s.asOwner.mutation(api.loans.markReturned, { loanId: toReturn });
    await s.asOther.mutation(api.loans.cancel, { loanId: toCancel });
    expect(await statusOf(s, toDecline)).toBe("declined");
    expect(await statusOf(s, toReturn)).toBe("returned");
    expect(await statusOf(s, toCancel)).toBe("cancelled");
  });

  it("adjacent non-overlapping approval is accepted", async () => {
    const s = await seed();
    await addLoan(s, "approved", "2030-07-01", "2030-07-05");
    const loan = await addLoan(s, "requested", "2030-07-06", "2030-07-08");
    await s.asOwner.mutation(api.loans.approve, { loanId: loan });
    expect(await statusOf(s, loan)).toBe("approved");
  });
});

describe("loans reads", () => {
  it("myRequests shows the owner's first name and overdue for a past approved loan", async () => {
    const s = await seed();
    await addLoan(s, "approved", "2030-05-01", "2030-05-10");
    const rows = await s.asOther.query(api.loans.myRequests, { today: TODAY });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ toolName: "Drill", otherFirstName: "Ada", status: "approved", overdue: true });
  });

  it("incoming shows the borrower's first name", async () => {
    const s = await seed();
    await addLoan(s, "requested");
    const rows = await s.asOwner.query(api.loans.incoming, { today: TODAY });
    expect(rows[0]).toMatchObject({ otherFirstName: "Bo", status: "requested", overdue: false });
  });

  it("shows (removed) once the tool is gone", async () => {
    const s = await seed();
    await addLoan(s, "returned");
    await s.t.run((ctx) => ctx.db.delete("tools", s.tool));
    const rows = await s.asOther.query(api.loans.myRequests, { today: TODAY });
    expect(rows[0].toolName).toBe("(removed)");
  });

  it("myRequests and incoming show only the caller's own loans", async () => {
    const s = await seed();
    await addLoan(s, "requested");
    await s.t.run((ctx) =>
      ctx.db.insert("loans", {
        toolId: s.tool, ownerId: s.owner, borrowerId: s.stranger, startDate: "2030-09-01", endDate: "2030-09-02", status: "requested",
      }),
    );
    expect(await s.asOther.query(api.loans.myRequests, { today: TODAY })).toHaveLength(1);
    expect(await s.asStranger.query(api.loans.myRequests, { today: TODAY })).toHaveLength(1);
    expect(await s.asStranger.query(api.loans.incoming, { today: TODAY })).toHaveLength(0);
    expect(await s.asOwner.query(api.loans.incoming, { today: TODAY })).toHaveLength(2);
  });

  it("rejects a malformed today argument", async () => {
    const s = await seed();
    await expect(s.asOwner.query(api.loans.incoming, { today: "2030-13-01" })).rejects.toThrow();
  });
});
