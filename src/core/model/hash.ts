import { createHash } from "node:crypto";
import { canonicalJson } from "./canonical.js";

/**
 * SHA-256 as `sha256:<64 lowercase hex>`; a string is hashed as its UTF-8 bytes.
 * A string with a lone surrogate has no UTF-8 form (ADR-0002 rule 4) and throws,
 * instead of hashing a U+FFFD replacement that would collide.
 */
export function sha256(data: string | Uint8Array): string {
  if (typeof data === "string" && !data.isWellFormed()) {
    throw new TypeError("sha256: string is not well-formed (lone surrogate)");
  }
  return `sha256:${createHash("sha256").update(data).digest("hex")}`;
}

/** SHA-256 of the canonical JSON form of `value`. */
export function sha256Canonical(value: unknown): string {
  return sha256(canonicalJson(value));
}
