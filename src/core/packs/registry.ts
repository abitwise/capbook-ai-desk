// The registered pack builders (CAP-026; ADR-0008 "Builders"). A role's builder in
// src/core/context takes data or lookups, so its entry here binds it to a book:
// given the book root, it passes in the reads (ADR-0002 rule 2, gf-arch40).
import { readHeads } from "../book/versions.js";
import type { Built, Heads, PackBuilder } from "../context/builders.js";

export type BookBuilder = (root: string) => PackBuilder;

/** CAP-027, CAP-028 and CAP-029 add theirs here. */
export const BUILDERS: readonly BookBuilder[] = [];

/** The book's heads, as the pack engine takes them. */
export function headsOf(root: string): Built<Heads> {
  const read = readHeads(root);
  return read.ok
    ? { ok: true, value: { policy: read.policy, positions: read.positions } }
    : read;
}
