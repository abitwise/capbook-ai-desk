// CAP-026: test pack builders and record kinds, injected where the real registry
// is empty, and `run()` with them. Synthetic data only.
import { readFileSync } from "node:fs";
import path from "node:path";
import { contextCommand, showCommand } from "../../src/cli/commands.js";
import { run } from "../../src/cli/main.js";
import type {
  Heads,
  PackBuilder,
  PackInput,
  Section,
  SectionPart,
} from "../../src/core/context/builders.js";
import { mdFence, mdInline } from "../../src/core/model/escape.js";
import type { BookBuilder } from "../../src/core/packs/registry.js";
import type { RunOptions } from "../../src/core/run/commands.js";
import { io, type Envelope } from "./run-book.js";

export const ROLE = "test-analyst";

/** A part with a fixed or lazily read text. */
export const part = (
  text: string | (() => string),
  heads: readonly (keyof Heads)[] = [],
): SectionPart => ({
  heads,
  render: () => ({
    ok: true,
    value: typeof text === "string" ? text : text(),
  }),
});

/** A required section. */
export const req = (id: string, ...parts: SectionPart[]): Section => ({
  id,
  layer: "task",
  heading: `Heading ${id}`,
  parts,
  required: true,
});

/** A non-required section of kind `kind`, whose argument is its own id. */
export const opt = (
  id: string,
  parts: SectionPart[],
  kind = "part",
): Section => ({
  id,
  layer: "situation",
  heading: `Heading ${id}`,
  parts,
  required: false,
  kind,
  arg: id,
});

export interface BuilderSpec {
  sections: (input: PackInput) => Section[];
  budgetBytes?: number;
  role?: string;
  workflows?: string[];
  kind?: string;
}

/** A builder with one record kind, which finds its section by id. */
export function builderOf(spec: BuilderSpec): PackBuilder {
  const { sections, kind = "part" } = spec;
  return {
    role: spec.role ?? ROLE,
    workflows: spec.workflows ?? ["status"],
    budgetBytes: spec.budgetBytes ?? 8192,
    kinds: [
      {
        name: kind,
        validArg: (arg) => /^[a-z][a-z0-9-]*$/.test(arg),
        section: (input, arg) => ({
          ok: true,
          value:
            sections({ ...input, workflow: "status", subject: [] }).find(
              (s) => !s.required && s.arg === arg,
            ) ?? null,
        }),
      },
    ],
    prices: () => ({ ok: true, value: null }),
    sections: (input) => ({ ok: true, value: sections(input) }),
  };
}

/** Renders its subject list, so two subjects give two packs. */
export const subjectBuilder = builderOf({
  sections: ({ subject }) => [
    req(
      "subjects",
      part(`Subjects:\n${subject.map((s) => `- ${mdInline(s)}\n`).join("")}`),
    ),
  ],
});

/**
 * Embeds the book's `strategy.md` in a non-required section, `strategy`, under a
 * budget that skips it when the text is long.
 */
export const strategyBuilder: BookBuilder = (root) =>
  builderOf({
    budgetBytes: 2048,
    sections: () => [
      req("task", part("The task.")),
      opt("strategy", [
        part(() =>
          mdFence(readFileSync(path.join(root, "strategy.md"), "utf8"), "md"),
        ),
      ]),
    ],
  });

/** `capdesk <argv> --book <root>` with `context` and `show` on `builders`. */
export const runWith = (
  builders: readonly (PackBuilder | BookBuilder)[],
  root: string,
  argv: readonly string[],
  opts: RunOptions = {},
) => {
  const bound = builders.map((b) => (typeof b === "function" ? b : () => b));
  return run([...argv, "--book", root], io, [
    contextCommand(bound, opts),
    showCommand(bound),
  ]);
};

/** The same with `--json`, the envelope parsed. */
export async function jsonWith(
  builders: readonly (PackBuilder | BookBuilder)[],
  root: string,
  argv: readonly string[],
  opts: RunOptions = {},
) {
  const r = await runWith(builders, root, [...argv, "--json"], opts);
  return { ...r, body: JSON.parse(r.stdout) as Envelope };
}

/** The lines of `pack` outside code fences. */
export function unfenced(pack: string): string[] {
  let fence = "";
  return pack.split("\n").filter((line) => {
    const ticks = /^`{3,}/.exec(line)?.[0] ?? "";
    if (fence === "") {
      fence = ticks;
      return ticks === "";
    }
    if (line === fence) fence = "";
    return false;
  });
}
