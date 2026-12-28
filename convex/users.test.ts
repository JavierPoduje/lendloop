import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { modules, setTestEnv } from "./test.setup";

beforeEach(() => setTestEnv());
afterEach(() => vi.unstubAllEnvs());

describe("users.store", () => {
  it("throws when signed out", async () => {
    const t = convexTest(schema, modules);
    await expect(t.mutation(api.users.store, {})).rejects.toThrow();
  });

  it("makes an ADMIN_EMAILS address an admin, matched case-insensitively", async () => {
    const t = convexTest(schema, modules);
    const asAdmin = t.withIdentity({ subject: "user_admin", email: "Admin@Example.com", name: "Ada Admin" });
    const id = await asAdmin.mutation(api.users.store, {});
    const row = await t.run((ctx) => ctx.db.get(id));
    expect(row?.role).toBe("admin");
    expect(row?.trustedLender).toBe(false);
  });

  it("stores any other address as a user", async () => {
    const t = convexTest(schema, modules);
    const asUser = t.withIdentity({ subject: "user_b", email: "bo@example.com", name: "Bo" });
    const id = await asUser.mutation(api.users.store, {});
    const row = await t.run((ctx) => ctx.db.get(id));
    expect(row?.role).toBe("user");
  });

  it("never uses the email as the display name when Clerk sends no name", async () => {
    const t = convexTest(schema, modules);
    for (const name of [undefined, "", "  "]) {
      const asUser = t.withIdentity({ subject: `user_noname_${name?.length}`, email: "dana+clerk_test@example.com", name });
      const id = await asUser.mutation(api.users.store, {});
      const row = await t.run((ctx) => ctx.db.get(id));
      expect(row?.name).toBe("dana");
    }
  });

  it("rejects a client-supplied role because store takes no args", async () => {
    const t = convexTest(schema, modules);
    const asUser = t.withIdentity({ subject: "user_c", email: "cy@example.com", name: "Cy" });
    // @ts-expect-error store takes no args; a role here must be refused at runtime too
    await expect(asUser.mutation(api.users.store, { role: "admin" })).rejects.toThrow();
    const row = await t.run((ctx) => ctx.db.query("users").first());
    expect(row ?? null).toBeNull();
  });
});
