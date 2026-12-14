// CAP-086 T7 criterion 12 (ADR-0011 gf-arch58 "Remedy hints", gf-arch67): the
// prices class shape moves to the adoptable hints, T2 for FILE_UNTRACKED and G2
// for FILE_MODIFIED, through doctor and a guarded write; names outside the
// shape and the mappings shape keep T1 and T4. Plus the T6 docs checks of
// docs/commands.md. In-process through run(). Synthetic temp books by init.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { adoptClass } from "../../src/core/book/adopt.js";
import { PRICES_ROWS } from "../../src/core/book/adopt-prices.js";
import { modifiedHint, untrackedHint } from "../../src/core/book/scan.js";
import { makeBook, snapshot } from "../helpers/book.js";
import {
  doctorRun,
  guardedWrite,
  T1,
  T2,
  T3 as G2,
  T4,
  T7,
} from "../helpers/cap097.js";
import { testWrite } from "../helpers/doctor.js";

const UNTRACKED = "the entry is not in the ledger";
const DIFFERS = "the file differs from its ledger entry";

function put(root: string, rel: string, content: string): void {
  mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  writeFileSync(path.join(root, rel), content);
}

describe("criterion 12: the prices class gets the adoptable hints", () => {
  it("doctor and a guarded write: T2 for the two dated untracked paths, T1 for prices/notes.yaml, G2 for the edited dated file", async () => {
    const root = makeBook();
    testWrite(root, { "prices/2026-11-27.yaml": "closes: []\nfx: []\n" });
    put(root, "prices/2026-11-27.yaml", "edited: by hand\n");
    put(root, "prices/2026-11-28.yaml", "closes: []\nfx: []\n");
    put(root, "prices/2026-02-30.yaml", "closes: []\nfx: []\n");
    put(root, "prices/notes.yaml", "x: 1\n");
    const want = [
      {
        code: "FILE_UNTRACKED",
        message: UNTRACKED,
        file: "prices/2026-02-30.yaml",
        hint: T2,
      },
      {
        code: "FILE_MODIFIED",
        message: DIFFERS,
        file: "prices/2026-11-27.yaml",
        hint: G2,
      },
      {
        code: "FILE_UNTRACKED",
        message: UNTRACKED,
        file: "prices/2026-11-28.yaml",
        hint: T2,
      },
      {
        code: "FILE_UNTRACKED",
        message: UNTRACKED,
        file: "prices/notes.yaml",
        hint: T1,
      },
    ];
    const doc = await doctorRun(root);
    expect(doc.code).toBe(2);
    expect(doc.body.errors).toEqual(want);
    const before = snapshot(root);
    const write = await guardedWrite(root);
    expect(write.code).toBe(2);
    expect(write.body.errors).toEqual(want);
    expect(snapshot(root)).toEqual(before);
  });

  it("a ledgered prices/notes.yaml edited by hand keeps T4; an untracked or edited mapping file keeps T1 or T4", async () => {
    const root = makeBook();
    testWrite(root, {
      "prices/notes.yaml": "x: 1\n",
      "imports/mappings/broker-b.yaml": "entries: []\n",
    });
    put(root, "prices/notes.yaml", "x: 2\n");
    put(root, "imports/mappings/broker-b.yaml", "entries: [1]\n");
    put(root, "imports/mappings/broker-a.yaml", "entries: []\n");
    const hints: Record<string, string | undefined> = Object.fromEntries(
      (await doctorRun(root)).body.errors.map(
        (e): [string, string | undefined] => [e.file ?? "", e.hint],
      ),
    );
    expect(hints).toEqual({
      "imports/mappings/broker-a.yaml": T1,
      "imports/mappings/broker-b.yaml": T4,
      "prices/notes.yaml": T4,
    });
  });

  it("doctor's hint choice uses the one class-shape definition adopt uses", () => {
    for (const p of [
      "prices/2026-11-28.yaml",
      "prices/2026-02-30.yaml",
      "prices/9999-99-99.yaml",
      "prices/notes.yaml",
      "prices/2026-11-28.yml",
      "prices/sub/2026-11-28.yaml",
      "imports/mappings/a.yaml",
    ]) {
      const prices = adoptClass(p) === "prices";
      expect(untrackedHint(p) === T2, p).toBe(prices);
      expect(modifiedHint(p) === G2, p).toBe(prices);
    }
    const scan = readFileSync(
      path.join(import.meta.dirname, "../../src/core/book/scan.ts"),
      "utf8",
    );
    expect(scan).not.toMatch(/prices\\\/|"prices\//);
  });
});

describe("T6: docs/commands.md", () => {
  const docs = readFileSync(
    path.join(import.meta.dirname, "../../docs/commands.md"),
    "utf8",
  );
  const lines = docs.split("\n");
  const PRICES = "`prices/<YYYY-MM-DD>.yaml`";

  it("the doctor hint list names the prices class under G2 and T2", () => {
    const modified = lines.filter((l) => l.startsWith("- `FILE_MODIFIED`"));
    expect(modified).toHaveLength(1);
    const line = modified[0] ?? "";
    const at = line.indexOf(PRICES);
    expect(at).toBeGreaterThan(line.indexOf(`\`${G2}\``));
    expect(at).toBeLessThan(line.indexOf(`\`${T7}\``));
    const t2 = lines.filter((l) => l.endsWith(`\`${T2}\`;`));
    expect(t2).toHaveLength(1);
    expect(t2[0]).toContain("`strategy.md`");
    expect(t2[0]).toContain(PRICES);
  });

  it("the ledger adopt section holds each prices row, PRICE_CONFLICT and the class fault hint", () => {
    const start = docs.indexOf("### `ledger adopt <path>...`");
    const end = docs.indexOf("\n### ", start + 1);
    const section = docs.slice(start, end);
    const rows = section.split("\n").filter((l) => l.startsWith("| "));
    for (const r of [
      PRICES_ROWS.notRegular,
      PRICES_ROWS.tooLarge(16777216),
      PRICES_ROWS.notRecorded,
      PRICES_ROWS.conflict,
    ]) {
      const line = rows.find((l) => l.includes(`| \`${r.message}\``));
      expect(line, r.message).toBeDefined();
      expect(line).toContain(`| \`${r.hint}\``);
    }
    expect(
      rows.find((l) => l.includes(`| \`${PRICES_ROWS.conflict.message}\``)),
    ).toContain("| `PRICE_CONFLICT`");
    expect(section).toContain(`\`${PRICES_ROWS.faultHint}\``);
    expect(section).not.toContain(
      "adopting prices and mapping files is not supported in this version",
    );
    expect(section).not.toContain("--correct");
  });

  it.each([
    "CURRENCY_MISMATCH",
    "INSTRUMENT_UNKNOWN",
    "PRICE_CONFLICT",
    "VALUE_INVALID",
    "VALUE_MISSING",
    "YAML_MALFORMED",
  ])("the %s codes row names ledger adopt", (code) => {
    const row = lines.filter((l) => l.startsWith(`| \`${code}\` `));
    expect(row).toHaveLength(1);
    expect(row[0]?.split("|")[4]).toContain("`ledger adopt`");
  });
});
