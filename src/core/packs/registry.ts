// The registered pack builders (CAP-026; ADR-0008 "Builders"). A role's builder in
// src/core/context takes data or lookups, so its entry here binds it to a book:
// given the book root, it passes in the reads (ADR-0002 rule 2, gf-arch40).
import { kitInvalid, type KitRead } from "../adapters/command.js";
import { roleBudget } from "../adapters/kit.js";
import { bookKit, bookKitInvalid } from "../book/kit-copy.js";
import { bookTexts } from "../book/texts.js";
import { readUnknowns } from "../book/unknowns.js";
import { decodeUtf8, readHeads, readVersion } from "../book/versions.js";
import type { Built, Heads, PackBuilder } from "../context/builders.js";
import { deskLead } from "../context/roles/desk-lead.js";
import type { PackReads } from "../context/roles/shared.js";
import { strategist } from "../context/roles/strategist.js";
import { readStoredPolicy } from "../policy/schema.js";
import { unknownsBody } from "../render/blocks.js";
import { unvaluedRead } from "../render/command.js";

export type BookBuilder = (root: string) => PackBuilder;

/** The shipped builders; `kit` reads the packaged kit. CAP-027 and CAP-029 add theirs. */
export const packBuilders = (kit: () => KitRead): readonly BookBuilder[] =>
  [deskLead, strategist].map((role) => (root) => role(packReads(root, kit)));

/** `f` with its result kept per argument, so a command reads each thing once. */
function kept<V>(f: (key: string) => V): (key: string) => V {
  const seen = new Map<string, V>();
  return (key) => {
    const had = seen.get(key);
    if (had !== undefined) return had;
    const value = f(key);
    seen.set(key, value);
    return value;
  };
}

/** The reads of one command on the book at `root`. Nothing is read until one is called. */
function packReads(root: string, kit: () => KitRead): PackReads {
  // One source per command, never mixed: the book's copy of the kit when its
  // install record names a version, as the pack's `kit_version` does; else the
  // packaged kit.
  const bookCopy = kept(() => bookKit(root));
  const packaged = kept(kit);
  const kitText = kept((path): Built<string> => {
    const copy = bookCopy("");
    if (copy !== null) return copy(path);
    const read = packaged("");
    if (!read.ok) return { ok: false, errors: kitInvalid(read.file, null) };
    const value = read.kit.get(path);
    return value === undefined
      ? { ok: false, errors: kitInvalid(path, null) }
      : { ok: true, value };
  });
  const texts = bookTexts(root);
  const unknowns = kept((): ReturnType<PackReads["unknowns"]> => {
    const read = readUnknowns(root);
    if (!read.ok) return read;
    const { length: count } = read.unknowns;
    return { ok: true, value: { count, table: unknownsBody(read.unknowns) } };
  });
  return {
    kit: kitText,
    budget: kept((role): Built<number> => {
      const file = `roles/${role}.md`;
      const text = kitText(file);
      if (!text.ok) return text;
      const read = roleBudget(new Map([[file, text.value]]), role);
      if (read.ok) return { ok: true, value: read.budget };
      return {
        ok: false,
        errors:
          bookCopy("") === null
            ? kitInvalid(read.file, read.key)
            : bookKitInvalid(read.file),
      };
    }),
    report: (kind, name) => texts.report(kind, name),
    strategy: () => texts.strategy(),
    policy: (id) => {
      const read = readVersion(root, "policy", id, "policy");
      if (!read.ok) return read;
      const stored = readStoredPolicy(read.bytes, read.file);
      if (!stored.ok) return { ok: false, errors: [stored.error] };
      // readStoredPolicy has decoded these bytes, so they are UTF-8.
      return { ok: true, value: decodeUtf8(read.bytes) as string };
    },
    unknowns: () => unknowns(""),
    // Only the count and the id are kept, not the figures (NFR-15).
    unvalued: kept((asOf): ReturnType<PackReads["unvalued"]> => {
      const read = unvaluedRead(root, asOf);
      if (!read.ok) return read;
      const { unvalued: count, inputs } = read;
      return { ok: true, value: { count, prices: inputs.prices } };
    }),
  };
}

/** The book's heads, as the pack engine takes them. */
export function headsOf(root: string): Built<Heads> {
  const read = readHeads(root);
  return read.ok
    ? { ok: true, value: { policy: read.policy, positions: read.positions } }
    : read;
}
