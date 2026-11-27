import { createHash } from "node:crypto";
import { canonicalJson } from "./canonical.js";

/** SHA-256 as `sha256:<64 lowercase hex>`; a string is hashed as its UTF-8 bytes. */
export function sha256(data: string | Uint8Array): string {
  return `sha256:${createHash("sha256").update(data).digest("hex")}`;
}

/** SHA-256 of the canonical JSON form of `value`. */
export function sha256Canonical(value: unknown): string {
  return sha256(canonicalJson(value));
}
