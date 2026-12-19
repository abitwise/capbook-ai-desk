// CAP-041 QE: a real SIGKILL at each step of an `adapter generate` upgrade, then a
// rerun. Two copies of the built package (dist/, kit/, package.json) are the old
// and the new version; the new one changes charter.md, drops gone.md and adds
// new.md. A preload wraps node:fs and node:child_process in the child, so the
// process dies at one named step, with no clean-up. Synthetic data only.
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { git, makeBook, tempDir } from "../helpers/book.js";
import { brief, sha256Hex } from "../helpers/doctor.js";
import type { Envelope } from "../helpers/run-book.js";

const REPO = fileURLToPath(new URL("../../", import.meta.url));
const BEGIN = "<!-- capdesk:begin adapter -->";
const END = "<!-- capdesk:end adapter -->";
const RECORD = ".capdesk/install.json";
const LEDGER = ".capdesk/ledger.jsonl";
const CHARTER = ".capdesk/kit/charter.md";
const GONE = ".capdesk/kit/gone.md";
const ADDED = ".capdesk/kit/new.md";
const OWNER = "my own rules\n".repeat(400);

// Each step is `<kind> <book path>`. `write` and `append` die with half the bytes on
// disk; every other kind dies just before its call (`ledger`: the append's open).
const PRELOAD = `
import fs from "node:fs";
import cp from "node:child_process";
import path from "node:path";
import { syncBuiltinESMExports } from "node:module";
const { QE_BOOK: root, QE_KILL: at, QE_TRACE: trace } = process.env;
const real = { ...fs };
const open = new Map();
const rel = (p) => path.relative(root, String(p));
const temp = (p) => /^\\.(.*)\\.\\d+\\.capdesk-tmp$/.exec(path.basename(String(p)));
const step = (name, half) => {
  real.appendFileSync(trace, name + "\\n");
  if (name !== at) return;
  half?.();
  process.kill(process.pid, "SIGKILL");
};
fs.openSync = (p, flags, ...rest) => {
  const append = typeof flags === "number" && flags & fs.constants.O_APPEND;
  if (append) step("ledger " + rel(p));
  const fd = real.openSync(p, flags, ...rest);
  const t = temp(p);
  open.delete(fd);
  if (t) open.set(fd, "write " + path.join(path.dirname(rel(p)), t[1]));
  else if (append) open.set(fd, "append " + rel(p));
  return fd;
};
fs.writeSync = (fd, data, ...rest) => {
  const name = open.get(fd);
  if (name) {
    const bytes = Buffer.from(data);
    step(name, () => real.writeSync(fd, bytes, 0, bytes.length >> 1));
  }
  return real.writeSync(fd, data, ...rest);
};
fs.renameSync = (from, to) => {
  step("rename " + rel(to));
  real.renameSync(from, to);
};
fs.rmSync = (p, ...rest) => {
  if (!temp(p)) step("rm " + rel(p));
  real.rmSync(p, ...rest);
};
fs.unlinkSync = (p) => {
  step("unlink " + rel(p));
  real.unlinkSync(p);
};
const exec = cp.execFileSync;
cp.execFileSync = (file, args, ...rest) => {
  if (args.includes("commit")) step("commit");
  return exec(file, args, ...rest);
};
syncBuiltinESMExports();
`;

/**
 * Every step of the upgrade, in order, with the way on after a kill there: `rerun`
 * alone; `record` or `chain`, restore what the refusal names from git first;
 * `commit`, the rerun finds nothing to write and doctor says UNCOMMITTED.
 */
const STEPS: [string, "rerun" | "record" | "chain" | "commit"][] = [
  [`rm ${CHARTER}`, "rerun"],
  [`rm ${GONE}`, "rerun"],
  [`write ${RECORD}`, "rerun"],
  [`rename ${RECORD}`, "rerun"],
  [`ledger ${LEDGER}`, "record"],
  [`append ${LEDGER}`, "chain"],
  [`write ${CHARTER}`, "rerun"],
  [`rename ${CHARTER}`, "rerun"],
  [`write ${ADDED}`, "rerun"],
  [`rename ${ADDED}`, "rerun"],
  ["write AGENTS.md", "rerun"],
  ["rename AGENTS.md", "rerun"],
  ["commit", "commit"],
  ["unlink .capdesk/lock", "rerun"],
];

let base = "";
let book = "";

/** A copy of the built package at `<base>/<name>` with `kit` files put in or taken out. */
function pack(name: string, version: string, kit: [string, string | null][]) {
  const dir = path.join(base, name);
  for (const part of ["dist", "kit"])
    cpSync(path.join(REPO, part), path.join(dir, part), { recursive: true });
  symlinkSync(
    path.join(REPO, "node_modules"),
    path.join(dir, "node_modules"),
    "dir",
  );
  const manifest = JSON.parse(
    readFileSync(path.join(REPO, "package.json"), "utf8"),
  ) as object;
  writeFileSync(
    path.join(dir, "package.json"),
    JSON.stringify({ ...manifest, version }),
  );
  for (const [p, text] of kit) {
    if (text === null) rmSync(path.join(dir, "kit", p));
    else writeFileSync(path.join(dir, "kit", p), text);
  }
}

