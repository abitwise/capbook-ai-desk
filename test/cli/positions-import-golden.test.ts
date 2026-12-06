// CAP-017 T8: golden dry-run output of `positions import` on the synthetic
// example book (CAP-014): a temporary book made by init, its master set from
// examples/book/instruments.yaml through `instruments set`, then
// examples/book/account-a.csv dry-run for DEMO-A-0001 at 2026-11-27, in --json
// and in text mode. The output equals the golden files under
// test/fixtures/positions/, and a second run is byte-identical (NFR-01).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { setInstruments } from "../../src/core/instruments/set.js";
import { HOST, makeBook, NOW } from "../helpers/book.js";
import { ioAt } from "../helpers/import-book.js";

const EXAMPLES = fileURLToPath(
  new URL("../../examples/book/", import.meta.url),
);
const golden = (name: string) =>
  readFileSync(
    new URL(`../fixtures/positions/${name}`, import.meta.url),
    "utf8",
  );

function exampleBook(): string {
  const root = makeBook();
  const r = setInstruments(
    root,
    "2026-11-27",
    {
      command: "instruments set",
      profile: "interactive",
      run: null,
      now: NOW,
      pid: process.pid,
      host: HOST,
    },
    { text: "approved" },
    "instruments.yaml",
    `${EXAMPLES}instruments.yaml`,
    { dryRun: false },
  );
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return root;
}

const argv = (root: string) => [
  "positions",
  "import",
  "account-a.csv",
  "--account",
  "DEMO-A-0001",
  "--as-of",
  "2026-11-27",
  "--dry-run",
  "--book",
  root,
];

describe("positions import golden dry run (examples/book)", () => {
  it.each([
    ["--json", "import-account-a.golden.json"],
    ["text", "import-account-a.golden.txt"],
  ])("%s output equals the golden file, twice", async (mode, name) => {
    const root = exampleBook();
    const args = mode === "--json" ? [...argv(root), "--json"] : argv(root);
    const first = await run(args, ioAt(EXAMPLES));
    expect(first.code).toBe(0);
    expect(first.stderr).toBe("");
    expect(first.stdout).toBe(golden(name));
    const second = await run(args, ioAt(EXAMPLES));
    expect(second.stdout).toBe(first.stdout);
  });
});
