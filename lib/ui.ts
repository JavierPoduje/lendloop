import { ConvexError } from "convex/values";

// Rule errors from Convex are written for people; anything else gets a generic message.
export function errorMessage(err: unknown): string {
  return err instanceof ConvexError ? String(err.data) : "Something went wrong";
}
