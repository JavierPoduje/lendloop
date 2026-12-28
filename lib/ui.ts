import { ConvexError } from "convex/values";

export const focusRing =
  "rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";
export const inputClass = `border border-stone-300 bg-white px-2 py-1.5 text-stone-900 ${focusRing}`;
export const primaryButton = `bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60 ${focusRing}`;
export const secondaryButton = `border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-60 ${focusRing}`;

// Rule errors from Convex are written for people; anything else gets a generic message.
export function errorMessage(err: unknown): string {
  return err instanceof ConvexError ? String(err.data) : "Something went wrong";
}
