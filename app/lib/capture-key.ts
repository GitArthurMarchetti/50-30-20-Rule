import { createHash, randomBytes } from "node:crypto";

/** The key is random and long, so a plain hash is enough to store it safely. */
export function hashCaptureKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

export function createCaptureKey(): { key: string; hash: string } {
  const key = `gr_${randomBytes(24).toString("base64url")}`;
  return { key, hash: hashCaptureKey(key) };
}

/** The hash of the key in the Authorization header, or null when there is none. */
export function readCaptureKey(request: Request): string | null {
  const key = request.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  return key ? hashCaptureKey(key) : null;
}
