import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { modules, setTestEnv } from "./test.setup";

beforeEach(() => setTestEnv());
afterEach(() => vi.unstubAllEnvs());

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
    const tool = await ctx.db.insert("tools", {
      ownerId: owner, name: "Drill", category: "power_tools", condition: "good", description: "Cordless",
    });
    return { owner, other, tool };
  });
  return {
    t,
    ...ids,
    asOwner: t.withIdentity({ subject: "user_owner", name: "Ada Owner", email: "ada@example.com" }),
    asOther: t.withIdentity({ subject: "user_other", name: "Bo Other", email: "bo@example.com" }),
  };
}

describe("tools", () => {
  it("publicList returns exactly _id, name and category", async () => {
    const { t } = await seed();
    const rows = await t.query(api.tools.publicList, {});
    expect(rows).toHaveLength(1);
    expect(Object.keys(rows[0]).sort()).toEqual(["_id", "category", "name"]);
  });

  it("publicList leaves out a tool on loan today, and keeps one only booked for later", async () => {
    const { t, tool, owner, other } = await seed();
    const later = await t.run(async (ctx) => {
      await ctx.db.insert("loans", { toolId: tool, ownerId: owner, borrowerId: other, startDate: "2000-01-01", endDate: "2999-01-01", status: "approved" });
      const ladder = await ctx.db.insert("tools", { ownerId: owner, name: "Ladder", category: "other", condition: "fair", description: "" });
      await ctx.db.insert("loans", { toolId: ladder, ownerId: owner, borrowerId: other, startDate: "2999-01-01", endDate: "2999-01-02", status: "approved" });
      return ladder;
    });
    const rows = await t.query(api.tools.publicList, {});
    expect(rows.map((r) => r._id)).toEqual([later]);
    expect(Object.keys(rows[0]).sort()).toEqual(["_id", "category", "name"]);
  });

  it("list throws when signed out", async () => {
    const { t } = await seed();
    await expect(t.query(api.tools.list, { today: TODAY })).rejects.toThrow();
  });

  it("create throws when signed out", async () => {
    const { t } = await seed();
    await expect(
      t.mutation(api.tools.create, { name: "Saw", category: "hand_tools", condition: "good", description: "" }),
    ).rejects.toThrow();
  });

  it("non-owner update throws and leaves the tool unchanged", async () => {
    const { t, asOther, tool } = await seed();
    await expect(
      asOther.mutation(api.tools.update, { toolId: tool, name: "Hacked", category: "other", condition: "worn", description: "" }),
    ).rejects.toThrow();
    const row = await t.run((ctx) => ctx.db.get("tools", tool));
    expect(row?.name).toBe("Drill");
  });

  it("owner update succeeds", async () => {
    const { t, asOwner, tool } = await seed();
    await asOwner.mutation(api.tools.update, { toolId: tool, name: "  Drill 2  ", category: "power_tools", condition: "fair", description: "" });
    const row = await t.run((ctx) => ctx.db.get("tools", tool));
    expect(row?.name).toBe("Drill 2");
    expect(row?.condition).toBe("fair");
  });

  it("non-owner remove throws", async () => {
    const { t, asOther, tool } = await seed();
    await expect(asOther.mutation(api.tools.remove, { toolId: tool })).rejects.toThrow();
    expect(await t.run((ctx) => ctx.db.get("tools", tool))).not.toBeNull();
  });

  it("remove throws while a loan is requested", async () => {
    const { t, asOwner, tool, owner, other } = await seed();
    await t.run((ctx) =>
      ctx.db.insert("loans", {
        toolId: tool, ownerId: owner, borrowerId: other, startDate: "2030-07-01", endDate: "2030-07-02", status: "requested",
      }),
    );
    await expect(asOwner.mutation(api.tools.remove, { toolId: tool })).rejects.toThrow();
    expect(await t.run((ctx) => ctx.db.get("tools", tool))).not.toBeNull();
  });

  it("owner remove succeeds when every loan is closed", async () => {
    const { t, asOwner, tool, owner, other } = await seed();
    await t.run((ctx) =>
      ctx.db.insert("loans", {
        toolId: tool, ownerId: owner, borrowerId: other, startDate: "2030-07-01", endDate: "2030-07-02", status: "returned",
      }),
    );
    await asOwner.mutation(api.tools.remove, { toolId: tool });
    expect(await t.run((ctx) => ctx.db.get("tools", tool))).toBeNull();
  });

  it("list filters by category", async () => {
    const { asOwner, asOther } = await seed();
    await asOwner.mutation(api.tools.create, { name: "Rake", category: "garden", condition: "good", description: "" });
    const rows = await asOther.query(api.tools.list, { category: "garden", today: TODAY });
    expect(rows.map((r) => r.name)).toEqual(["Rake"]);
  });

  it("list keeps an overdue tool on loan until it is returned", async () => {
    const { t, asOther, tool, owner, other } = await seed();
    await t.run((ctx) =>
      ctx.db.insert("loans", {
        toolId: tool, ownerId: owner, borrowerId: other, startDate: "2030-05-20", endDate: "2030-05-25", status: "approved",
      }),
    );
    const rows = await asOther.query(api.tools.list, { today: TODAY });
    expect(rows[0].onLoanUntil).toBe("2030-05-25");
  });

  it("list shows a tool with only a future approved loan as available", async () => {
    const { t, asOther, tool, owner, other } = await seed();
    await t.run((ctx) =>
      ctx.db.insert("loans", {
        toolId: tool, ownerId: owner, borrowerId: other, startDate: "2030-06-10", endDate: "2030-06-12", status: "approved",
      }),
    );
    const rows = await asOther.query(api.tools.list, { today: TODAY });
    expect(rows[0].onLoanUntil).toBeNull();
  });

  it("owner remove throws while a loan is approved", async () => {
    const { t, asOwner, tool, owner, other } = await seed();
    await t.run((ctx) =>
      ctx.db.insert("loans", {
        toolId: tool, ownerId: owner, borrowerId: other, startDate: "2030-07-01", endDate: "2030-07-02", status: "approved",
      }),
    );
    await expect(asOwner.mutation(api.tools.remove, { toolId: tool })).rejects.toThrow("open loan");
    expect(await t.run((ctx) => ctx.db.get("tools", tool))).not.toBeNull();
  });

  // "requested" sorts after "cancelled" in the [toolId, status] index, so a capped read of the whole tool would miss it.
  it("201 cancelled loans do not hide a requested loan from owner remove", async () => {
    const { t, asOwner, tool, owner, other } = await seed();
    await t.run(async (ctx) => {
      for (let i = 0; i < 201; i++) {
        await ctx.db.insert("loans", {
          toolId: tool, ownerId: owner, borrowerId: other, startDate: "2030-07-01", endDate: "2030-07-02", status: "cancelled",
        });
      }
      await ctx.db.insert("loans", {
        toolId: tool, ownerId: owner, borrowerId: other, startDate: "2030-08-01", endDate: "2030-08-02", status: "requested",
      });
    });
    await expect(asOwner.mutation(api.tools.remove, { toolId: tool })).rejects.toThrow("open loan");
  });

  it("name of 81 characters throws", async () => {
    const { asOwner } = await seed();
    await expect(
      asOwner.mutation(api.tools.create, { name: "x".repeat(81), category: "other", condition: "new", description: "" }),
    ).rejects.toThrow();
  });

  it("list reports onLoanUntil for an approved loan covering today", async () => {
    const { t, asOther, tool, owner, other } = await seed();
    await t.run((ctx) =>
      ctx.db.insert("loans", {
        toolId: tool, ownerId: owner, borrowerId: other, startDate: "2030-05-30", endDate: "2030-06-05", status: "approved",
      }),
    );
    const rows = await asOther.query(api.tools.list, { today: TODAY });
    expect(rows[0].onLoanUntil).toBe("2030-06-05");
    expect(rows[0].isMine).toBe(false);
    expect(rows[0].ownerFirstName).toBe("Ada");
  });
});
