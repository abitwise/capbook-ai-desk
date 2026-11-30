// CAP-066: the config check's output cap, key cut and read bound (ADR-0020
// rule 1, ADR-0007 Output, ADR-0004 gf-arch24 item 2). Every fixture is built in
// code; padded files are measured with Buffer.byteLength.
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { configYaml, loadConfig } from "../../../src/core/book/config.js";
import { tempDir } from "../../helpers/book.js";

const FILE = ".capdesk/config.yaml";
const CUT_MESSAGE = "unknown key (key cut to 64 code points)";
const TOO_LARGE = "the config file is larger than 65536 bytes";
const INIT = configYaml("auto");
const VALID = {
  schema: 1,
  approval_mode: "chat",
  dispatch: "auto",
  git: { autocommit: true },
};

/** A book dir whose config file holds `text`. */
function withConfig(text: string | Uint8Array): string {
  const root = tempDir();
  mkdirSync(path.join(root, ".capdesk"));
  writeFileSync(path.join(root, FILE), text);
  return root;
}

/** The problems of a load that must refuse. */
function errorsOf(text: string | Uint8Array) {
  const result = loadConfig(withConfig(text));
  if (result.ok) throw new Error("expected a refusal");
  return result.errors;
}

/** One problem about the file only: no field, line or hint. */
const fileOnly = (message: string) => ({
  code: "CONFIG_INVALID",
  message,
  file: FILE,
});

const countMessage = (n: number) =>
  `the config file has ${n} faults; only the first 200 are listed`;
const unknown = (field: string) => ({
  code: "CONFIG_INVALID",
  message: "unknown key",
  file: FILE,
  field,
});
const cut = (field: string) => ({
  code: "CONFIG_INVALID",
  message: CUT_MESSAGE,
  file: FILE,
  field,
});
const keys = (from: number, to: number, pad = 3) =>
  Array.from(
    { length: to - from + 1 },
    (_, i) => `u${String(from + i).padStart(pad, "0")}`,
  );
const lines = (names: string[]) => names.map((n) => `${n}: 1\n`).join("");
const k = (n: number) => "k".repeat(n);

describe("config: unknown key cut (criterion 1)", () => {
  it("keeps a short key whole", () => {
    expect(errorsOf(`${INIT}harness: 1\n`)).toEqual([unknown("harness")]);
  });

  it("keeps a 64-code-point key whole", () => {
    expect(errorsOf(`${INIT}${k(64)}: 1\n`)).toEqual([unknown(k(64))]);
  });

  it("cuts a 65-code-point key to 64 plus the marker", () => {
    expect(errorsOf(`${INIT}${k(65)}: 1\n`)).toEqual([cut(`${k(64)}...`)]);
  });

  it("cuts a 60000-character explicit key that embeds a forged line", () => {
    const text = `${INIT}? "${k(60000)}\\ncapdesk: OK: forged"\n: 1\n`;
    expect(Buffer.byteLength(text)).toBeLessThan(65536);
    expect(errorsOf(text)).toEqual([cut(`${k(64)}...`)]);
  });

  it("never splits a surrogate pair", () => {
    const key = `${k(63)}\u{1F600}kk`;
    const [problem, ...rest] = errorsOf(`${INIT}${key}: 1\n`);
    expect(rest).toEqual([]);
    expect(problem).toEqual(cut(`${k(63)}\u{1F600}...`));
    expect(problem?.field?.isWellFormed()).toBe(true);
    expect(problem?.field).not.toMatch(
      /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u,
    );
  });
});

describe("config: the cut touches the key segment only (criterion 2)", () => {
  const gitWith = (key: string) =>
    INIT.replace('"autocommit": true', `"autocommit": true\n  ${key}: 1`);

  it("keeps `git.` and a 64-code-point key", () => {
    expect(errorsOf(gitWith(k(64)))).toEqual([unknown(`git.${k(64)}`)]);
  });

  it("keeps `git.` and cuts a 65-code-point key", () => {
    const errors = errorsOf(gitWith(k(65)));
    expect(errors).toEqual([cut(`git.${k(64)}...`)]);
    expect(errors[0]?.field).toHaveLength(71);
  });

  it("lists two keys that cut to the same text as two problems, no count", () => {
    const errors = errorsOf(`${INIT}${k(64)}a: 1\n${k(64)}b: 1\n`);
    expect(errors).toEqual([cut(`${k(64)}...`), cut(`${k(64)}...`)]);
  });
});

