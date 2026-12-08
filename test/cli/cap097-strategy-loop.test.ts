// CAP-097 criterion 5 (Security R1; proposal A, ADR-0011 gf-arch64): the
// out-of-band strategy.md loop, end to end at the CLI. doctor -> a refused
// write -> adopt (gated) -> doctor clean -> the write, plus the rule 6
// refusals of an untracked strategy.md. strategy.md is placed by hand, never
// through the writer, so it is never ledgered first. In-process through run(),
// except the FIFO, which runs the built CLI in a child with a 10 s SIGKILL
// timer. Synthetic temp books made by init (git.autocommit: true).
import { spawnSync } from "node:child_process";
import {
  closeSync,
  constants,
  existsSync,
  lstatSync,
  openSync,
  readFileSync,
  renameSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { run } from "../../src/cli/main.js";
import { ADOPT_ROWS } from "../../src/core/book/adopt.js";
import { bareSha256 } from "../../src/core/book/ledger.js";
import {
  commitCount,
  git,
  ledger,
  makeBook,
  snapshot,
  tempDir,
} from "../helpers/book.js";
import {
  adoptRun,
  APPROVAL,
  doctorRun,
  guardedWrite,
  io,
  notAdoptable,
  T2,
  T6,
  type Ran,
} from "../helpers/cap097.js";
import { fullSnapshot, mkfifo } from "../helpers/doctor.js";

const MARKER = "ZZMARKER-cap097-strategy";
const bin = fileURLToPath(new URL("../../dist/cli/index.js", import.meta.url));

const fifos: string[] = [];
afterEach(() => {
  // Release any reader left on a FIFO.
  for (const fifo of fifos.splice(0)) {
    try {
      closeSync(openSync(fifo, constants.O_WRONLY | constants.O_NONBLOCK));
    } catch {
      // no reader left
    }
  }
});

/** A new init book with an out-of-band strategy.md holding `bytes`. */
function bookWith(bytes: string | Uint8Array): string {
  const root = makeBook();
  writeFileSync(path.join(root, "strategy.md"), bytes);
  return root;
}

const shown = (r: Ran) => r.stdout + r.stderr;

describe("criterion 5: the out-of-band strategy.md loop", () => {
  it("(a) to (h): doctor T2, a refused write, APPROVAL_REQUIRED, the accepted adopt, a clean doctor and write, then OWNER_EDIT", async () => {
    const bytes = `# strategy\n${MARKER}\n`;
    const root = bookWith(bytes);
    const hex = bareSha256(Buffer.from(bytes));
    const finding = {
      code: "FILE_UNTRACKED",
      message: "the entry is not in the ledger",
      file: "strategy.md",
      hint: T2,
    };

    // (a)
    const doc = await doctorRun(root);
    expect(doc.body.errors.filter((e) => e.file === "strategy.md")).toEqual([
      finding,
    ]);
    expect(shown(doc)).not.toContain(MARKER);

    // (b)
    const before = snapshot(root);
    const refused = await guardedWrite(root);
    expect(refused.code).toBe(2);
    expect(refused.body.errors).toEqual([finding]);
    expect(refused.body.warnings.at(-1)?.hint).toBe(T6);
    expect(snapshot(root)).toEqual(before);
    expect(shown(refused)).not.toContain(MARKER);

    // (c)
    const unapproved = await adoptRun(root, ["strategy.md"], false);
    expect(unapproved.code).toBe(2);
    expect(unapproved.body.errors.map((e) => e.code)).toEqual([
      "APPROVAL_REQUIRED",
    ]);
    expect(snapshot(root)).toEqual(before);
    expect(shown(unapproved)).not.toContain(MARKER);

    // (d)
    const n = ledger(root).length;
    const head = git(root, "rev-parse", "HEAD").trim();
    const commits = commitCount(root);
    const adopted = await adoptRun(root, ["strategy.md"]);
    expect(adopted.code).toBe(0);
    expect(adopted.body.errors).toEqual([]);
    expect(adopted.body.data).toEqual({ seq: n + 1, adopted: ["strategy.md"] });
    expect(
      adopted.body.warnings.filter((w) => w.code === "OUT_OF_BAND_PENDING"),
    ).toEqual([]);
    const entries = ledger(root);
    expect(entries).toHaveLength(n + 1);
    expect(entries.at(-1)).toMatchObject({
      command: "ledger adopt",
      files: [{ path: "strategy.md", sha256: hex }],
      approval: {
        instruction: APPROVAL,
        items: [{ kind: "adopt", id: `strategy.md@sha256:${hex}` }],
      },
    });
    expect((entries.at(-1) as { files: unknown[] }).files).toHaveLength(1);
    expect(
      (entries.at(-1) as { approval: { items: unknown[] } }).approval.items,
    ).toHaveLength(1);
    expect(commitCount(root)).toBe(commits + 1);
    expect(
      git(root, "diff", "--name-only", head, "HEAD")
        .split("\n")
        .filter((l) => l !== "")
        .sort(),
    ).toEqual([".capdesk/ledger.jsonl", "strategy.md"]);
    expect(readFileSync(path.join(root, "strategy.md"), "utf8")).toBe(bytes);
    expect(shown(adopted)).not.toContain(MARKER);

    // (h), text mode
    const text = await run(["doctor", "--book", root], io);
    expect(text.stdout + text.stderr).not.toContain(MARKER);

    // (e)
    expect(
      (await doctorRun(root)).body.errors.filter(
        (e) => e.file === "strategy.md",
      ),
    ).toEqual([]);
    expect((await guardedWrite(root)).code).toBe(0);

    // (f)
    writeFileSync(path.join(root, "strategy.md"), "# edited again\n");
    expect(
      (await doctorRun(root)).body.errors
        .filter((e) => e.file === "strategy.md")
        .map((e) => e.code),
    ).toEqual(["OWNER_EDIT"]);
  }, 10_000);

  it("(h) in text mode: the refused write and the unapproved adopt print no marker", async () => {
    const root = bookWith(`# strategy\n${MARKER}\n`);
    for (const argv of [
      ["doctor", "--book", root],
      ["ledger", "adopt", "strategy.md", "--book", root],
    ]) {
      const r = await run(argv, io);
      expect(r.code).toBe(2);
      expect(r.stdout + r.stderr).not.toContain(MARKER);
    }
  });

  it("(g) the same file moved out of the book instead: the write exits 0", async () => {
    const root = bookWith(`# strategy\n${MARKER}\n`);
    expect((await guardedWrite(root)).code).toBe(2);
    renameSync(
      path.join(root, "strategy.md"),
      path.join(tempDir(), "strategy.md"),
    );
    expect((await guardedWrite(root)).code).toBe(0);
  });
});

describe("criterion 5: an untracked strategy.md that fails rule 6", () => {
  async function refuses(
    root: string,
    row: { message: string; hint: string },
  ): Promise<Ran> {
    const before = snapshot(root);
    const got = await adoptRun(root, ["strategy.md"]);
    expect(got.code).toBe(2);
    expect(got.body.errors).toEqual([notAdoptable("strategy.md", row)]);
    expect(snapshot(root)).toEqual(before);
    return got;
  }

  it("a symlink to a regular file outside the book: the not-regular row", async () => {
    const root = makeBook();
    const target = path.join(tempDir(), "outside.md");
    writeFileSync(target, `# ${MARKER}\n`);
    symlinkSync(target, path.join(root, "strategy.md"));
    const got = await refuses(root, ADOPT_ROWS.notRegular);
    expect(shown(got)).not.toContain(MARKER);
  });

  it("1048577 bytes of valid UTF-8: the too-large row", async () => {
    await refuses(bookWith(Buffer.alloc(1048577, 0x61)), ADOPT_ROWS.tooLarge);
  });

  it("invalid UTF-8 holding a marker: the encoding row, the marker in no output, JSON or text", async () => {
    const root = bookWith(
      Buffer.concat([Buffer.from(`# ${MARKER} `), Buffer.from([0xff])]),
    );
    const got = await refuses(root, ADOPT_ROWS.encoding);
    expect(shown(got)).not.toContain(MARKER);
    const text = await run(
      [
        "ledger",
        "adopt",
        "strategy.md",
        "--approval",
        APPROVAL,
        "--book",
        root,
      ],
      io,
    );
    expect(text.code).toBe(2);
    expect(text.stdout + text.stderr).not.toContain(MARKER);
  });

  it("a FIFO no process writes to: within 10 s, the not-regular row, the FIFO kept, the book unchanged", () => {
    const root = makeBook();
    const fifo = path.join(root, "strategy.md");
    mkfifo(fifo);
    fifos.push(fifo);
    // fullSnapshot never opens the FIFO; the .capdesk mtime moves with the lock.
    const bytesOf = () => {
      const { ".capdesk": _dir, ...rest } = fullSnapshot(root);
      void _dir;
      return rest;
    };
    const before = bytesOf();
    const head = git(root, "rev-parse", "HEAD");
    const commits = commitCount(root);
    const started = Date.now();
    const r = spawnSync(
      process.execPath,
      [
        bin,
        "ledger",
        "adopt",
        "strategy.md",
        "--approval",
        APPROVAL,
        "--book",
        root,
        "--json",
      ],
      { encoding: "utf8", timeout: 10_000, killSignal: "SIGKILL" },
    );
    expect(r.error).toBeUndefined();
    expect(r.signal).toBeNull();
    expect(Date.now() - started).toBeLessThan(10_000);
    expect(r.status).toBe(2);
    expect((JSON.parse(r.stdout) as Ran["body"]).errors).toEqual([
      notAdoptable("strategy.md", ADOPT_ROWS.notRegular),
    ]);
    expect(bytesOf()).toEqual(before);
    expect(git(root, "rev-parse", "HEAD")).toBe(head);
    expect(commitCount(root)).toBe(commits);
    expect(existsSync(path.join(root, ".capdesk/lock"))).toBe(false);
    expect(lstatSync(fifo).isFIFO()).toBe(true);
  }, 30_000);
});

describe("criterion 5: the accepted bounds", () => {
  it.each([
    ["exactly 1048576 bytes", Buffer.alloc(1048576, 0x61)],
    [
      "a file that starts with a UTF-8 BOM",
      Buffer.concat([
        Buffer.from([0xef, 0xbb, 0xbf]),
        Buffer.from("# strategy\n"),
      ]),
    ],
  ])(
    "%s: accepted, the item names the bytes, doctor clean",
    async (_, bytes) => {
      const root = bookWith(bytes);
      const got = await adoptRun(root, ["strategy.md"]);
      expect(got.code).toBe(0);
      expect(got.body.data).toMatchObject({ adopted: ["strategy.md"] });
      expect(
        (ledger(root).at(-1) as { approval: { items: unknown[] } }).approval
          .items,
      ).toEqual([
        { kind: "adopt", id: `strategy.md@sha256:${bareSha256(bytes)}` },
      ]);
      expect(
        Buffer.compare(readFileSync(path.join(root, "strategy.md")), bytes),
      ).toBe(0);
      expect(
        (await doctorRun(root)).body.errors.filter(
          (e) => e.file === "strategy.md",
        ),
      ).toEqual([]);
    },
  );
});