/** `capdesk <argv> --json` of one package copy, in a child of its own. */
function capdesk(name: string, root: string, argv: string[], kill = "") {
  const trace = path.join(base, "trace");
  writeFileSync(trace, "");
  const bin = path.join(base, name, "dist/cli/index.js");
  const preload = path.join(base, "preload.mjs");
  const r = spawnSync(
    process.execPath,
    ["--import", preload, bin, ...argv, "--book", root, "--json"],
    {
      encoding: "utf8",
      env: { ...process.env, QE_BOOK: root, QE_KILL: kill, QE_TRACE: trace },
    },
  );
  return {
    signal: r.signal,
    code: r.status,
    body: (r.stdout === "" ? undefined : JSON.parse(r.stdout)) as Envelope,
    steps: readFileSync(trace, "utf8").split("\n").slice(0, -1),
  };
}
const GENERATE = ["adapter", "generate", "--harness", "claude-code"];
const text = (root: string, rel: string) =>
  readFileSync(path.join(root, rel), "utf8");

/** A fresh copy of the old version's book, with owner text around an old section. */
function oldBook(): string {
  const root = path.join(tempDir(), "book");
  cpSync(book, root, { recursive: true });
  return root;
}

/** The book holds the new version, whole, and the owner's text. */
function upgraded(root: string): void {
  const record = JSON.parse(text(root, RECORD)) as {
    files: { path: string; sha256: string }[];
    kit_version: string;
  };
  expect(record.kit_version).toBe("2.0.0");
  for (const f of record.files)
    expect(sha256Hex(readFileSync(path.join(root, f.path))), f.path).toBe(
      f.sha256,
    );
  expect(text(root, CHARTER)).toBe("# new\n");
  expect(text(root, ADDED)).toBe("new\n");
  expect(existsSync(path.join(root, GONE))).toBe(false);
  const agents = text(root, "AGENTS.md");
  expect(agents.startsWith(`${OWNER}${BEGIN}\n## Capbook AI Desk\n`)).toBe(
    true,
  );
  expect(agents.endsWith(`${END}\nlast line`)).toBe(true);
}

beforeAll(() => {
  base = realpathSync(mkdtempSync(path.join(tmpdir(), "capdesk-kill-qe-")));
  writeFileSync(path.join(base, "preload.mjs"), PRELOAD);
  pack("old", "1.0.0", [["gone.md", "gone\n"]]);
  pack("new", "2.0.0", [
    ["charter.md", "# new\n"],
    ["new.md", "new\n"],
  ]);
  const root = makeBook();
  expect(capdesk("old", root, GENERATE).code).toBe(0);
  writeFileSync(
    path.join(root, "AGENTS.md"),
    `${OWNER}${BEGIN}\nold\n${END}\nlast line`,
  );
  book = path.join(base, "book");
  cpSync(root, book, { recursive: true });
}, 60_000);

afterAll(() => {
  rmSync(base, { recursive: true, force: true });
});

describe("an upgrade that is killed", () => {
  it("has exactly the steps below when it is not", () => {
    const root = oldBook();
    const r = capdesk("new", root, GENERATE);
    expect(r.code).toBe(0);
    expect(r.steps).toEqual(STEPS.map(([name]) => name));
    upgraded(root);
    expect(capdesk("new", root, ["doctor"]).body.errors).toEqual([]);
  });

  it.each(STEPS)("at `%s`: the way on is %s", (name, way) => {
    const root = oldBook();
    const killed = capdesk("new", root, GENERATE, name);
    expect(killed.signal).toBe("SIGKILL");
    expect(killed.steps.at(-1)).toBe(name);
    // The owner's text is whole at the moment of the kill, before any rerun.
    const agents = text(root, "AGENTS.md");
    expect(agents.startsWith(`${OWNER}${BEGIN}\n`)).toBe(true);
    expect(agents.endsWith(`${END}\nlast line`)).toBe(true);

    let next = capdesk("new", root, GENERATE);
    expect(next.body.warnings.map((w) => w.code)).toEqual(["LOCK_BROKEN"]);
    if (way === "chain") {
      expect(brief(next.body.errors)).toEqual([`CHAIN_BROKEN ${LEDGER}:3`]);
      git(root, "checkout", "HEAD", "--", LEDGER);
      next = capdesk("new", root, GENERATE);
    }
    if (way === "chain" || way === "record") {
      expect(brief(next.body.errors)).toEqual([
        `ADAPTER_FILE_CONFLICT ${RECORD}`,
      ]);
      git(root, "checkout", "HEAD", "--", RECORD);
      next = capdesk("new", root, GENERATE);
    }
    expect(next.body.errors).toEqual([]);
    upgraded(root);

    // docs/commands.md: move out each .capdesk-tmp file that doctor names.
    const left = readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((p) => p.endsWith(".capdesk-tmp"))
      .sort();
    expect(left).toHaveLength(/^(write|rename) /.test(name) ? 1 : 0);
    expect(brief(capdesk("new", root, ["doctor"]).body.errors)).toEqual([
      ...left.map((p) => `FILE_UNTRACKED ${p}`),
      ...(way === "commit" ? [`UNCOMMITTED ${RECORD}`] : []),
    ]);
  });
});
