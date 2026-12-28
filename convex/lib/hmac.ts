export const HEADER_TS = "X-LendLoop-Timestamp";
export const HEADER_SIG = "X-LendLoop-Signature";
export const MAX_SKEW_SEC = 300;

export async function sign(secret: string, ts: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${ts}.${payload}`));
  return Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function verifySignature(args: {
  secret: string;
  ts: string | null;
  signature: string | null;
  payload: string;
  nowSec: number;
}): Promise<boolean> {
  const { secret, ts, signature, payload, nowSec } = args;
  if (ts === null || signature === null) return false;
  if (!/^\d+$/.test(ts)) return false;
  if (Math.abs(nowSec - Number(ts)) > MAX_SKEW_SEC) return false;
  const expected = new TextEncoder().encode(await sign(secret, ts, payload));
  const given = new TextEncoder().encode(signature);
  if (expected.length !== given.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected[i] ^ given[i];
  return diff === 0;
}
