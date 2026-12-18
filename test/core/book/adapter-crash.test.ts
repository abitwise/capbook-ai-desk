// CAP-041 R1 (Architect note 20e4e3d3): an `adapter generate` that stops part-way
// through an upgrade is finished by the next run. node:fs is wrapped so that one
// chosen call fails once: each removal of the clear, each rename, or the ledger
// append. Synthetic data only.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const fault = vi.hoisted(() => ({
  /** The calls seen so far, as `rm <path>`, `rename <path>` or `append <path>`. */
  calls: [] as string[],
  /** Fails the call that matches, once. */
  at: undefined as ((call: string, index: number) => boolean) | undefined,
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const step = (call: string) => {
    const index = fault.calls.push(call) - 1;
    if (fault.at?.(call, index)) {
      fault.at = undefined;
      throw Object.assign(new Error("injected fault"), { code: "EIO" });
    }
  };
  const wrapped = {
    ...real,
    rmSync: ((p: string, ...rest: unknown[]) => {
      // Removing a temp file is the writer's own clean-up, not the clear.
      if (!p.endsWith(".capdesk-tmp")) step(`rm ${p}`);
      (real.rmSync as (...a: unknown[]) => void)(p, ...rest);
    }) as RealFs["rmSync"],
    renameSync: ((from: string, to: string) => {
      step(`rename ${to}`);
      real.renameSync(from, to);
    }) as RealFs["renameSync"],
    openSync: ((p: string, flags: unknown, ...rest: unknown[]) => {
      if (typeof flags === "number" && flags & real.constants.O_APPEND)
        step(`append ${p}`);
      return (real.openSync as (...a: unknown[]) => number)(p, flags, ...rest);
    }) as RealFs["openSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { adapterGenerate, readKit } =
  await import("../../../src/core/adapters/command.js");
const { doctor } = await import("../../../src/core/book/doctor.js");
const { INSTALL_FILE } = await import("../../../src/core/book/install.js");
const { git, HOST, makeBook, NOW } = await import("../../helpers/book.js");
const { sha256Hex } = await import("../../helpers/doctor.js");

const BEGIN = "<!-- capdesk:begin adapter -->";
const END = "<!-- capdesk:end adapter -->";
const CHARTER = ".capdesk/kit/charter.md";
const GONE = ".capdesk/kit/gone.md";

const shipped = readKit(
  fileURLToPath(new URL("../../../kit/", import.meta.url)),
);
if (!shipped.ok) throw new Error("the shipped kit is not readable");
const OLD = new Map([...shipped.kit, ["gone.md", "gone\n"]]);
const NEW = new Map([
  ...shipped.kit,
  ["charter.md", "# new\n"],
  ["new.md", "new\n"],
]);

function generate(root: string, kit: ReadonlyMap<string, string>, v: string) {
  return adapterGenerate(
    root,
    "2026-11-28",
    {
      command: "adapter generate",
      profile: "interactive",
      now: NOW,
      pid: process.pid,
      host: HOST,
    },
    {
      harness: "claude-code",
      coreVersion: v,
      kit: () => ({ ok: true, kit }),
    },
  );
}
const upgrade = (root: string) => generate(root, NEW, "1.0.1");

beforeEach(() => {
  fault.calls = [];
  fault.at = undefined;
});

function oldBook(): string {
  const root = makeBook();
  expect(generate(root, OLD, "1.0.0").errors).toEqual([]);
  fault.calls = [];
  return root;
}

/** Runs the upgrade with one fault; the fault must be reached. */
function crash(root: string, at: (call: string, index: number) => boolean) {
  fault.calls = [];
  fault.at = at;
  expect(() => upgrade(root)).toThrow("injected fault");
}

const text = (root: string, rel: string) =>
  readFileSync(path.join(root, rel), "utf8");

/** The book holds the new kit, whole: the record, the disk and doctor agree. */
function upgraded(root: string): void {
  expect(doctor(root).errors).toEqual([]);
  const record = JSON.parse(text(root, INSTALL_FILE)) as {
    files: { path: string; sha256: string }[];
    kit_version: string;
  };
  expect(record.kit_version).toBe("1.0.1");
  for (const f of record.files)
    expect(sha256Hex(readFileSync(path.join(root, f.path)))).toBe(f.sha256);
  expect(record.files.map((f) => f.path)).not.toContain(GONE);
  expect(() => readFileSync(path.join(root, GONE))).toThrow("ENOENT");
  expect(text(root, CHARTER)).toBe("# new\n");
}

describe("an upgrade that stops part-way", () => {
  it("clears, then writes the record and its ledger entry, then the files", () => {
    const root = oldBook();
    expect(upgrade(root).errors).toEqual([]);
    const at = (kind: string, rel: string) => `${kind} ${path.join(root, rel)}`;
    expect(fault.calls).toEqual([
      at("rm", CHARTER),
      at("rm", GONE),
      at("rename", INSTALL_FILE),
      at("append", ".capdesk/ledger.jsonl"),
      at("rename", CHARTER),
      at("rename", ".capdesk/kit/new.md"),
    ]);
    upgraded(root);
  });

  it("is finished by the next run, whichever removal or rename failed", () => {
    const clean = oldBook();
    upgrade(clean);
    const points = fault.calls.flatMap((c, i) =>
      c.startsWith("append ") ? [] : [i],
    );
    expect(points.length).toBeGreaterThan(0);
    for (const point of points) {
      const root = oldBook();
      crash(root, (_, index) => index === point);
      expect(upgrade(root).errors, `fault at call ${point}`).toEqual([]);
      upgraded(root);
    }
  });

  it("before the ledger entry: one conflict on the record, and git restores it", () => {
    const root = oldBook();
    crash(root, (call) => call.startsWith("append "));
    expect(upgrade(root).errors.map((e) => `${e.code} ${e.file}`)).toEqual([
      `ADAPTER_FILE_CONFLICT ${INSTALL_FILE}`,
    ]);
    git(root, "checkout", "--", INSTALL_FILE);
    expect(upgrade(root).errors).toEqual([]);
    upgraded(root);
  });

  it("at AGENTS.md: the section is the generated one and the owner's text is kept", () => {
    const root = oldBook();
    const section = text(root, "AGENTS.md");
    expect(section.startsWith(BEGIN)).toBe(true);
    writeFileSync(
      path.join(root, "AGENTS.md"),
      `top\r\n${BEGIN}\nold\n${END}\nend`,
    );
    crash(root, (call) => call === `rename ${path.join(root, "AGENTS.md")}`);
    expect(upgrade(root).errors).toEqual([]);
    expect(text(root, "AGENTS.md")).toBe(`top\r\n${section}end`);
    upgraded(root);
  });
});
