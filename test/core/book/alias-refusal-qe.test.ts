// CAP-075 QE (cap-075-qe): the callers of parseBook on a hand-made alias, in
// forms the dev tests do not use, and the state.yaml route into the store path.
// Each caller keeps its existing code; no anchor name reaches a result
// (ADR-0001 "YAML aliases (gf-arch42)", owner-approved 2026-11-29).
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../../../src/core/book/config.js";
import { readHeads } from "../../../src/core/book/versions.js";
import type { WriteContext } from "../../../src/core/book/writer.js";
import { parseBook } from "../../../src/core/model/yaml.js";
import { storeScopedVersion } from "../../../src/core/positions/store.js";
import {
  HOST,
  makeBook,
  NOW,
  recordHandEdit,
  snapshot,
} from "../../helpers/book.js";
import { importOrigin, put } from "../../helpers/versions.js";

const CONFIG = ".capdesk/config.yaml";
const STATE = ".capdesk/state.yaml";
const ALIAS_MESSAGE =
  "the config file is not valid YAML: YAML aliases (*name) are not allowed";
const ctx: WriteContext = {
  command: "test write",
  profile: "interactive",
  run: null,
  now: NOW,
  pid: process.pid,
  host: HOST,
};

describe("config.yaml: the alias's line in other forms", () => {
  it.each([
    [
      "a flow map under git",
      'schema: &ZZMARK 1\n"approval_mode": "chat"\n"dispatch": "auto"\ngit: {autocommit: true, x: *ZZMARK}\n',
      4,
    ],
    [
      "an alias used as a key",
      'x: &ZZMARK k\nschema: 1\n"approval_mode": "chat"\n"dispatch": "auto"\ngit:\n  autocommit: true\n*ZZMARK : 1\n',
      7,
    ],
    [
      "an undefined alias",
      'schema: 1\n"approval_mode": "chat"\n"dispatch": *ZZMARK\ngit:\n  autocommit: true\n',
      3,
    ],
  ])("refuses %s with CONFIG_INVALID at that line", (_, text, line) => {
    const root = makeBook();
    writeFileSync(path.join(root, CONFIG), text);
    const result = loadConfig(root);
    expect(result).toEqual({
      ok: false,
      errors: [
        { code: "CONFIG_INVALID", message: ALIAS_MESSAGE, file: CONFIG, line },
      ],
    });
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
  });

  it("accepts an anchor with no alias in an otherwise valid config", () => {
    const root = makeBook();
    const text = readFileSync(path.join(root, CONFIG), "utf8").replace(
      /^"?schema"?: /m,
      (m) => `${m}&ZZMARK `,
    );
    expect(text).toContain("&ZZMARK");
    writeFileSync(path.join(root, CONFIG), text);
    expect(loadConfig(root).ok).toBe(true);
  });
});

describe("state.yaml: other alias forms, and the store path", () => {
  it.each([
    [
      "an alias as a key",
      "x: &ZZMARK policy\n*ZZMARK : null\npositions: null\n",
    ],
    ["an alias in a flow map", "{policy: &ZZMARK null, positions: *ZZMARK}\n"],
  ])("readHeads refuses %s with one FILE_MODIFIED", (_, text) => {
    const root = makeBook();
    put(root, STATE, text);
    const result = readHeads(root);
    expect(result).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: "the heads file is not valid YAML",
          file: STATE,
          hint: expect.any(String) as string,
        },
      ],
    });
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
  });

  it("storeScopedVersion on an aliased state.yaml returns that one error and writes nothing", () => {
    const root = makeBook();
    put(root, STATE, "policy: &ZZMARK null\npositions: *ZZMARK\n");
    // CAP-009: record the hand edit so step 2a passes and the store's own state
    // read is what refuses.
    recordHandEdit(root, STATE);
    const before = snapshot(root);
    const result = storeScopedVersion(root, ctx, {
      account: "A",
      asOf: "2026-11-01",
      positions: [],
      cash: [{ account: "A", currency: "EUR", amount: "1" }],
      origin: importOrigin("A"),
    });
    expect(result).toEqual({
      ok: false,
      errors: [
        {
          code: "FILE_MODIFIED",
          message: "the heads file is not valid YAML",
          file: STATE,
          hint: expect.any(String) as string,
        },
      ],
      warnings: [],
    });
    expect(JSON.stringify(result)).not.toContain("ZZMARK");
    expect(snapshot(root)).toEqual(before);
  });
});

describe("every YAML file init writes parses, found by walking the book", () => {
  it("finds the files instead of naming them, and each parses", () => {
    const root = makeBook();
    const walk = (rel: string): string[] =>
      readdirSync(path.join(root, rel)).flatMap((name) => {
        const r = rel === "" ? name : `${rel}/${name}`;
        if (name === ".git") return [];
        return statSync(path.join(root, r)).isDirectory() ? walk(r) : [r];
      });
    const yamlFiles = walk("").filter((f) => /\.ya?ml$/.test(f));
    expect(yamlFiles.length).toBeGreaterThanOrEqual(4);
    for (const file of yamlFiles) {
      const text = readFileSync(path.join(root, file), "utf8");
      expect(parseBook(text).ok, file).toBe(true);
    }
  });
});
