// CAP-026 T7: `capdesk show <record>` (criterion 19; ADR-0032 decision 1): the
// record an Omitted line lists gives the exact section bytes, or a refusal, never
// a near copy. node:fs is wrapped only to record calls while armed.
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const rec = vi.hoisted(() => ({ on: false, calls: [] as string[] }));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const seen = <F extends (...a: never[]) => unknown>(f: F): F =>
    ((p: unknown, ...rest: unknown[]) => {
      if (rec.on) rec.calls.push(String(p));
      return (f as unknown as (...a: unknown[]) => unknown)(p, ...rest);
    }) as unknown as F;
  const wrapped = {
    ...real,
    readdirSync: seen(real.readdirSync),
    openSync: seen(real.openSync),
    lstatSync: seen(real.lstatSync),
    readFileSync: seen(real.readFileSync),
  };
  return { ...wrapped, default: wrapped };
});

const { sha256 } = await import("../../src/core/model/hash.js");
const { makeBook, snapshot } = await import("../helpers/book.js");
const { AS_OF } = await import("../helpers/compute-book.js");
const { builderOf, jsonWith, ROLE, runWith, strategyBuilder } =
  await import("../helpers/context-builders.js");
const { testWrite } = await import("../helpers/doctor.js");
const { runJson } = await import("../helpers/run-book.js");

const BUILDERS = [strategyBuilder];
const strategy = (word: string) => `# Strategy\n\n${`${word}\n`.repeat(600)}`;

/** A book whose strategy does not fit, and the record its pack lists. */
async function omitted() {
  const root = makeBook();
  testWrite(root, { "strategy.md": strategy("hold") });
  const { body } = await jsonWith(BUILDERS, root, [
    ...["context", ROLE, "--workflow", "status", "--as-of", AS_OF],
  ]);
  expect(body.data.omitted).toEqual(["strategy"]);
  const m =
    /^- strategy \(([0-9]+) bytes\): `capdesk show '([^']+)' --as-of (\S+)`$/m.exec(
      String(body.data.pack),
    );
  if (m === null) throw new Error("no Omitted line");
  return { root, bytes: Number(m[1]), record: String(m[2]) };
}

const show = (root: string, record: string, ...extra: string[]) =>
  jsonWith(BUILDERS, root, ["show", record, "--as-of", AS_OF, ...extra]);

const refusal = (code: string, message: string) => [
  {
    code,
    message,
    field: "record",
    hint: "build the pack again with capdesk context and use a record from its Omitted list",
  },
];
const MALFORMED = refusal(
  "REF_MALFORMED",
  "the record is not in the form <kind>:<arg>@<16 hex digits>",
);

describe("criterion 19: show", () => {
  it("gives the skipped section's exact bytes, size and id; also under readonly and in text mode", async () => {
    const { root, bytes, record } = await omitted();
    const was = snapshot(root);
    const r = await show(root, record);
    expect(r.code).toBe(0);
    const section = `<!-- capdesk:section id=strategy layer=situation -->\n## Heading strategy\n\n\`\`\`md\n${strategy("hold")}\`\`\`\n\n`;
    expect(r.body.data).toEqual({
      record,
      section,
      bytes,
      id: sha256(section),
    });
    expect(record).toBe(`part:strategy@${sha256(section).slice(7, 23)}`);
    expect((await show(root, record, "--profile", "readonly")).body).toEqual(
      r.body,
    );
    const text = await runWith(BUILDERS, root, [
      ...["show", record, "--as-of", AS_OF],
    ]);
    expect(text).toEqual({ code: 0, stdout: section, stderr: "" });
    expect(snapshot(root)).toEqual(was);
  });

  it("REF_NOT_FOUND when the book builds other bytes, or has no such section", async () => {
    const { root, record } = await omitted();
    testWrite(root, { "strategy.md": strategy("sell") });
    const was = snapshot(root);
    for (const given of [record, "part:nothing@0123456789abcdef"]) {
      const r = await show(root, given);
      expect(r.code).toBe(2);
      expect(r.body.errors).toEqual(
        refusal("REF_NOT_FOUND", "the book gives no section for this record"),
      );
      expect(r.body.data).toEqual({ record: given });
    }
    expect(snapshot(root)).toEqual(was);
  });

  it.each([
    "x",
    "part:strategy",
    "part:strategy@0123456789ABCDEF",
    "part:strategy@0123456789abcde",
    "part:../strategy@0123456789abcdef",
    "part:a//b@0123456789abcdef",
    "part:/a@0123456789abcdef",
    "Part:a@0123456789abcdef",
    `part:${"a".repeat(97)}@0123456789abcdef`,
    "part:a b@0123456789abcdef",
    "part:a@0123456789abcdef\n",
  ])("REF_MALFORMED for %j", async (record) => {
    const root = makeBook();
    const was = snapshot(root);
    const r = await show(root, record);
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual(MALFORMED);
    expect(r.body.data).toEqual({ record });
    expect(snapshot(root)).toEqual(was);
  });

  it("REF_KIND_UNKNOWN for a kind no builder declares, and for every kind as shipped", async () => {
    const root = makeBook();
    const record = "zz:a@0123456789abcdef";
    const expected = refusal(
      "REF_KIND_UNKNOWN",
      "no pack section has this record kind",
    );
    const r = await show(root, record);
    expect([r.code, r.body.errors, r.body.data]).toEqual([
      2,
      expected,
      { record },
    ]);
    const shipped = await runJson(root, "show", record);
    expect([shipped.code, shipped.body.errors]).toEqual([2, expected]);
  });

  it("REF_MALFORMED for an argument the kind's own form refuses, and no path is built from it", async () => {
    const root = makeBook();
    const record = "part:runs/ZZARG@0123456789abcdef";
    rec.calls = [];
    rec.on = true;
    let r;
    try {
      r = await show(root, record);
    } finally {
      rec.on = false;
    }
    expect(r.code).toBe(2);
    expect(r.body.errors).toEqual(
      refusal(
        "REF_MALFORMED",
        "the record's argument is not in the form its kind takes",
      ),
    );
    expect(r.body.data).toEqual({ record });
    expect(rec.calls).toContain(path.join(root, ".capdesk", "config.yaml"));
    expect(rec.calls.filter((c) => c.includes("ZZARG"))).toEqual([]);
  });

  it("a kind declared by two builders is the engine's INTERNAL_ERROR", async () => {
    const other = builderOf({ role: "other", sections: () => [] });
    const r = await jsonWith([strategyBuilder, other], makeBook(), [
      ...["show", "part:strategy@0123456789abcdef"],
    ]);
    expect(r.code).toBe(1);
    expect(r.body.errors).toEqual([
      {
        code: "INTERNAL_ERROR",
        message: "the core built a context pack that breaks its own rules",
      },
    ]);
  });
});
