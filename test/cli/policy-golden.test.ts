// CAP-010 T9: golden output of `policy show` on a book holding the synthetic
// valid.yaml (ADR-0002 rule 4 escaping, A2: the re-serialised policy). The JSON
// golden is stored formatted; stdout must equal its canonical form byte for byte.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { applyChanges } from "../../src/core/book/writer.js";
import { canonicalJson } from "../../src/core/model/canonical.js";
import { sha256 } from "../../src/core/model/hash.js";
import { HOST, makeBook, NOW, tempDir } from "../helpers/book.js";
import { fixture } from "../helpers/policy.js";

const MASTER = [
  {
    id: "ETF-WORLD",
    name: "World equity ETF",
    type: "etf",
    currency: "EUR",
    sleeve: "core-etf",
  },
  {
    id: "ETF-EM",
    name: "Emerging markets ETF",
    type: "etf",
    currency: "EUR",
    sleeve: "core-etf",
  },
  {
    id: "ETF-BOND",
    name: "Bond ETF",
    type: "etf",
    currency: "EUR",
    sleeve: "bonds",
  },
];

async function bookWithValid() {
  const root = makeBook();
  const bytes = new TextEncoder().encode(JSON.stringify(MASTER));
  const written = applyChanges(
    root,
    {
      command: "test instruments",
      profile: "interactive",
      run: null,
      now: NOW,
      pid: process.pid,
      host: HOST,
      approval: {
        input: { text: "yes" },
        items: () => [{ kind: "instruments", id: sha256(bytes) }],
      },
    },
    () => new Map([["instruments.yaml", bytes]]),
  );
  if (!written.ok) throw new Error(written.errors[0].code);
  const cwd = tempDir();
  writeFileSync(path.join(cwd, "valid.yaml"), fixture("valid.yaml"));
  const io: Io = {
    now: new Date(NOW),
    env: {},
    cwd,
    host: HOST,
    pid: process.pid,
  };
  const set = await run(
    ["policy", "set", "valid.yaml", "--approval", "yes", "--book", root],
    io,
  );
  if (set.code !== 0) throw new Error(set.stderr);
  return { root, io };
}

describe("policy show golden output (T9)", () => {
  it("text mode equals show.golden.txt, with an empty stderr", async () => {
    const { root, io } = await bookWithValid();
    const r = await run(["policy", "show", "--book", root], io);
    expect(r.code).toBe(0);
    expect(r.stdout).toBe(fixture("show.golden.txt"));
    expect(r.stderr).toBe("");
  });

  it("--json equals the canonical form of show.golden.json", async () => {
    const { root, io } = await bookWithValid();
    const r = await run(["policy", "show", "--book", root, "--json"], io);
    expect(r.code).toBe(0);
    expect(r.stdout).toBe(
      `${canonicalJson(JSON.parse(fixture("show.golden.json")))}\n`,
    );
  });
});
