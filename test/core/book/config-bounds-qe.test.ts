// CAP-066 QE (cap-066-qe): edge cases of the config check's key cut, 200 cap
// and 65536-byte read bound beyond the engineer's tests (ADR-0020 rule 1,
// ADR-0007 Output gf-arch32). Every fixture is synthetic and built in code.
import { execFileSync } from "node:child_process";
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import {
  BOOK_FILE_MAX_BYTES,
  CHECK_ERRORS_MAX,
  configYaml,
  loadConfig,
} from "../../../src/core/book/config.js";
import { tempDir } from "../../helpers/book.js";

const DIST_CONFIG = pathToFileURL(
  path.resolve(import.meta.dirname, "../../../dist/core/book/config.js"),
).href;

const FILE = ".capdesk/config.yaml";
const CUT = "unknown key (key cut to 64 code points)";
const TOO_LARGE = "the config file is larger than 65536 bytes";
const NOT_REGULAR = "the config file is not a regular file";
const INIT = configYaml("auto");
const VALID = {
  schema: 1,
  approval_mode: "chat",
  dispatch: "auto",
  git: { autocommit: true },
};

function withConfig(text: string | Uint8Array): string {
  const root = tempDir();
  mkdirSync(path.join(root, ".capdesk"));
  writeFileSync(path.join(root, FILE), text);
  return root;
}

function errorsOf(text: string | Uint8Array) {
  const result = loadConfig(withConfig(text));
  if (result.ok) throw new Error("expected a refusal");
  return result.errors;
}

const unknown = (field: string) => ({
  code: "CONFIG_INVALID",
  message: "unknown key",
  file: FILE,
  field,
});
const cut = (field: string) => ({
  code: "CONFIG_INVALID",
  message: CUT,
  file: FILE,
  field,
});
const fileOnly = (message: string) => ({
  code: "CONFIG_INVALID",
  message,
  file: FILE,
});
const k = (n: number) => "k".repeat(n);
const names = (n: number) =>
  Array.from({ length: n }, (_, i) => `u${String(i).padStart(3, "0")}`);
const lines = (keys: string[]) => keys.map((n) => `${n}: 1\n`).join("");
/** An explicit double-quoted key, so any character can sit in it. */
const explicit = (yamlEscaped: string) => `? "${yamlEscaped}"\n: 1\n`;

/** INIT plus one comment line, padded to exactly `size` bytes; `tail` ends the comment. */
function padded(size: number, tail = ""): string {
  const room = size - Buffer.byteLength(INIT) - Buffer.byteLength(`#${tail}\n`);
  const text = `${INIT}#${"x".repeat(room)}${tail}\n`;
  expect(Buffer.byteLength(text)).toBe(size);
  return text;
}

describe("QE: the exported constants hold the ADR values", () => {
  it("BOOK_FILE_MAX_BYTES is 65536 and CHECK_ERRORS_MAX is 200", () => {
    expect(BOOK_FILE_MAX_BYTES).toBe(65536);
    expect(CHECK_ERRORS_MAX).toBe(200);
  });
});

