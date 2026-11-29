// QE break tests for Security/NFR M3 (CAP-012 after CAP-066, subtask cap-012-qe2):
// an approval_mode problem goes through the config check's one sort, CAP-066's
// key cut and its 200-problem cap, like every other problem (ADR-0012, ADR-0020
// rule 1, ADR-0007 Output). The value is never echoed. Fixtures are built in code.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../../../src/core/book/config.js";
import { stringifyBook } from "../../../src/core/model/yaml.js";
import { tempDir } from "../../helpers/book.js";

const FILE = ".capdesk/config.yaml";
const PROBE = "ZQXJ-probe";
const MODE = {
  code: "APPROVAL_MODE_UNSUPPORTED",
  message: "approval_mode is not a supported value",
  file: FILE,
  field: "approval_mode",
  hint: "allowed: chat",
};
const unknown = (field: string) => ({
  code: "CONFIG_INVALID",
  message: "unknown key",
  file: FILE,
  field,
});
const countMessage = (n: number) => ({
  code: "CONFIG_INVALID",
  message: `the config file has ${n} faults; only the first 200 are listed`,
  file: FILE,
});

function keys(prefix: string, n: number): string[] {
  return Array.from(
    { length: n },
    (_, i) => `${prefix}${String(i).padStart(3, "0")}`,
  );
}

function errorsOf(config: Record<string, unknown>) {
  const root = tempDir();
  mkdirSync(path.join(root, ".capdesk"));
  writeFileSync(path.join(root, FILE), stringifyBook(config));
  const result = loadConfig(root);
  if (result.ok) throw new Error("expected a refusal");
  return result.errors;
}

function config(mode: unknown, extra: string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {
    schema: 1,
    approval_mode: mode,
    dispatch: "auto",
    git: { autocommit: true },
  };
  for (const k of extra) out[k] = 1;
  return out;
}

describe("approval_mode inside the config cap (M3)", () => {
  it("205 problems, approval_mode sorting first: it is listed, then 199 unknown keys and the count", () => {
    const errors = errorsOf(config(PROBE, keys("z", 204)));
    expect(errors).toHaveLength(201);
    expect(errors[0]).toEqual(MODE);
    expect(errors.slice(1, 200)).toEqual(keys("z", 199).map(unknown));
    expect(errors[200]).toEqual(countMessage(205));
    expect(JSON.stringify(errors)).not.toContain("ZQXJ");
  });

  it("205 problems, approval_mode sorting last: it falls past the cap like any problem", () => {
    const errors = errorsOf(config(PROBE, keys("a", 204)));
    expect(errors).toHaveLength(201);
    expect(errors.slice(0, 200)).toEqual(keys("a", 200).map(unknown));
    expect(errors[200]).toEqual(countMessage(205));
    expect(errors.some((e) => e.code === "APPROVAL_MODE_UNSUPPORTED")).toBe(
      false,
    );
  });

  it("exactly 200 problems with approval_mode: all listed, no count line", () => {
    const errors = errorsOf(config("tty", keys("m", 199)));
    expect(errors).toHaveLength(200);
    expect(errors[0]).toEqual(MODE);
    expect(errors.some((e) => e.message.includes("faults"))).toBe(false);
  });

  it("201 problems with approval_mode: 200 listed plus the count line", () => {
    const errors = errorsOf(config("tty", keys("m", 200)));
    expect(errors).toHaveLength(201);
    expect(errors[0]).toEqual(MODE);
    expect(errors[200]).toEqual(countMessage(201));
  });

  it("a cut unknown key and approval_mode: both, sorted by field, the key cut to 64 code points", () => {
    const long = `${"b".repeat(70)}`;
    const errors = errorsOf(config(PROBE, [long]));
    expect(errors).toEqual([
      MODE,
      {
        code: "CONFIG_INVALID",
        message: "unknown key (key cut to 64 code points)",
        file: FILE,
        field: `${"b".repeat(64)}...`,
      },
    ]);
  });

  it("a missing approval_mode among 204 unknown keys stays CONFIG_INVALID missing key", () => {
    const c = config("chat", keys("z", 204));
    delete c.approval_mode;
    const errors = errorsOf(c);
    expect(errors).toHaveLength(201);
    expect(errors[0]).toEqual({
      code: "CONFIG_INVALID",
      message: "missing key",
      file: FILE,
      field: "approval_mode",
    });
    expect(errors[200]).toEqual(countMessage(205));
  });

  it("approval_mode and dispatch both wrong among unknown keys: one problem each, no value echoed", () => {
    const c = config(PROBE, keys("z", 3));
    c.dispatch = PROBE;
    const errors = errorsOf(c);
    expect(errors.map((e) => [e.code, e.field])).toEqual([
      ["APPROVAL_MODE_UNSUPPORTED", "approval_mode"],
      ["DISPATCH_SETTING_INVALID", "dispatch"],
      ["CONFIG_INVALID", "z000"],
      ["CONFIG_INVALID", "z001"],
      ["CONFIG_INVALID", "z002"],
    ]);
    expect(JSON.stringify(errors)).not.toContain("ZQXJ");
  });
});
