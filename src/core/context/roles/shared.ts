// What the role builders share (CAP-028; ADR-0008 "Builders", ADR-0032 decision 1):
// the lookups they get, the charter, the sections built from the book and the
// refusal of a subject. Like the rest of src/core/context this takes lookups, never
// a path to the book (ADR-0002 rule 2). Text from outside the code goes only
// through mdFence here, or through the escaped table a lookup gives.
import { mdFence } from "../../model/escape.js";
import type { Errors } from "../../result.js";
import type {
  BookInput,
  Built,
  PackInput,
  RecordKind,
  Section,
  SectionPart,
} from "../builders.js";

export type StoredText =
  | { state: "found"; name: string; text: string }
  | { state: "none" }
  /** The ledger is broken, so what is current is not known. */
  | { state: "broken" };

export type ReportKind = "strategy-digest" | "profile";

/** The reads a builder gets, bound to one book by src/core/packs/registry.ts. */
export interface PackReads {
  /** A kit file's text, from the kit the pack's `kit_version` names. */
  kit(path: string): Built<string>;
  /** The role file's `pack_budget_bytes`, from the same kit. */
  budget(role: string): Built<number>;
  /** The current report of `kind`, or the stored one called `name`. */
  report(kind: ReportKind, name?: string): Built<StoredText>;
  strategy(): Built<StoredText>;
  /** The stored text of policy version `id`. */
  policy(id: string): Built<string>;
  /** The open unknowns: how many, and the escaped `render unknowns` table. */
  unknowns(): Built<{ count: number; table: string }>;
  /** Both heads must exist: how many holdings have no value, and the prices selection id. */
  unvalued(asOf: string): Built<{ count: number; prices: string }>;
}

/** A part whose text is already built. */
export const textPart = (value: string): SectionPart => ({
  heads: [],
  render: () => ({ ok: true, value }),
});

/** The charter, in every role's pack. Required. */
export function charterSection(reads: PackReads): Built<Section> {
  const text = reads.kit("charter.md");
  if (!text.ok) return text;
  return {
    ok: true,
    value: {
      id: "charter",
      layer: "standing",
      heading: "Desk charter",
      parts: [textPart(mdFence(text.value, "md"))],
      required: true,
    },
  };
}

/** A non-required section, and the record kind `show` builds it again with. */
export interface BookSection {
  kind: RecordKind;
  /** The section as the pack lists it now, or null when the book has none. */
  current(input: BookInput): Built<Section | null>;
}

interface BookSectionSpec {
  /** Starts the kind's name, so two roles with one section do not share a kind. */
  prefix: string;
  name: string;
  id: string;
  layer: Section["layer"];
  heading: string;
  /** The form of the argument after `<kind>/`. */
  form: RegExp;
  /**
   * The parts for `arg`, or with none the current ones and their argument; null
   * when the book has none. The pack and `show` both build through this.
   */
  build(
    input: BookInput,
    arg?: string,
  ): Built<{ arg: string; parts: readonly SectionPart[] } | null>;
}

/**
 * The record kind is `<prefix>-<name>`, at most 32 characters. Every argument
 * starts with it, so no kind takes another kind's argument.
 */
export function bookSection(spec: BookSectionSpec): BookSection {
  const { id, layer, heading, form } = spec;
  const name = `${spec.prefix}-${spec.name}`;
  const start = `${name}/`;
  const build = (input: BookInput, arg?: string): Built<Section | null> => {
    const built = spec.build(input, arg);
    if (!built.ok || built.value === null) return built as Built<null>;
    const { parts } = built.value;
    return {
      ok: true,
      value: {
        id,
        layer,
        heading,
        parts,
        required: false,
        kind: name,
        arg: `${start}${built.value.arg}`,
      },
    };
  };
  return {
    kind: {
      name,
      validArg: (arg) =>
        arg.startsWith(start) && form.test(arg.slice(start.length)),
      section: (input, arg) => build(input, arg.slice(start.length)),
    },
    current: (input) => build(input),
  };
}

/** A section with one state at a time, whose argument is the word `current`. */
export const currentSection = (
  spec: Omit<BookSectionSpec, "form" | "build"> & {
    parts(input: BookInput): Built<readonly SectionPart[] | null>;
  },
): BookSection =>
  bookSection({
    ...spec,
    form: /^current$/,
    build: (input) => {
      const parts = spec.parts(input);
      if (!parts.ok) return parts;
      return {
        ok: true,
        value:
          parts.value === null ? null : { arg: "current", parts: parts.value },
      };
    },
  });

/** The text in a fence, or the fixed line that says why there is none. */
export function storedBody(stored: StoredText, what: string): string {
  switch (stored.state) {
    case "found":
      return mdFence(stored.text, "md");
    case "none":
      return `Not available: no ${what} yet.`;
    case "broken":
      return `Not available: the ledger is broken, so the current ${what} is not known.`;
  }
}

const REPORTS = {
  "strategy-digest": {
    name: "digest",
    id: "strategy-digest",
    heading: "Strategy digest",
    what: "strategy digest",
  },
  profile: {
    name: "profile",
    id: "owner-profile",
    heading: "Owner profile",
    what: "owner profile",
  },
} as const;

/** The current digest or profile. Its argument is the file's name, or `none`. */
export function reportSection(
  reads: PackReads,
  prefix: string,
  kind: ReportKind,
): BookSection {
  const { name, id, heading, what } = REPORTS[kind];
  return bookSection({
    prefix,
    name,
    id,
    heading,
    layer: "standing",
    form: /^(?:none|[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4,32})$/,
    build: (_input, arg) => {
      const read = reads.report(kind, arg === "none" ? undefined : arg);
      if (!read.ok) return read;
      const now = read.value.state === "found" ? read.value.name : "none";
      return {
        ok: true,
        value:
          arg !== undefined && arg !== now
            ? null
            : { arg: now, parts: [textPart(storedBody(read.value, what))] },
      };
    },
  });
}

/** For a role that takes no subject: its one refusal, or undefined. Never quotes the value. */
export function refuseSubjects(
  input: PackInput,
): { ok: false; errors: Errors } | undefined {
  if (input.subject.length === 0) return undefined;
  return {
    ok: false,
    errors: [
      {
        code: "FLAG_NOT_APPLICABLE",
        message: "this role's pack takes no --subject",
        field: "subject",
        hint: "run the command again without --subject",
      },
    ],
  };
}

/** Every section the book has now, in order, or the first refusal. */
export function listed(
  sections: readonly BookSection[],
  input: BookInput,
): Built<Section[]> {
  const found: Section[] = [];
  for (const s of sections) {
    const section = s.current(input);
    if (!section.ok) return section;
    if (section.value !== null) found.push(section.value);
  }
  return { ok: true, value: found };
}
