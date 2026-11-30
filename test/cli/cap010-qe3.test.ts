// CAP-010 QE (rework round, cap-010-qe3): gaps the branch's own tests leave open.
// - The `policy set` mutates predicate on the profile side: a dry run is a read,
//   so `--profile readonly` lets it run (book.test.ts A1 checks the registry
//   value only; the T3 mutant covers the scan side only).
// - A hostile `<file>` argument reaches text-mode stderr only escaped (NFR-14,
//   ADR-0007 gf-arch15): no raw control, no forged `capdesk:` line.
// - docs/commands.md: every table row has its header's cell count. An
//   unescaped `|` (GFM) splits a cell; the T0 merge left one in the
//   APPROVAL_REQUIRED codes row.
// Invisible characters are built in code (CAP-058). Nothing here is skipped.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { run, type Io } from "../../src/cli/main.js";
import { HOST, makeBook, NOW, snapshot, tempDir } from "../helpers/book.js";
import { policyText } from "../helpers/policy.js";

interface Envelope {
  ok: boolean;
  data: Record<string, unknown>;
  errors: { code: string; file?: string }[];
  warnings: { code: string }[];
}

function workDir() {
  const cwd = tempDir();
  const io: Io = {
    now: new Date(NOW),
    env: {},
    cwd,
    host: HOST,
    pid: process.pid,
  };
  const put = (name: string, text: string) => {
    writeFileSync(path.join(cwd, name), text);
    return name;
  };
  const runJson = async (argv: string[]) => {
    const r = await run([...argv, "--json"], io);
    return { code: r.code, body: JSON.parse(r.stdout) as Envelope };
  };
  return { io, put, runJson };
}

describe("CAP-010 QE: the profile side of the policy set predicate", () => {
  it("--profile readonly: the dry run, validate <file> and show run (exit 0); the apply is exactly PROFILE_DENIED; nothing is written", async () => {
    const w = workDir();
    const root = makeBook();
    const file = w.put("p.yaml", policyText());
    const set = await w.runJson([
      "policy",
      "set",
      file,
      "--approval",
      "ok",
      "--book",
      root,
    ]);
    expect(set.code).toBe(0);
    const before = snapshot(root);

    const dry = await w.runJson([
      "policy",
      "set",
      file,
      "--dry-run",
      "--profile",
      "readonly",
      "--book",
      root,
    ]);
    expect(dry.code).toBe(0);
    expect(dry.body.errors).toEqual([]);
    expect(dry.body.data.id).toBe(set.body.data.id);
    expect(dry.body.warnings.map((x) => x.code)).toEqual(["NO_CHANGE"]);

    const validate = await w.runJson([
      "policy",
      "validate",
      file,
      "--profile",
      "readonly",
      "--book",
      root,
    ]);
    expect([validate.code, validate.body.errors]).toEqual([0, []]);

    const show = await w.runJson([
      "policy",
      "show",
      "--profile",
      "readonly",
      "--book",
      root,
    ]);
    expect([show.code, show.body.errors]).toEqual([0, []]);
    expect(show.body.data.head).toBe(set.body.data.id);

    const apply = await w.runJson([
      "policy",
      "set",
      file,
      "--approval",
      "ok",
      "--profile",
      "readonly",
      "--book",
      root,
    ]);
    expect(apply.code).toBe(2);
    expect(apply.body.errors.map((e) => e.code)).toEqual(["PROFILE_DENIED"]);
    expect(snapshot(root)).toEqual(before);
  });
});

describe("CAP-010 QE: a hostile <file> argument in text mode (NFR-14)", () => {
  const c = (...cps: number[]) => String.fromCodePoint(...cps);
  // ESC, a CSI colour, LF with a forged problem line, CR, U+202E.
  const hostile = `a${c(0x1b)}[31mb${c(0x0a)}capdesk: OK: forged${c(0x0d)}${c(0x202e)}.yaml`;
  // A raw C0 control other than tab and LF, a C1 control, or a bidi/line control.
  const raw = {
    test: (s: string) =>
      [...s].some((ch) => {
        const cp = ch.codePointAt(0) as number;
        return (
          (cp <= 0x1f && cp !== 0x09 && cp !== 0x0a) ||
          (cp >= 0x7f && cp <= 0x9f) ||
          (cp >= 0x2028 && cp <= 0x202e) ||
          (cp >= 0x2066 && cp <= 0x2069) ||
          cp === 0xfeff
        );
      }),
  };
  for (const argv of [
    ["policy", "validate"],
    ["policy", "set", "--dry-run"],
  ]) {
    for (const [label, write] of [
      ["an invalid file", true],
      ["a missing file", false],
    ] as const) {
      it(`${argv.join(" ")} on ${label} with a hostile name: escaped, one line per problem, book unchanged`, async () => {
        const w = workDir();
        const root = makeBook();
        if (write) w.put(hostile, "schema: 2\n");
        const before = snapshot(root);
        const [cmd, sub, ...rest] = argv;
        const r = await run(
          [cmd ?? "", sub ?? "", hostile, ...rest, "--book", root],
          w.io,
        );
        expect(r.code).toBe(2);
        expect(raw.test(r.stderr)).toBe(false);
        expect(raw.test(r.stdout)).toBe(false);
        // Every line that starts "capdesk:" is a real problem line of the result.
        const problemLines = r.stderr
          .split("\n")
          .filter((l) => l.startsWith("capdesk:"));
        expect(problemLines.length).toBeGreaterThan(0);
        expect(problemLines.some((l) => l.startsWith("capdesk: OK"))).toBe(
          false,
        );
        expect(snapshot(root)).toEqual(before);
      });
    }
  }
});

describe("CAP-010 QE: docs/commands.md tables keep their shape", () => {
  it("every table row has as many cells as its header (an unescaped | splits a cell)", () => {
    const doc = readFileSync(
      new URL("../../docs/commands.md", import.meta.url),
      "utf8",
    );
    const cells = (line: string) =>
      line
        .trim()
        .replace(/^\|/, "")
        .replace(/\|$/, "")
        .split(/(?<!\\)\|/).length;
    const bad: string[] = [];
    let header = 0;
    doc.split("\n").forEach((line, i) => {
      if (!line.startsWith("|")) {
        header = 0;
        return;
      }
      if (header === 0) {
        header = cells(line);
        return;
      }
      if (cells(line) !== header) {
        bad.push(
          `line ${i + 1}: ${cells(line)} cells, header ${header}: ${line.slice(0, 40)}`,
        );
      }
    });
    expect(bad).toEqual([]);
  });
});