describe("QE: the cut counts code points, not UTF-16 code units", () => {
  it("keeps 63 k plus one astral character whole (64 code points, 65 units)", () => {
    const key = `${k(63)}\u{1F600}`;
    expect(key).toHaveLength(65);
    expect(errorsOf(`${INIT}${key}: 1\n`)).toEqual([unknown(key)]);
  });

  it("keeps 64 astral characters whole (128 code units)", () => {
    const key = "\u{1F600}".repeat(64);
    expect(errorsOf(`${INIT}${key}: 1\n`)).toEqual([unknown(key)]);
  });

  it("cuts 65 astral characters to 64 of them, well formed", () => {
    const [problem, ...rest] = errorsOf(
      `${INIT}${"\u{1F600}".repeat(65)}: 1\n`,
    );
    expect(rest).toEqual([]);
    expect(problem).toEqual(cut(`${"\u{1F600}".repeat(64)}...`));
    expect(problem?.field?.isWellFormed()).toBe(true);
  });

  it("drops an astral character that is the 65th code point whole", () => {
    const [problem] = errorsOf(`${INIT}${k(64)}\u{1F600}: 1\n`);
    expect(problem).toEqual(cut(`${k(64)}...`));
    expect(problem?.field?.isWellFormed()).toBe(true);
  });

  it("counts a combining mark as its own code point", () => {
    // 32 x (e + U+0301) is 64 code points: kept whole.
    const whole = "é".repeat(32);
    expect(errorsOf(`${INIT}${whole}: 1\n`)).toEqual([unknown(whole)]);
    // 32 x (e + U+0301) + e + U+0301 is 66: the cut keeps 64 code points.
    expect(errorsOf(`${INIT}${whole}é: 1\n`)).toEqual([cut(`${whole}...`)]);
    // 63 k + e + U+0301: the mark is the 65th code point and is dropped.
    expect(errorsOf(`${INIT}${k(63)}é: 1\n`)).toEqual([cut(`${k(63)}e...`)]);
  });

  it("cuts a key whose LF falls inside the first 64 code points", () => {
    const errors = errorsOf(
      `${INIT}${explicit(`${k(40)}\\ncapdesk: OK: forged ${k(40)}`)}`,
    );
    expect(errors).toEqual([cut(`${k(40)}\ncapdesk: OK: forged ${k(3)}...`)]);
  });

  it("cuts a nested key under git. by code point too", () => {
    const text = INIT.replace(
      '"autocommit": true',
      `"autocommit": true\n  ${"\u{1F600}".repeat(65)}: 1`,
    );
    expect(errorsOf(text)).toEqual([cut(`git.${"\u{1F600}".repeat(64)}...`)]);
  });

  it("gives the same cut result on repeated loads (NFR-01)", () => {
    const root = withConfig(`${INIT}${k(70)}a: 1\n${k(70)}b: 1\n`);
    expect(loadConfig(root)).toEqual(loadConfig(root));
  });
});

describe("QE: the 200 cap at 199, 200 and 201", () => {
  it("199 unknown keys give 199 problems, no count problem", () => {
    expect(errorsOf(`${INIT}${lines(names(199))}`)).toEqual(
      names(199).map((n) => unknown(n)),
    );
  });

  it("199 unknown keys plus one missing key give 200, no count problem", () => {
    const noDispatch = INIT.split("\n")
      .filter((line) => !line.startsWith('"dispatch"'))
      .join("\n");
    const errors = errorsOf(`${noDispatch}${lines(names(199))}`);
    expect(errors).toHaveLength(200);
    expect(errors[0]).toMatchObject({
      field: "dispatch",
      message: "missing key",
    });
    expect(errors.at(-1)).toEqual(unknown("u198"));
  });

  it("201 keys that all cut to one value give 200 equal problems and the count", () => {
    const keys = Array.from(
      { length: 201 },
      (_, i) => `${k(64)}${String(i).padStart(3, "0")}`,
    );
    const errors = errorsOf(`${INIT}${lines(keys)}`);
    expect(errors).toHaveLength(201);
    expect(errors.slice(0, 200)).toEqual(
      Array.from({ length: 200 }, () => cut(`${k(64)}...`)),
    );
    expect(errors[200]).toEqual(
      fileOnly("the config file has 201 faults; only the first 200 are listed"),
    );
  });

  it("the count problem is last even when cut keys sort after it would", () => {
    // Keys starting with `~` sort after every `u` key; the count still ends the list.
    const keys = [...names(200), `~${k(70)}`];
    const errors = errorsOf(`${INIT}${lines(keys)}`);
    expect(errors).toHaveLength(201);
    expect(errors.slice(0, 200)).toEqual(names(200).map((n) => unknown(n)));
    expect(errors[200]).toEqual(
      fileOnly("the config file has 201 faults; only the first 200 are listed"),
    );
  });
});

