// CAP-028 QE: gaps that mutants of the pack builders lived through. A book with
// positions and no policy, a subject beside another fault, a fault in each kit file,
// the rest of an argument after its kind's name, the record of a fixed line and a
// stored policy that breaks the schema. Synthetic data only.
import { rmSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { makeBook } from "../helpers/book.js";
import {
  contextArgs,
  DIGEST,
  DIGEST_FILE,
  generateFrom,
  jsonOnKit,
  kitWith,
  packOf,
  sectionsOf,
} from "../helpers/cap028.js";
import { AS_OF, computeBook, inst, pos } from "../helpers/compute-book.js";
import { sha256Hex, testWrite } from "../helpers/doctor.js";
import { runJson } from "../helpers/run-book.js";

const show = (root: string, record: string) =>
  runJson(root, "show", record, "--as-of", AS_OF);
const NONE = "0".repeat(16);

it("positions and no policy: the one policy line, and prices null", async () => {
  const root = computeBook({
    instruments: [inst("EQ-A", "equity")],
    positions: [pos("EQ-A", "10")],
  });
  const pack = await packOf(root, "desk-lead", "status");
  const inbox = sectionsOf(pack).get("inbox");
  expect(inbox).toContain("\nNot available: no policy version yet.\n");
  expect(inbox).not.toContain("no position version");
  expect(inbox).not.toContain("Unvalued holdings");
  expect(pack).toContain('\n"prices": null\n');
});

describe.each([
  ["desk-lead", ["roles/desk-lead.md", "charter.md"]],
  [
    "strategist",
    [
      "roles/strategist.md",
      "charter.md",
      "presets/passive-core/strategy.md",
      "presets/passive-core/policy.yaml",
    ],
  ],
])("the kit files of %s", (role, files) => {
  it("a subject is the only error, whatever is wrong with the kit", async () => {
    for (const file of files) {
      const r = await jsonOnKit(kitWith({ [file]: null }), makeBook(), [
        ...contextArgs(role),
        ...["--subject", "zz"],
      ]);
      expect(r.code, file).toBe(2);
      expect(
        r.body.errors.map((e) => e.code),
        file,
      ).toEqual(["FLAG_NOT_APPLICABLE"]);
    }
  });

  it("packaged: each missing file is one KIT_INVALID naming it", async () => {
    for (const file of files) {
      const r = await jsonOnKit(
        kitWith({ [file]: null }),
        makeBook(),
        contextArgs(role),
      );
      expect(r.code, file).toBe(1);
      expect(r.body.errors).toMatchObject([
        { code: "KIT_INVALID", file: `kit/${file}` },
      ]);
      expect(r.body.data.pack).toBeUndefined();
    }
  });

  it("in the book: the first missing file in the order read is the one error", async () => {
    const root = makeBook();
    generateFrom(root, kitWith({}));
    // Removed from the last one read, so each is the first fault in its turn.
    for (const file of [...files].reverse()) {
      const copy = `.capdesk/kit/${file}`;
      rmSync(path.join(root, copy));
      const r = await runJson(root, ...contextArgs(role));
      expect(r.code, file).toBe(2);
      expect(r.body.errors).toMatchObject([
        { code: "FILE_MISSING", file: copy },
      ]);
    }
  });
});

it.each([
  ["desk-lead-digest", ["2026-11-27-001", "2026-11-27-0001.md", "a/b"]],
  ["desk-lead-profile", ["current", "nonesuch", "2026-11-27-0001/x"]],
  ["desk-lead-inbox", ["none", "current/x", "currently"]],
  ["desk-lead-unknowns", ["none", "current/x", "currently"]],
  ["strategist-strategy", ["strategy.md", "current/x", "currently"]],
  ["strategist-policy", ["0001", "current/x", "currently"]],
  ["strategist-profile", ["current", "nonesuch", "2026-11-27-0001/x"]],
])(
  "%s: its own name and then another form is malformed",
  async (kind, rest) => {
    const root = makeBook();
    for (const arg of rest) {
      const r = await show(root, `${kind}:${kind}/${arg}@${NONE}`);
      expect(r.code, arg).toBe(2);
      expect(r.body.errors, arg).toMatchObject([
        {
          code: "REF_MALFORMED",
          message: "the record's argument is not in the form its kind takes",
        },
      ]);
    }
  },
);

it("the record of a fixed line works until a digest is stored", async () => {
  const root = makeBook();
  const line = String(
    sectionsOf(await packOf(root, "desk-lead")).get("strategy-digest"),
  );
  const record = `desk-lead-digest:desk-lead-digest/none@${sha256Hex(line).slice(0, 16)}`;
  expect((await show(root, record)).body.data.section).toBe(line);
  testWrite(root, { [DIGEST_FILE]: DIGEST });
  expect((await show(root, record)).body.errors).toMatchObject([
    { code: "REF_NOT_FOUND" },
  ]);
});

it("a stored policy that breaks the schema: the error of policy show, and no pack", async () => {
  const root = makeBook();
  const bytes = '"schema": 1\n"zz": 1\n';
  const hex = sha256Hex(bytes);
  testWrite(root, {
    [`policy/0001-${hex.slice(0, 16)}.yaml`]: bytes,
    ".capdesk/state.yaml": `"policy": "sha256:${hex}"\n"positions": null\n`,
  });
  const shown = await runJson(root, "policy", "show");
  expect(shown.body.errors).toHaveLength(1);
  const r = await runJson(root, ...contextArgs("strategist"));
  expect(r.code).toBe(2);
  expect(r.body.errors).toEqual(shown.body.errors);
  expect(r.body.data.pack).toBeUndefined();
});
