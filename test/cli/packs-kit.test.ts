// CAP-028: the charter, the preset and the budget come from the kit the pack's
// `kit_version` names (ADR-0030 decision 8; plan amendment e85d92a5): the book's copy
// when its install record names one, else the packaged kit. Synthetic data only.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { makeBook, snapshot } from "../helpers/book.js";
import {
  CHARTER,
  contextArgs,
  generateFrom,
  jsonOnKit,
  kitWith,
  openRun,
  packOf,
  PRESET_POLICY,
  PRESET_STRATEGY,
  PROFILE,
  PROFILE_FILE,
  recordsOf,
  roleFile,
} from "../helpers/cap028.js";
import { AS_OF } from "../helpers/compute-book.js";
import { sha256Hex, testWrite } from "../helpers/doctor.js";
import { runJson } from "../helpers/run-book.js";

const COPY = ".capdesk/kit/charter.md";
const GENERATE = ["adapter", "generate", "--harness", "claude-code"];
const OLD_CHARTER = "# Old charter\n";
const OLD_KIT = kitWith({
  "charter.md": OLD_CHARTER,
  "presets/passive-core/strategy.md": "# Old preset\n",
  "presets/passive-core/policy.yaml": "old: true\n",
  "roles/desk-lead.md": roleFile("desk-lead", 9001),
  "roles/strategist.md": roleFile("strategist", 9002),
});

describe.each([
  ["desk-lead", 9001],
  ["strategist", 9002],
])("%s", (role, budget) => {
  it("an older install: its own text, budget and kit_version", async () => {
    const root = makeBook();
    generateFrom(root, OLD_KIT, "0.0.1");
    const pack = await packOf(root, role);
    expect(pack).toContain('\n"kit_version": "0.0.1"\n');
    expect(pack).toContain(`\n"budget_bytes": ${budget}\n`);
    expect(pack).toContain(`\`\`\`md\n${OLD_CHARTER}\`\`\`\n`);
    expect(pack).not.toContain(CHARTER);
    if (role === "strategist") {
      expect(pack).toContain("```md\n# Old preset\n```\n");
      expect(pack).toContain("```yaml\nold: true\n```\n");
    }
  });

  it("no install record: the packaged text and kit_version null", async () => {
    const pack = await packOf(makeBook(), role);
    expect(pack).toContain('\n"kit_version": null\n');
    expect(pack).toContain(CHARTER);
    if (role === "strategist") {
      expect(pack).toContain(PRESET_STRATEGY);
      expect(pack).toContain(PRESET_POLICY);
    }
  });

  it("a changed copy: refused both ways, the book unchanged; the hint works", async () => {
    const root = makeBook();
    generateFrom(root, kitWith({}));
    const run = await openRun(root, "setup");
    writeFileSync(path.join(root, COPY), CHARTER.replace("D", "d"));
    const was = snapshot(root);
    const read = await runJson(root, ...contextArgs(role));
    expect(read.code).toBe(2);
    expect(read.body.errors).toEqual([
      {
        code: "FILE_MODIFIED",
        message: "the book's kit file differs from the install record",
        file: COPY,
        hint: "move the file out of the book if it is there, then run capdesk adapter generate --harness <h>",
      },
    ]);
    expect(read.body.warnings.map((w) => w.code)).toEqual([
      "OUT_OF_BAND_PENDING",
    ]);
    const write = await runJson(root, ...contextArgs(role), "--run", run);
    expect(write.code).toBe(2);
    expect(write.body.errors).toMatchObject([
      { code: "FILE_UNTRACKED", file: COPY },
    ]);
    expect(write.body.warnings.map((w) => w.code)).toEqual([
      "OUT_OF_BAND_PENDING",
    ]);
    expect(snapshot(root)).toEqual(was);
    rmSync(path.join(root, COPY));
    expect((await runJson(root, ...GENERATE)).code).toBe(0);
    expect((await runJson(root, ...contextArgs(role), "--run", run)).code).toBe(
      0,
    );
  });

  it("a missing copy: the same FILE_MISSING both ways; the hint works", async () => {
    const root = makeBook();
    generateFrom(root, kitWith({}));
    const run = await openRun(root, "setup");
    rmSync(path.join(root, COPY));
    const was = snapshot(root);
    for (const extra of [[], ["--run", run]]) {
      const r = await runJson(root, ...contextArgs(role), ...extra);
      expect(r.code).toBe(2);
      expect(r.body.errors).toEqual([
        {
          code: "FILE_MISSING",
          message: "the book's kit file is missing",
          file: COPY,
          hint: "run capdesk adapter generate --harness <h>; it writes the kit files again",
        },
      ]);
    }
    expect(snapshot(root)).toEqual(was);
    expect((await runJson(root, ...GENERATE)).code).toBe(0);
    expect((await runJson(root, ...contextArgs(role))).code).toBe(0);
  });

  it("the packaged kit at fault: KIT_INVALID, exit 1, the role file first", async () => {
    const file = `roles/${role}.md`;
    for (const [changes, at] of [
      [{ "charter.md": null }, "charter.md"],
      [{ [file]: null, "charter.md": null }, file],
      [{ [file]: "no front matter\n" }, file],
    ] as [Record<string, string | null>, string][]) {
      const r = await jsonOnKit(
        kitWith(changes),
        makeBook(),
        contextArgs(role),
      );
      expect(r.code).toBe(1);
      expect(r.body.errors).toEqual([
        {
          code: "KIT_INVALID",
          message: "the kit shipped with capdesk is not valid",
          file: `kit/${at}`,
          hint: "reinstall capdesk; nothing was written",
        },
      ]);
    }
  });
});

it("a role file in the book's copy that breaks a rule: KIT_INVALID, no field", async () => {
  const root = makeBook();
  generateFrom(root, kitWith({}));
  const file = ".capdesk/kit/roles/desk-lead.md";
  // The record is made to match, so only the role rules refuse it.
  const bad = roleFile("desk-lead", 1).replace(/^web: false$/m, "web: 1");
  const record = path.join(root, ".capdesk/install.json");
  const was = readFileSync(record, "utf8");
  const old = sha256Hex(readFileSync(path.join(root, file)));
  expect(was).toContain(old);
  writeFileSync(path.join(root, file), bad);
  writeFileSync(record, was.replace(old, sha256Hex(bad)));
  const r = await runJson(root, ...contextArgs("desk-lead"));
  expect(r.code).toBe(1);
  expect(r.body.errors).toEqual([
    {
      code: "KIT_INVALID",
      message: "the book's copy of the kit is not valid",
      file,
      hint: "run capdesk adapter generate --harness <h>; it writes the kit files again",
    },
  ]);
});

it("show reads no kit: a profile record works with a changed charter copy", async () => {
  const root = makeBook();
  testWrite(root, { [PROFILE_FILE]: `${PROFILE}${"word\n".repeat(3000)}` });
  generateFrom(root, kitWith({}));
  const record = recordsOf(await packOf(root, "desk-lead")).get(
    "owner-profile",
  );
  expect(record).toBeDefined();
  writeFileSync(path.join(root, COPY), "changed\n");
  const r = await runJson(root, "show", String(record), "--as-of", AS_OF);
  expect(r.code).toBe(0);
  expect(r.body.data.section).toContain(PROFILE);
});
