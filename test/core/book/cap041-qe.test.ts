// CAP-041 QE, cases the disk of a Linux host cannot give: a case-folding lstat, and
// a file that belongs to another group the user is in. Also a kit folder that
// cannot be listed, two more marker states, the order of conflicts and the
// writer's own profile check. node:fs is wrapped; synthetic data only.
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeEach, describe, expect, it, vi } from "vitest";

type RealFs = typeof import("node:fs");

const disk = vi.hoisted(() => ({
  /** lstat of `asked` answers for `stored`, as on a case-folding disk. */
  fold: undefined as { asked: string; stored: string } | undefined,
  /** The group statSync reports, when set; fchownSync then takes it. */
  gid: undefined as number | undefined,
  chowns: [] as number[][],
}));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<RealFs>();
  const wrapped = {
    ...real,
    lstatSync: ((p: string, ...rest: unknown[]) =>
      (real.lstatSync as (...a: unknown[]) => unknown)(
        p === disk.fold?.asked ? disk.fold.stored : p,
        ...rest,
      )) as RealFs["lstatSync"],
    statSync: ((p: string, ...rest: unknown[]) => {
      const st = (real.statSync as (...a: unknown[]) => unknown)(p, ...rest);
      if (disk.gid !== undefined && st !== undefined)
        Object.assign(st as object, { gid: disk.gid });
      return st;
    }) as RealFs["statSync"],
    fchownSync: ((_fd: number, uid: number, gid: number) => {
      disk.chowns.push([uid, gid]);
    }) as RealFs["fchownSync"],
  };
  return { ...wrapped, default: wrapped };
});

const { adapterGenerate, readKit } =
  await import("../../../src/core/adapters/command.js");
const { HOST, makeBook, NOW, snapshot, tempDir } =
  await import("../../helpers/book.js");

const shipped = readKit(
  fileURLToPath(new URL("../../../kit/", import.meta.url)),
);

function generate(
  root: string,
  kit = shipped,
  profile: "interactive" | "readonly" = "interactive",
) {
  return adapterGenerate(
    root,
    "2026-11-28",
    {
      command: "adapter generate",
      profile,
      now: NOW,
      pid: process.pid,
      host: HOST,
    },
    { harness: "claude-code", coreVersion: "1.0.0", kit: () => kit },
  );
}

beforeEach(() => {
  Object.assign(disk, { fold: undefined, gid: undefined, chowns: [] });
});

describe("a case-folding disk", () => {
  it("another spelling of a generated path is a conflict, and the file stays", () => {
    const root = makeBook();
    const stored = path.join(root, ".claude/Settings.json");
    mkdirSync(path.dirname(stored));
    writeFileSync(stored, "mine\n");
    disk.fold = { asked: path.join(root, ".claude/settings.json"), stored };
    const was = snapshot(root);
    expect(generate(root).errors).toEqual([
      {
        code: "ADAPTER_FILE_CONFLICT",
        message: "the file is present and was not written by capdesk",
        file: ".claude/settings.json",
        hint: "move the file out of the book and run the command again",
      },
    ]);
    expect(snapshot(root)).toEqual(was);
    expect(readFileSync(stored, "utf8")).toBe("mine\n");
  });
});

describe("a marker file of another group the user is in", () => {
  it("gives the new file that group and keeps the group bits", () => {
    const root = makeBook();
    const file = path.join(root, "AGENTS.md");
    writeFileSync(file, "mine\n");
    chmodSync(file, 0o640);
    disk.gid = lstatSync(file).gid + 1;
    expect(generate(root).errors).toEqual([]);
    expect(disk.chowns).toEqual([[-1, disk.gid]]);
    expect(lstatSync(file).mode & 0o7777).toBe(0o640);
  });
});

describe("a kit folder that cannot be listed", () => {
  it("is KIT_INVALID naming the folder, so no installed file is removed", () => {
    const dir = tempDir();
    writeFileSync(path.join(dir, "a.md"), "a\n");
    mkdirSync(path.join(dir, "roles"), { mode: 0o000 });
    const read = readKit(dir);
    chmodSync(path.join(dir, "roles"), 0o700);
    expect(read).toEqual({ ok: false, file: "roles" });

    const root = makeBook();
    expect(generate(root).errors).toEqual([]);
    const was = snapshot(root);
    expect(generate(root, read).errors).toMatchObject([
      { code: "KIT_INVALID", file: "kit/roles" },
    ]);
    expect(snapshot(root)).toEqual(was);
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
  });
});

describe("the marker rule, with one marker line too many", () => {
  const BEGIN = "<!-- capdesk:begin adapter -->";
  const END = "<!-- capdesk:end adapter -->";
  it.each([
    ["two begin lines and one end line", `${BEGIN}\nmine\n${BEGIN}\n${END}\n`],
    ["one begin line and two end lines", `${BEGIN}\n${END}\nmine\n${END}\n`],
  ])("%s is a conflict, and the owner's line stays", (_, text) => {
    const root = makeBook();
    writeFileSync(path.join(root, "AGENTS.md"), text);
    const was = snapshot(root);
    expect(generate(root).errors).toMatchObject([
      { code: "ADAPTER_FILE_CONFLICT", file: "AGENTS.md" },
    ]);
    expect(snapshot(root)).toEqual(was);
  });
});

describe("the order of conflicts", () => {
  it("a listed path no longer generated is sorted among the generated ones", () => {
    if (!shipped.ok) throw new Error("the shipped kit is not readable");
    const root = makeBook();
    const extra = new Map([...shipped.kit, ["extra.md", "extra\n"]]);
    expect(generate(root, { ok: true, kit: extra }).errors).toEqual([]);
    const changed = [".capdesk/kit/extra.md", ".claude/settings.json"];
    for (const p of changed) writeFileSync(path.join(root, p), "mine\n");
    expect(generate(root).errors.map((e) => e.file)).toEqual(changed);
  });
});

describe("the writer's own profile check (NFR-04)", () => {
  it("refuses readonly without the CLI's check in front of it", () => {
    const root = makeBook();
    const was = snapshot(root);
    expect(generate(root, shipped, "readonly").errors).toMatchObject([
      { code: "PROFILE_DENIED" },
    ]);
    expect(snapshot(root)).toEqual(was);
  });
});