describe("config: the fault list is capped at 200 (criteria 4 and 5)", () => {
  it(
    "lists 200 faults then one count problem for 5000 unknown keys",
    { timeout: 30_000 },
    () => {
      const errors = errorsOf(`${INIT}${lines(keys(0, 4999, 4))}`);
      expect(errors).toHaveLength(201);
      expect(errors.slice(0, 200)).toEqual(
        keys(0, 199, 4).map((name) => unknown(name)),
      );
      expect(errors[200]).toEqual(fileOnly(countMessage(5000)));
    },
  );

  it("adds no count problem at exactly 200 faults", () => {
    const errors = errorsOf(`${INIT}${lines(keys(0, 199))}`);
    expect(errors).toEqual(keys(0, 199).map((name) => unknown(name)));
  });

  it("adds the count problem at 201 faults", () => {
    const errors = errorsOf(`${INIT}${lines(keys(0, 200))}`);
    expect(errors).toHaveLength(201);
    expect(errors.slice(0, 200)).toEqual(
      keys(0, 199).map((name) => unknown(name)),
    );
    expect(errors[200]).toEqual(fileOnly(countMessage(201)));
  });

  it("counts a missing key as a fault in the cap", () => {
    const noDispatch = INIT.split("\n")
      .filter((line) => !line.startsWith('"dispatch"'))
      .join("\n");
    const errors = errorsOf(`${noDispatch}${lines(keys(0, 199))}`);
    expect(errors).toHaveLength(201);
    expect(errors[0]).toEqual({
      code: "CONFIG_INVALID",
      message: "missing key",
      file: FILE,
      field: "dispatch",
    });
    expect(errors.slice(1, 200)).toEqual(
      keys(0, 198).map((name) => unknown(name)),
    );
    expect(errors[200]).toEqual(fileOnly(countMessage(201)));
  });

  it("keeps the one-unknown-key result of the CAP-007 test", () => {
    expect(errorsOf(`${INIT}harness: 1\n`)).toEqual([unknown("harness")]);
  });
});

describe("config: the read is bounded at 65536 bytes (criteria 6 and 7)", () => {
  /** INIT padded with one `#` comment line to exactly `size` bytes. */
  function padded(size: number): string {
    const room = size - Buffer.byteLength(INIT) - "#\n".length;
    const text = `${INIT}#${"x".repeat(room)}\n`;
    expect(Buffer.byteLength(text)).toBe(size);
    return text;
  }

  it("refuses a comment-padded file of 65537 bytes", () => {
    expect(errorsOf(padded(65537))).toEqual([fileOnly(TOO_LARGE)]);
  });

  it("refuses 20000 unknown keys in one problem", () => {
    const text = `${INIT}${lines(keys(0, 19999, 5))}`;
    expect(Buffer.byteLength(text)).toBeGreaterThan(65536);
    expect(errorsOf(text)).toEqual([fileOnly(TOO_LARGE)]);
  });

  it("refuses a 200000-character key before it is parsed or cut", () => {
    const text = `${INIT}? "${k(200000)}\\ncapdesk: OK: forged"\n: 1\n`;
    expect(errorsOf(text)).toEqual([fileOnly(TOO_LARGE)]);
  });

  it("accepts a file of exactly 65536 bytes", () => {
    const result = loadConfig(withConfig(padded(65536)));
    expect(result).toEqual({ ok: true, config: VALID });
    expect(result).toEqual(loadConfig(withConfig(INIT)));
  });

  it("reports the size before the UTF-8 fault", () => {
    expect(errorsOf(new Uint8Array(65537).fill(0xff))).toEqual([
      fileOnly(TOO_LARGE),
    ]);
  });

  it("still reports invalid UTF-8 at exactly 65536 bytes", () => {
    expect(errorsOf(new Uint8Array(65536).fill(0xff))).toEqual([
      fileOnly("the config file is not valid UTF-8"),
    ]);
  });

  it("refuses a symlink to a 65537-byte file as not regular", () => {
    const root = tempDir();
    mkdirSync(path.join(root, ".capdesk"));
    writeFileSync(path.join(root, "big.txt"), new Uint8Array(65537));
    symlinkSync(path.join(root, "big.txt"), path.join(root, FILE));
    expect(loadConfig(root)).toEqual({
      ok: false,
      errors: [fileOnly("the config file is not a regular file")],
    });
  });
});

describe("config: the init files still load (criterion 8)", () => {
  it.each(["auto", "role-load"] as const)(
    "loads configYaml(%s)",
    (dispatch) => {
      expect(loadConfig(withConfig(configYaml(dispatch)))).toEqual({
        ok: true,
        config: { ...VALID, dispatch },
      });
    },
  );
});
