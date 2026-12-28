import { ConvexError } from "convex/values";
import { env, mutation, query } from "./_generated/server";

// Roles come from ADMIN_EMAILS only, never from the client; store takes no args.
export const store = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not signed in");
    if (!identity.email) throw new ConvexError("Email required");
    const email = identity.email;
    const admins = env.ADMIN_EMAILS.split(",").map((e) => e.trim().toLowerCase());
    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    // Removing an address from ADMIN_EMAILS demotes it at the next sign-in.
    const role: "admin" | "user" = admins.includes(email.toLowerCase()) ? "admin" : "user";
    // Names are shown to other members, so a missing name must never fall back to the full email.
    const name = identity.name?.trim() || email.split("@")[0].split("+")[0];
    const fields = { clerkId: identity.subject, name, email, role };
    if (existing) {
      await ctx.db.patch("users", existing._id, fields);
      return existing._id;
    }
    return await ctx.db.insert("users", { ...fields, trustedLender: false });
  },
});

// The one documented exception to requireUser: the nav renders before sign-in.
export const me = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return null;
    return { _id: user._id, name: user.name, role: user.role };
  },
});