describe("QE: the 65536-byte bound at 65535, 65536 and 65537", () => {
  it("accepts 65535 bytes", () => {
    expect(loadConfig(withConfig(padded(65535)))).toEqual({
      ok: true,
      config: VALID,
    });
  });

  it("accepts 65536 bytes that end in a 4-byte character (no truncation)", () => {
    expect(loadConfig(withConfig(padded(65536, "\u{1F600}")))).toEqual({
      ok: true,
      config: VALID,
    });
  });

  it("refuses 65537 bytes whose last character straddles the bound as too large, not bad UTF-8", () => {
    // No final LF: the 4-byte character is bytes 65533..65536 (0-based), so
    // the first 65536 bytes end inside it and would not decode.
    const room = 65537 - Buffer.byteLength(INIT) - 1 - 4;
    const text = `${INIT}#${"x".repeat(room)}\u{1F600}`;
    expect(Buffer.byteLength(text)).toBe(65537);
    expect(() =>
      new TextDecoder("utf-8", { fatal: true }).decode(
        Buffer.from(text).subarray(0, 65536),
      ),
    ).toThrow();
    expect(errorsOf(text)).toEqual([fileOnly(TOO_LARGE)]);
  });

  it("refuses a file far over the bound with the same one problem", () => {
    expect(errorsOf(new Uint8Array(4 * 65536).fill(0x20))).toEqual([
      fileOnly(TOO_LARGE),
    ]);
  });

  it("still reports an empty file as at main, not as too large", () => {
    const errors = errorsOf("");
    expect(errors).toHaveLength(1);
    expect(errors[0]?.message).not.toBe(TOO_LARGE);
  });
});

describe("QE: lstat still runs first on a FIFO, a symlink and a directory", () => {
  const notRegular = { ok: false, errors: [fileOnly(NOT_REGULAR)] };

  it("refuses a FIFO as not a regular file without blocking on open", () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".capdesk"));
    execFileSync("mkfifo", [path.join(root, FILE)]);
    // A blocking open of a FIFO with no writer would hang this worker past any
    // test timeout, so the load runs in a child (the built dist/ that the
    // globalSetup makes from src/) under a hard kill timeout.
    const script = [
      `const { loadConfig } = await import(${JSON.stringify(DIST_CONFIG)});`,
      `process.stdout.write(JSON.stringify(loadConfig(${JSON.stringify(root)})));`,
    ].join("\n");
    const out = execFileSync(
      process.execPath,
      ["--input-type=module", "-e", script],
      { encoding: "utf8", timeout: 10_000, killSignal: "SIGKILL" },
    );
    expect(JSON.parse(out)).toEqual(notRegular);
    expect(loadConfig(root)).toEqual(notRegular);
  }, 20_000);

  it("refuses a symlink to a small valid config as not a regular file", () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".capdesk"));
    writeFileSync(path.join(root, "real.yaml"), INIT);
    symlinkSync(path.join(root, "real.yaml"), path.join(root, FILE));
    expect(loadConfig(root)).toEqual(notRegular);
  });

  it("refuses a dangling symlink as not a regular file, not missing", () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".capdesk"));
    symlinkSync(path.join(root, "nowhere.yaml"), path.join(root, FILE));
    expect(loadConfig(root)).toEqual(notRegular);
  });

  it("refuses a symlink to a directory as not a regular file", () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".capdesk"));
    mkdirSync(path.join(root, "dir"));
    symlinkSync(path.join(root, "dir"), path.join(root, FILE));
    expect(loadConfig(root)).toEqual(notRegular);
  });

  it("refuses a directory as not a regular file", () => {
    const root = tempDir();
    mkdirSync(path.join(root, FILE), { recursive: true });
    expect(loadConfig(root)).toEqual(notRegular);
  });

  it("still reports a missing file as missing", () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".capdesk"));
    expect(loadConfig(root)).toEqual({
      ok: false,
      errors: [fileOnly("the config file is missing")],
    });
  });
});
