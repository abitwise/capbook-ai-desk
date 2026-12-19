// CAP-028: books and kits for the Desk Lead and Strategist pack tests. Every book
// file goes through a core writer, so the out-of-band scan is clean. Synthetic data
// only: the digest and the profile are invented for these tests.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect } from "vitest";
import {
  adapterGenerate,
  readKit,
  type KitRead,
} from "../../src/core/adapters/command.js";
import { storedUnknown, type Unknown } from "../../src/core/book/unknowns.js";
import { stringifyBook } from "../../src/core/model/yaml.js";
import { packBuilders } from "../../src/core/packs/registry.js";
import { HOST, NOW } from "./book.js";
import { AS_OF, exampleBook } from "./compute-book.js";
import { jsonWith, unfenced } from "./context-builders.js";
import { testWrite } from "./doctor.js";
import { runJson } from "./run-book.js";

const REPO = fileURLToPath(new URL("../../", import.meta.url));
const repoText = (rel: string) => readFileSync(path.join(REPO, rel), "utf8");

export const CHARTER = repoText("kit/charter.md");
export const PRESET_STRATEGY = repoText("kit/presets/passive-core/strategy.md");
export const PRESET_POLICY = repoText("kit/presets/passive-core/policy.yaml");

export const DIGEST_FILE = "reports/strategy-digest/2026-11-27-0001.md";
export const PROFILE_FILE = "reports/profile/2026-11-27-0001.md";
export const DIGEST = `---
"kind": "strategy-digest"
"as_of": "2026-11-27"
---

# Strategy digest

- The portfolio is a passive core of broad index funds, measured in euros.
- Targets: 60% global equity, 10% emerging markets, 25% euro bonds, 5% cash.
- The cash reserve is permanent and is never invested.
- A sleeve is out of balance past 5 percentage points or a quarter of its target.
`;
export const PROFILE = `---
"kind": "profile"
"as_of": "2026-11-27"
---

# Owner profile

- Prefers a short answer first, then the evidence.
- Reviews the portfolio once a month and trades rarely.
`;

/** The CAP-014 example book after setup: strategy, digest and profile stored. */
export function setUpBook(): string {
  const root = exampleBook();
  testWrite(root, {
    "strategy.md": PRESET_STRATEGY,
    [DIGEST_FILE]: DIGEST,
    [PROFILE_FILE]: PROFILE,
  });
  return root;
}

/** `n` open unknowns, in id order. */
export const unknownsOf = (n: number): Unknown[] =>
  Array.from({ length: n }, (_, i) => ({
    id: String(i + 1).padStart(16, "0"),
    subject: `instrument:EQ-${i + 1}`,
    field: "sleeve",
    reason: "not in the instrument entry",
    raised_in: "instruments set",
    first_seen: 2,
  }));

export const putUnknowns = (root: string, list: readonly Unknown[]): void => {
  testWrite(root, { "unknowns.yaml": stringifyBook(list.map(storedUnknown)) });
};

/** The arguments of `context` for one of the two roles. */
export const contextArgs = (role: string, workflow = "setup") => [
  ...["context", role, "--workflow", workflow, "--as-of", AS_OF],
];

/** The pack the shipped command prints; asserts exit 0. */
export async function packOf(
  root: string,
  role: string,
  workflow?: string,
): Promise<string> {
  const r = await runJson(root, ...contextArgs(role, workflow));
  expect(r.body.errors).toEqual([]);
  expect(r.code).toBe(0);
  return String(r.body.data.pack);
}

const shipped = readKit(path.join(REPO, "kit"));
if (!shipped.ok) throw new Error("the shipped kit is not readable");
const KIT = shipped.kit;

/** The shipped kit with `changes` put over it; null leaves a file out. */
export function kitWith(changes: Record<string, string | null>): KitRead {
  const kit = new Map(KIT);
  for (const [p, text] of Object.entries(changes)) {
    if (text === null) kit.delete(p);
    else kit.set(p, text);
  }
  return { ok: true, kit };
}

