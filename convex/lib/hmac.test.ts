import { describe, expect, it } from "vitest";
import { sign, verifySignature } from "./hmac";

const TS = "1700000000";
const NOW = 1700000000;
const KNOWN = "c6ef4734033cee2367414a0939385eca0397754aa7a59716da7463a9298b5146";

describe("hmac", () => {
  it("matches the known vector for secret k, ts 1700000000, payload {}", async () => {
    expect(await sign("k", TS, "{}")).toBe(KNOWN);
  });

  it("accepts a correct signature inside the window", async () => {
    const signature = await sign("k", TS, "{}");
    expect(await verifySignature({ secret: "k", ts: TS, signature, payload: "{}", nowSec: NOW })).toBe(true);
  });

  it("rejects a tampered payload", async () => {
    expect(await verifySignature({ secret: "k", ts: TS, signature: KNOWN, payload: "{\"a\":1}", nowSec: NOW })).toBe(false);
  });

  it("rejects a timestamp 301 s old", async () => {
    expect(await verifySignature({ secret: "k", ts: TS, signature: KNOWN, payload: "{}", nowSec: NOW + 301 })).toBe(false);
  });

  it("rejects a timestamp 301 s in the future", async () => {
    expect(await verifySignature({ secret: "k", ts: TS, signature: KNOWN, payload: "{}", nowSec: NOW - 301 })).toBe(false);
  });

  it("rejects the wrong secret", async () => {
    expect(await verifySignature({ secret: "other", ts: TS, signature: KNOWN, payload: "{}", nowSec: NOW })).toBe(false);
  });
});
