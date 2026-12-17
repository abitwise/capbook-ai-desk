// What a context pack is built from (CAP-026; ADR-0008 "Builders", ADR-0026
// gf-arch8, ADR-0032 decision 1): one builder per role, code and not
// configuration, with the record kinds its non-required sections use. The engine
// (pack.ts) writes the front matter, the section markers and `## Omitted`; a
// builder gives section bodies, in which text from outside the code goes only
// through mdInline and mdFence (ADR-0002 rule 4). This folder receives data or a
// lookup function, never a path (ADR-0002 rule 2); src/core/packs reads the book.
import type { Errors } from "../result.js";

/** A value, or the refusal that stopped it: its errors and the command's `data`. */
export type Built<T> =
  | { ok: true; value: T }
  | { ok: false; errors: Errors; data?: Record<string, unknown> };

/** The book's head ids; null when there is no version yet. */
export interface Heads {
  policy: string | null;
  positions: string | null;
}

/** What a section is a function of, when `show` builds it again from a record. */
export interface BookInput {
  asOf: string;
  heads: Heads;
}

/** What a builder gets: the subject list is sorted, with no repeats (ADR-0032 decision 5). */
export interface PackInput extends BookInput {
  workflow: string;
  subject: readonly string[];
}

/**
 * One piece of a section's body. When a head it needs is missing, the engine
 * writes the fixed "Not available" lines in its place and does not call `render`.
 */
export interface SectionPart {
  heads: readonly (keyof Heads)[];
  render(): Built<string>;
}

interface SectionBase {
  id: string;
  layer: "standing" | "situation" | "memory" | "task";
  heading: string;
  parts: readonly SectionPart[];
}

/** A non-required section carries its record address, so `show` can build it again. */
export type Section = SectionBase &
  ({ required: true } | { required: false; kind: string; arg: string });

/** A record kind: `<kind>:<arg>@<hash16>` (ADR-0032 decision 1). */
export interface RecordKind {
  /** Unique across all registered builders. */
  name: string;
  /** The kind's own argument form, checked before any path is built from `arg`. */
  validArg(arg: string): boolean;
  /** The section the pack build makes for `arg`, or null when the book has none. */
  section(input: BookInput, arg: string): Built<Section | null>;
}

export interface PackBuilder {
  role: string;
  /** The workflows it serves, as PACK_UNDEFINED lists them. */
  workflows: readonly string[];
  budgetBytes: number;
  kinds: readonly RecordKind[];
  /** The front matter's `prices`: the selection id, or null. */
  prices(input: PackInput): Built<string | null>;
  /**
   * The sections of `input.workflow`, in pack order. The required ones are placed
   * first; the others are tried in this order (ADR-0008 fill steps 3 to 5).
   */
  sections(input: PackInput): Built<readonly Section[]>;
}
