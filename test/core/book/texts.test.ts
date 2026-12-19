// CAP-028 T1: which stored digest and profile are current (the newest ledger entry
// that stores the kind), and strategy.md as it is on disk. Synthetic data only.
import {
  mkdirSync,
  readFileSync,
  rmSync,
  truncateSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { bookTexts } from "../../../src/core/book/texts.js";
import { makeBook, recordHandEdit } from "../../helpers/book.js";
import { add, ID, openBook, store, verdictOn } from "../../helpers/cap025.js";
import { testWrite } from "../../helpers/doctor.js";
import { runJson } from "../../helpers/run-book.js";

const digest = (name: string) => `reports/strategy-digest/${name}.md`;
const NEW = "2026-11-02-0002";
const OLD = "2026-11-27-0001";
const found = (name: string, text: string) => ({
  ok: true,
  value: { state: "found", name, text },
});
const current = (root: string) => bookTexts(root).report("strategy-digest");

/** A digest of a later as-of, then a newer one with an earlier as-of. */
function twoDigests(): string {
  const root = makeBook();
  testWrite(root, { [digest(OLD)]: "# first\n" });
  testWrite(root, { [digest(NEW)]: "# second\n" });
  return root;
}
const modified = (file: string, message: string) => ({
  ok: false,
  errors: [
    {
      code: "FILE_MODIFIED",
      message,
      file,
      hint: "restore it from git; ledger adopt cannot record a change to this file",
    },
  ],
});
const missing = (file: string) => ({
  ok: false,
  errors: [
    {
      code: "FILE_MISSING",
      message: "a ledgered file is missing",
      file,
      hint: "restore it from git; capdesk doctor names the path",
    },
  ],
});

describe("the current report", () => {
  it("is the newest entry's, whatever its as-of; an older one is found by name", () => {
    const texts = bookTexts(twoDigests());
    expect(texts.report("strategy-digest")).toEqual(found(NEW, "# second\n"));
    expect(texts.report("strategy-digest", OLD)).toEqual(
      found(OLD, "# first\n"),
    );
    expect(texts.report("strategy-digest", "2026-11-27-0009")).toEqual({
      ok: true,
      value: { state: "none" },
    });
  });

  it("keeps the two kinds apart, and ignores a name outside the form", () => {
    const root = makeBook();
    testWrite(root, {
      "reports/profile/2026-11-27-0001.md": "# profile\n",
      "reports/strategy-digest/notes.md": "# other\n",
    });
    expect(current(root)).toEqual({ ok: true, value: { state: "none" } });
    expect(bookTexts(root).report("profile")).toEqual(
      found(OLD, "# profile\n"),
    );
  });

  it("counts a digest from an abandoned run", async () => {
    const root = await openBook();
    store(root, ID, digest(OLD), "strategy-digest", "# kept\n");
    expect((await runJson(root, "run", "abandon", ID)).code).toBe(0);
    expect(current(root)).toEqual(found(OLD, "# kept\n"));
  });

  it("counts a digest whose run later got a Compliance FAIL", async () => {
    const root = await openBook();
    store(root, ID, digest(OLD), "strategy-digest", "# judged\n");
    add(root, ID, "verdicts", verdictOn(digest(OLD), "FAIL", ["a reason"]));
    expect(current(root)).toEqual(found(OLD, "# judged\n"));
  });

  it("other bytes: one FILE_MODIFIED, never the older file", () => {
    const root = twoDigests();
    writeFileSync(path.join(root, digest(NEW)), "# sec0nd\n");
    expect(current(root)).toEqual(
      modified(digest(NEW), "the file differs from its ledger entry"),
    );
  });

  it("not a regular file: one FILE_MODIFIED", () => {
    const root = twoDigests();
    rmSync(path.join(root, digest(NEW)));
    mkdirSync(path.join(root, digest(NEW)));
    expect(current(root)).toEqual(
      modified(digest(NEW), "the ledgered path is not a regular file"),
    );
  });

  it("not UTF-8: one FILE_MODIFIED", () => {
    const root = makeBook();
    testWrite(root, { [digest(OLD)]: new Uint8Array([0x23, 0xff]) });
    expect(current(root)).toEqual(
      modified(digest(OLD), "the file is not valid UTF-8"),
    );
  });

  it("larger than any stored file: one FILE_MODIFIED", () => {
    const root = twoDigests();
    truncateSync(path.join(root, digest(NEW)), 16777217);
    expect(current(root)).toEqual(
      modified(digest(NEW), "the ledgered file is larger than 16777216 bytes"),
    );
  });

  it("gone: one FILE_MISSING, with an older one present", () => {
    const root = twoDigests();
    rmSync(path.join(root, digest(NEW)));
    expect(current(root)).toEqual(missing(digest(NEW)));
  });

  it("a ledger cut short against git HEAD is broken", () => {
    const root = twoDigests();
    const file = path.join(root, ".capdesk/ledger.jsonl");
    const lines = readFileSync(file, "utf8").split("\n");
    writeFileSync(file, `${lines.slice(0, -2).join("\n")}\n`);
    expect(current(root)).toEqual({ ok: true, value: { state: "broken" } });
  });
});

describe("strategy()", () => {
  const strategy = (root: string) => bookTexts(root).strategy();
  const at = (root: string) => path.join(root, "strategy.md");
  const book = () => {
    const root = makeBook();
    testWrite(root, { "strategy.md": "# mine\n" });
    return root;
  };
  const refused = (message: string, hint: string) => ({
    ok: false,
    errors: [{ code: "FILE_MODIFIED", message, file: "strategy.md", hint }],
  });

  it("gives the file as it is on disk, a pending edit too", () => {
    const root = book();
    expect(strategy(root)).toEqual(found("strategy", "# mine\n"));
    writeFileSync(at(root), "# edited\n");
    expect(strategy(root)).toEqual(found("strategy", "# edited\n"));
  });

  it("none when never stored, or when the ledger records its removal", () => {
    expect(strategy(makeBook())).toEqual({
      ok: true,
      value: { state: "none" },
    });
    const root = book();
    rmSync(at(root));
    recordHandEdit(root, "strategy.md");
    expect(strategy(root)).toEqual({ ok: true, value: { state: "none" } });
  });

  it("gone but ledgered: FILE_MISSING; with a broken ledger: broken", () => {
    const root = book();
    rmSync(at(root));
    expect(strategy(root)).toEqual(missing("strategy.md"));
    writeFileSync(path.join(root, ".capdesk/ledger.jsonl"), "");
    expect(strategy(root)).toEqual({ ok: true, value: { state: "broken" } });
  });

  it("too large, not regular, not UTF-8: one FILE_MODIFIED each", () => {
    const root = book();
    truncateSync(at(root), 1048577);
    expect(strategy(root)).toEqual(
      refused(
        "strategy.md is larger than 1048576 bytes",
        "the limit is 1048576 bytes (1 MiB); shorten it, or restore it from git",
      ),
    );
    writeFileSync(at(root), new Uint8Array([0xff]));
    expect(strategy(root)).toEqual(
      refused(
        "strategy.md is not valid UTF-8",
        "save it as UTF-8, or restore it from git, then run the command again",
      ),
    );
    rmSync(at(root));
    mkdirSync(at(root));
    expect(strategy(root)).toEqual(
      refused(
        "strategy.md is not a regular file that can be read",
        "restore it from git, or move it out of the book if it is new, then run the command again",
      ),
    );
  });
});
