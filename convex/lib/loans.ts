import type { QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

// Reads only loans in one status, so cancelled, declined and returned history never hides an open loan
// from a guard. Collecting is bounded: approved loans cannot overlap, and loans.request allows one
// pending request per borrower per tool.
export async function loansInStatus(
  ctx: QueryCtx,
  toolId: Id<"tools">,
  status: Doc<"loans">["status"],
): Promise<Doc<"loans">[]> {
  return await ctx.db
    .query("loans")
    .withIndex("by_tool", (q) => q.eq("toolId", toolId).eq("status", status))
    .collect();
}
