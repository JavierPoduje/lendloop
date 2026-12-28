import { vi } from "vitest";
import { getFunctionName } from "convex/server";
import type { FunctionReference } from "convex/server";

type Ref = FunctionReference<"query" | "mutation">;

// Query results and mutation spies keyed by function name, e.g. "loans:incoming".
export const queries: Record<string, unknown> = {};
export const queryArgs: Record<string, unknown[]> = {};
const mutations: Record<string, ReturnType<typeof vi.fn>> = {};

export function mutation(name: string) {
  mutations[name] ??= vi.fn(async () => null);
  return mutations[name];
}

export function resetConvex() {
  for (const store of [queries, queryArgs, mutations]) for (const key of Object.keys(store)) delete store[key];
  queries["automationEvents:byLoan"] = [];
}

export const convexReactMock = {
  useQuery: (ref: Ref, args?: unknown) => {
    const name = getFunctionName(ref);
    (queryArgs[name] ??= []).push(args);
    return args === "skip" ? undefined : queries[name];
  },
  useMutation: (ref: Ref) => mutation(getFunctionName(ref)),
};
