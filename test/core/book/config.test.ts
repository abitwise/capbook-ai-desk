import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { configYaml, loadConfig } from "../../../src/core/book/config.js";
import { parseBook, stringifyBook } from "../../../src/core/model/yaml.js";
import { tempDir } from "../../helpers/book.js";

const FILE = ".capdesk/config.yaml";

/** A book dir whose config file holds `text`. */
function withConfig(text: string | Uint8Array): string {
  const root = tempDir();
  mkdirSync(path.join(root, ".capdesk"));
  writeFileSync(path.join(root, FILE), text);
  return root;
}

const valid = {
  schema: 1,
  approval_mode: "chat",
  dispatch: "auto",
  git: { autocommit: true },
};
const noGit = { schema: 1, approval_mode: "chat", dispatch: "auto" };

const fields = (root: string) => {
  const result = loadConfig(root);
  return result.ok
    ? []
    : result.errors.map((e) => ({ code: e.code, field: e.field }));
};

describe("config schema 1 (ADR-0020 decision 1)", () => {
  it("writes the 4 keys explicitly, in schema order", () => {
    expect(configYaml("role-load")).toBe(
      stringifyBook({ ...valid, dispatch: "role-load" }),
    );
    expect(parseBook(configYaml("auto"))).toEqual({ ok: true, value: valid });
  });

  it("accepts the file init writes", () => {
    expect(loadConfig(withConfig(configYaml("auto")))).toEqual({
      ok: true,
      config: valid,
    });
  });

  it("refuses an extra key, naming it", () => {
    const root = withConfig(stringifyBook({ ...valid, harness: "claude" }));
    expect(loadConfig(root)).toEqual({
      ok: false,
      errors: [
        {
          code: "CONFIG_INVALID",
          message: "unknown key",
          file: FILE,
          field: "harness",
        },
      ],
    });
  });

  it("refuses a missing key, naming it", () => {
    expect(fields(withConfig(stringifyBook(noGit)))).toEqual([
      { code: "CONFIG_INVALID", field: "git" },
    ]);
  });

  it("lists every fault, sorted by field", () => {
    expect(fields(withConfig(stringifyBook({ ...noGit, harness: 1 })))).toEqual(
      [
        { code: "CONFIG_INVALID", field: "git" },
        { code: "CONFIG_INVALID", field: "harness" },
      ],
    );
  });

  it("names nested fields with dots", () => {
    const text = stringifyBook({ ...valid, git: { extra: 1 } });
    expect(fields(withConfig(text))).toEqual([
      { code: "CONFIG_INVALID", field: "git.autocommit" },
      { code: "CONFIG_INVALID", field: "git.extra" },
    ]);
  });

  it("refuses a wrong type and a schema other than 1", () => {
    const text = stringifyBook({
      ...valid,
      schema: 2,
      git: { autocommit: "yes" },
    });
    expect(fields(withConfig(text))).toEqual([
      { code: "CONFIG_INVALID", field: "git.autocommit" },
      { code: "CONFIG_INVALID", field: "schema" },
    ]);
  });

  it("gives dispatch its own code and hint", () => {
    const root = withConfig(stringifyBook({ ...valid, dispatch: "spawn" }));
    const result = loadConfig(root);
    expect(result).toMatchObject({
      ok: false,
      errors: [
        {
          code: "DISPATCH_SETTING_INVALID",
          file: FILE,
          field: "dispatch",
          hint: "allowed: auto, role-load",
        },
      ],
    });
  });

  it("refuses an approval_mode other than chat as APPROVAL_MODE_UNSUPPORTED (CAP-012)", () => {
    const root = withConfig(stringifyBook({ ...valid, approval_mode: "tty" }));
    expect(fields(root)).toEqual([
      { code: "APPROVAL_MODE_UNSUPPORTED", field: "approval_mode" },
    ]);
  });

  it.each([
    ["unparseable YAML", "a: ["],
    ["invalid UTF-8", new Uint8Array([0x73, 0x3a, 0x20, 0xff, 0x0a])],
    ["a document that is not a map", "- 1\n"],
  ])("refuses %s with file and no field", (_, text) => {
    const result = loadConfig(withConfig(text));
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatchObject({
      code: "CONFIG_INVALID",
      file: FILE,
    });
    expect(result.errors[0]).not.toHaveProperty("field");
  });

  it("refuses a deleted config with file and no field", () => {
    const root = tempDir();
    expect(loadConfig(root)).toEqual({
      ok: false,
      errors: [
        {
          code: "CONFIG_INVALID",
          message: "the config file is missing",
          file: FILE,
        },
      ],
    });
  });

  it("never echoes a value from the file in message or hint", () => {
    const root = withConfig(
      stringifyBook({ ...valid, dispatch: "evil-text", git: "evil-text" }),
    );
    const result = loadConfig(root);
    expect(JSON.stringify(result)).not.toContain("evil-text");
  });

  it.each([
    ["an outside file", () => path.join(tempDir(), "outside.yaml")],
    ["a file inside the book", (root: string) => path.join(root, "real.yaml")],
  ])(
    "refuses a config that is a symlink to %s, with file, no field and none of its keys (NFR-14)",
    (_, target) => {
      const root = tempDir();
      mkdirSync(path.join(root, ".capdesk"));
      const real = target(root);
      writeFileSync(real, stringifyBook({ ...valid, smuggled_key: "x" }));
      symlinkSync(real, path.join(root, FILE));
      const result = loadConfig(root);
      expect(result).toEqual({
        ok: false,
        errors: [
          {
            code: "CONFIG_INVALID",
            message: "the config file is not a regular file",
            file: FILE,
          },
        ],
      });
      expect(JSON.stringify(result)).not.toContain("smuggled_key");
    },
  );

  it("refuses a config path that is a directory as not a regular file", () => {
    const root = tempDir();
    mkdirSync(path.join(root, FILE), { recursive: true });
    expect(loadConfig(root)).toMatchObject({
      ok: false,
      errors: [{ message: "the config file is not a regular file" }],
    });
  });
});
