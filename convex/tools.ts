import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { requireUser } from "./lib/auth";
import { isIsoDate, todayUtc } from "./lib/dates";
import { loansInStatus } from "./lib/loans";
import { firstName } from "./lib/names";

// shortcut: tool lists and a member's loan lists are capped at 200 rows, enough for a neighbourhood library; paginate when the catalogue grows past that.
const categoryValidator = v.union(
  v.literal("power_tools"),
  v.literal("hand_tools"),
  v.literal("garden"),
  v.literal("kitchen"),
  v.literal("camping"),
  v.literal("cleaning"),
  v.literal("other"),
);
const conditionValidator = v.union(v.literal("new"), v.literal("good"), v.literal("fair"), v.literal("worn"));
const toolFields = {
  name: v.string(),
  category: categoryValidator,
  condition: conditionValidator,
  description: v.string(),
};

type ToolFields = { name: string; category: Doc<"tools">["category"]; condition: Doc<"tools">["condition"]; description: string };

function checked(args: ToolFields): ToolFields {
  const name = args.name.trim();
  if (name.length < 1 || name.length > 80) throw new ConvexError("Name must be 1 to 80 characters");
  if (args.description.length > 500) throw new ConvexError("Description must be 500 characters or fewer");
  return { name, category: args.category, condition: args.condition, description: args.description };
}

async function onLoanUntil(ctx: QueryCtx, toolId: Id<"tools">, today: string): Promise<string | null> {
  // A started loan keeps the tool out until it is marked returned. Past its end date this still returns the
  // end date, which the page shows as "overdue since".
  const approved = await loansInStatus(ctx, toolId, "approved");
  return approved.find((l) => l.startDate <= today)?.endDate ?? null;
}

// The second documented exception to requireUser: anyone may see the names and categories of available tools.
// Tools out on loan are left out rather than flagged, so the reply keeps exactly these three fields.
// shortcut: "today" is read when the query runs, and Convex re-runs it only when the data changes; a loan's first day can show a stale list until then.
export const publicList = query({
  args: {},
  handler: async (ctx) => {
    const today = todayUtc();
    const tools = await ctx.db.query("tools").take(200);
    const available = [];
    for (const t of tools) {
      if ((await onLoanUntil(ctx, t._id, today)) === null) available.push({ _id: t._id, name: t.name, category: t.category });
    }
    return available;
  },
});

export const list = query({
  args: { category: v.optional(categoryValidator), today: v.string() },
  handler: async (ctx, { category, today }) => {
    const me = await requireUser(ctx);
    if (!isIsoDate(today)) throw new ConvexError("Invalid date");
    const tools = category
      ? await ctx.db.query("tools").withIndex("by_category", (q) => q.eq("category", category)).take(200)
      : await ctx.db.query("tools").take(200);
    return await Promise.all(
      tools.map(async (tool) => {
        const owner = await ctx.db.get("users", tool.ownerId);
        return {
          _id: tool._id,
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,
          ownerFirstName: owner ? firstName(owner.name) : "",
          ownerTrusted: owner?.trustedLender ?? false,
          isMine: tool.ownerId === me._id,
          onLoanUntil: await onLoanUntil(ctx, tool._id, today),
        };
      }),
    );
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireUser(ctx);
    const tools = await ctx.db.query("tools").withIndex("by_owner", (q) => q.eq("ownerId", me._id)).take(200);
    return tools.map((t) => ({ _id: t._id, name: t.name, category: t.category, condition: t.condition, description: t.description }));
  },
});

export const create = mutation({
  args: toolFields,
  handler: async (ctx, args) => {
    const me = await requireUser(ctx);
    return await ctx.db.insert("tools", { ownerId: me._id, ...checked(args) });
  },
});

export const update = mutation({
  args: { toolId: v.id("tools"), ...toolFields },
  handler: async (ctx, { toolId, ...args }) => {
    const me = await requireUser(ctx);
    const tool = await ctx.db.get("tools", toolId);
    if (!tool) throw new ConvexError("Tool not found");
    if (tool.ownerId !== me._id) throw new ConvexError("Not authorized");
    await ctx.db.patch("tools", toolId, checked(args));
  },
});

export const remove = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, { toolId }) => {
    const me = await requireUser(ctx);
    const tool = await ctx.db.get("tools", toolId);
    if (!tool) throw new ConvexError("Tool not found");
    if (tool.ownerId !== me._id) throw new ConvexError("Not authorized");
    const open = [...(await loansInStatus(ctx, toolId, "requested")), ...(await loansInStatus(ctx, toolId, "approved"))];
    if (open.length > 0) {
      throw new ConvexError("This tool has an open loan; decline or cancel it first");
    }
    await ctx.db.delete("tools", toolId);
  },
});
