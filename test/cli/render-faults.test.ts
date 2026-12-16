// CAP-030 T8: `render` read faults and warnings through run(). Criterion 13
// (ADR-0026 gf-arch22, ADR-0017 decision 14, NFR-10: one fault, book unchanged),
// criterion 19 (ADR-0033 decision 2 (c): warnings per kind) and the CLI half of
// criterion 14 (the unknowns= ref). Synthetic ids and values only.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { HOST, NOW, snapshot } from "../helpers/book.js";
import {
  AS_OF,
  before,
  cashRow,
  close,
  computeBook,
  exampleBook,
  inst,
  policyOf,
  pos,
  putPrices,
} from "../helpers/compute-book.js";
import { testWrite } from "../helpers/doctor.js";

const io: Io = {
  now: new Date(NOW),
  env: {},
  cwd: "/",
  host: HOST,
  pid: process.pid,
};

interface Problem {
  code: string;
  message: string;
  file?: string;
}
interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: Problem[];
  warnings: Problem[];
}

const KINDS = [
  "weights",
  "drift",
  "cash-buckets",
  "caps",
  "concentration",
  "coverage",
  "unknowns",
];

async function json(root: string, ...argv: string[]) {
  const r = await run(
    [...argv, "--book", root, "--as-of", AS_OF, "--json"],
    io,
  );
  return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
}

/** A render with the book compared before and after (NFR-10). */
async function unchanged(root: string, kind: string) {
  const before = snapshot(root);
  const r = await json(root, "render", kind);
  expect(snapshot(root)).toEqual(before);
  return r;
}

const errorCodes = (b: Envelope) => b.errors.map((e) => e.code);

describe("criterion 13: read faults give exactly one error and change no byte", () => {
  it("one changed byte in the position head's version file: 1 FILE_MODIFIED", async () => {
    const root = exampleBook();
    const [file] = readdirSync(path.join(root, "positions"));
    const abs = path.join(root, "positions", file as string);
    const bytes = readFileSync(abs);
    bytes.writeUInt8(bytes.readUInt8(bytes.length - 2) ^ 1, bytes.length - 2);
    writeFileSync(abs, bytes);
    const { code, body } = await unchanged(root, "weights");
    expect(code).toBe(2);
    expect(errorCodes(body)).toEqual(["FILE_MODIFIED"]);
    expect(body.errors[0]?.file).toBe(`positions/${file as string}`);
  }, 20_000);

  it("that file removed: 1 FILE_MISSING", async () => {
    const root = exampleBook();
    const [file] = readdirSync(path.join(root, "positions"));
    rmSync(path.join(root, "positions", file as string));
    const { code, body } = await unchanged(root, "weights");
    expect(code).toBe(2);
    expect(errorCodes(body)).toEqual(["FILE_MISSING"]);
    // As compute: the failing read's data.missing, and no block.
    expect(Object.keys(body.data)).toEqual(["missing"]);
  }, 20_000);

  it("a damaged prices file before the as-of: 1 FILE_MODIFIED; after the as-of: exit 0", async () => {
    const root = exampleBook();
    const early = `prices/${before(3)}.yaml`;
    putPrices(root, before(3), {
      closes: [close("EQ-WORLD-A", "1.00")],
      fx: [],
    });
    writeFileSync(path.join(root, early), "closes: [\n");
    const bad = await unchanged(root, "weights");
    expect(bad.code).toBe(2);
    expect(errorCodes(bad.body)).toEqual(["FILE_MODIFIED"]);
    expect(bad.body.errors[0]?.file).toBe(early);

    const later = exampleBook();
    putPrices(later, "2026-11-30", {
      closes: [close("EQ-WORLD-A", "1.00")],
      fx: [],
    });
    writeFileSync(path.join(later, "prices/2026-11-30.yaml"), "closes: [\n");
    const ok = await unchanged(later, "weights");
    expect(ok.code).toBe(0);
    expect(ok.body.errors).toEqual([]);
  }, 30_000);

  it("render unknowns on a damaged unknowns.yaml: 1 FILE_MODIFIED", async () => {
    const root = exampleBook();
    writeFileSync(path.join(root, "unknowns.yaml"), "- id: [\n");
    const { code, body } = await unchanged(root, "unknowns");
    expect(code).toBe(2);
    expect(errorCodes(body)).toEqual(["FILE_MODIFIED"]);
    expect(body.errors[0]?.file).toBe("unknowns.yaml");
    expect(body.data).toEqual({});
  }, 20_000);
});