/** The shipped role file of `role` with another budget. */
export function roleFile(role: string, budget: number): string {
  const was = repoText(`kit/roles/${role}.md`);
  const now = was.replace(
    /^pack_budget_bytes: \d+$/m,
    `pack_budget_bytes: ${budget}`,
  );
  if (now === was) throw new Error("roleFile: the budget did not change");
  return now;
}

/** `context` or `show` with the shipped builders on the packaged kit `kit`. */
export const jsonOnKit = (
  kit: KitRead,
  root: string,
  argv: readonly string[],
) =>
  jsonWith(
    packBuilders(() => kit),
    root,
    argv,
  );

/** Writes the adapter of `kit` into the book, as capdesk version `version` would. */
export function generateFrom(
  root: string,
  kit: KitRead,
  version = "0.0.1",
): void {
  const r = adapterGenerate(
    root,
    AS_OF,
    {
      command: "adapter generate",
      profile: "interactive",
      now: NOW,
      pid: process.pid,
      host: HOST,
    },
    { harness: "claude-code", coreVersion: version, kit: () => kit },
  );
  expect(r.errors).toEqual([]);
}

/** The bytes of each section of `pack`, by id: marker line to the next marker or the list. */
export function sectionsOf(pack: string): Map<string, string> {
  const marks = [
    ...pack.matchAll(
      /^<!-- capdesk:section id=([a-z0-9-]+) layer=[a-z]+ -->$/gm,
    ),
  ];
  const end = pack.lastIndexOf("\n## Omitted\n") + 1;
  return new Map(
    marks.map((m, i) => [
      String(m[1]),
      pack.slice(m.index, marks[i + 1]?.index ?? end),
    ]),
  );
}

/** Each record under `## Omitted`, by section id. */
export function recordsOf(pack: string): Map<string, string> {
  const list = pack.slice(pack.lastIndexOf("\n## Omitted\n"));
  return new Map(
    [
      ...list.matchAll(
        /^- ([a-z0-9-]+) \(\d+ bytes\): `capdesk show '([^']+)'/gm,
      ),
    ].map((m) => [String(m[1]), String(m[2])]),
  );
}

const { version } = JSON.parse(repoText("package.json")) as { version: string };

/** A golden pack, with the package's own version in `core_version`. */
export const goldenPack = (name: string): string =>
  repoText(`test/fixtures/context/${name}.golden.md`).replace(
    /^"core_version": "0\.0\.0"$/m,
    `"core_version": "${version}"`,
  );

/**
 * Criterion 8: no list item outside a fence starts with a value; the code's own
 * label stands first. A pack's only such items are the `## Omitted` lines.
 */
export function assertLabelled(pack: string): void {
  for (const line of unfenced(pack).filter((l) => l.startsWith("- "))) {
    expect(line).toMatch(/^- [a-z][a-z0-9-]* \(\d+ bytes\): `capdesk show '/);
  }
}

/** `run start --workflow <w>` at AS_OF; the new run's id. */
export async function openRun(root: string, workflow: string): Promise<string> {
  const r = await runJson(
    root,
    ...["run", "start", "--workflow", workflow, "--as-of", AS_OF],
    ...["--dispatch", "role-load"],
  );
  expect(r.body.errors).toEqual([]);
  return String(r.body.data.run);
}

/**
 * The pack of `role` at the budget its required sections alone need, so every other
 * section is under `## Omitted`. The exact size is the refusal's own figure.
 */
export async function tightPack(root: string, role: string) {
  const at = (budget: number) =>
    jsonOnKit(
      kitWith({ [`roles/${role}.md`]: roleFile(role, budget) }),
      root,
      contextArgs(role),
    );
  const refused = await at(3000);
  expect(refused.body.errors.map((e) => e.code)).toEqual([
    "PACK_REQUIRED_OVER_BUDGET",
  ]);
  const budget = Number(refused.body.data.required_bytes);
  const { body } = await at(budget);
  expect(body.errors).toEqual([]);
  return { budget, pack: String(body.data.pack), omitted: body.data.omitted };
}