describe("criterion 19: warnings go with the kinds they concern", () => {
  it("excess_must_be_labelled true: EXCESS_LABELS_UNAVAILABLE on cash-buckets only", async () => {
    const root = computeBook({
      instruments: [inst("EQ", "equity")],
      positions: [pos("EQ", "1")],
      cash: [cashRow("100.00")],
      policy: policyOf([["equity", 1]], { excess: true }),
      prices: { [before(1)]: { closes: [close("EQ", "900.00")], fx: [] } },
    });
    for (const kind of KINDS) {
      const { code, body } = await json(root, "render", kind);
      expect(code, kind).toBe(0);
      expect({ kind, codes: body.warnings.map((w) => w.code) }).toEqual({
        kind,
        codes: kind === "cash-buckets" ? ["EXCESS_LABELS_UNAVAILABLE"] : [],
      });
    }
  }, 30_000);

  it("an out-of-band edit: every kind's warnings start with compute's OUT_OF_BAND_PENDING warnings", async () => {
    const root = exampleBook();
    testWrite(root, { "strategy.md": "# strategy\n" });
    writeFileSync(path.join(root, "strategy.md"), "# edited by hand\n");
    const oob = (b: Envelope) =>
      b.warnings.filter((w) => w.code === "OUT_OF_BAND_PENDING");
    const compute = await json(root, "compute");
    const want = oob(compute.body);
    expect(want).toHaveLength(1);
    for (const kind of KINDS) {
      const { code, body } = await json(root, "render", kind);
      expect(code, kind).toBe(0);
      expect(body.warnings.slice(0, want.length)).toEqual(want);
    }
  }, 30_000);
});

describe("criterion 14, CLI half: the unknowns= ref", () => {
  it("two open unknowns: unknowns= is the hash of the hand-written canonical JSON of the list", async () => {
    const entry = (id: string) => ({
      ...inst(id, "equity"),
      exposures: { sector: { a: 1 }, country: { b: 1 } },
    });
    const root = computeBook({
      instruments: [entry("X1"), entry("X2")],
      positions: [pos("X1", "1")],
      policy: policyOf([["equity", 1]]),
    });
    const { code, body } = await json(root, "render", "unknowns");
    expect(code).toBe(0);
    const literal =
      '[{"field":"exposures.currency","first_seen":2,"id":"3677327feacbbecf","raised_in":"instruments set","reason":"not in the instrument entry","subject":"instrument:X1"},' +
      '{"field":"exposures.currency","first_seen":2,"id":"739659f8154cb8ca","raised_in":"instruments set","reason":"not in the instrument entry","subject":"instrument:X2"}]';
    const hash = `sha256:${createHash("sha256").update(literal, "utf8").digest("hex")}`;
    const data = body.data as { refs: Record<string, string>; block: string };
    expect(data.refs).toEqual({ unknowns: hash });
    expect(data.block.split("\n").slice(1, -2)).toEqual([
      "| Id | Subject | Field | Reason | Raised in | First seen |",
      "| --- | --- | --- | --- | --- | --- |",
      "| 3677327feacbbecf | instrument:X1 | exposures.currency | not in the instrument entry | instruments set | 2 |",
      "| 739659f8154cb8ca | instrument:X2 | exposures.currency | not in the instrument entry | instruments set | 2 |",
    ]);
  }, 20_000);
});
