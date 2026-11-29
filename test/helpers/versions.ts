// Helpers for the stored-version tests (CAP-015; reused by CAP-062 and CAP-010).
// Book directories are built by hand: no init, no writer (T1 to T4 import nothing
// from CAP-007).
import { createHash } from "node:crypto";
import {
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { parseDocument } from "yaml";
import type { ParseYaml } from "../../src/core/book/versions.js";
import {
  serializeVersion,
  type PositionVersion,
} from "../../src/core/positions/version.js";

/**
 * The ADR-0001 reader for tests.
 * shortcut: a test-side stand-in for CAP-007's parseBook (model/yaml.ts), which is not
 * on main yet; at the T5-T7 rebase the tests pass parseBook itself and this goes.
 */
export const parseYaml: ParseYaml = (text) => {
  const doc = parseDocument(text, {
    schema: "core",
    version: "1.2",
    uniqueKeys: true,
    merge: false,
  });
  if (doc.errors.length > 0 || doc.warnings.length > 0) {
    return { ok: false, reason: "the file is not valid YAML" };
  }
  return { ok: true, value: doc.toJS() as unknown };
};

/** Writes `content` at the book-relative `rel`, making parent directories. */
export function put(root: string, rel: string, content: string | Uint8Array) {
  const file = join(root, rel);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

export const ID_A = `sha256:${"a".repeat(64)}`;

/** Every entry under `root`, with each file's hash and each link's target: the NFR-10 compare. */
export function snapshot(root: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (rel: string) => {
    for (const name of readdirSync(join(root, rel)).sort()) {
      const r = rel === "" ? name : `${rel}/${name}`;
      const st = lstatSync(join(root, r));
      if (st.isSymbolicLink()) out[r] = `link:${readlinkSync(join(root, r))}`;
      else if (st.isDirectory()) {
        out[r] = "dir";
        walk(r);
      } else if (st.isFile()) {
        out[r] = createHash("sha256")
          .update(readFileSync(join(root, r)))
          .digest("hex");
      } else out[r] = "other";
    }
  };
  walk("");
  return out;
}

export const IMPORT_FILE = `sha256:${"1".repeat(64)}`;

export function importOrigin(account: string): PositionVersion["origin"] {
  return {
    kind: "import",
    account,
    file: IMPORT_FILE,
    format: "csv",
    source: "generic",
  };
}

/** V1: accounts A and B, `parent: null`. */
export function v1(): PositionVersion {
  return {
    schema: 1,
    parent: null,
    origin: importOrigin("B"),
    as_of: "2026-11-02",
    accounts: [
      { account: "A", as_of: "2026-11-01" },
      { account: "B", as_of: "2026-11-02" },
    ],
    positions: [
      {
        account: "A",
        instrument: "ETF-WORLD",
        quantity: "12.5",
        cost_basis: "1234.56",
        currency: "EUR",
      },
      {
        account: "B",
        instrument: "BOND-EU",
        quantity: "3",
        cost_basis: "300.00",
        currency: "EUR",
      },
    ],
    cash: [
      { account: "A", currency: "EUR", amount: "500.00" },
      { account: "B", currency: "USD", amount: "10" },
    ],
  };
}

/** Stores `v` as `<kind>/<nnnn>-<id16>.yaml`; returns its id and book-relative path. */
export function storeVersion(
  root: string,
  v: PositionVersion,
  nnnn: string,
): { id: string; file: string; bytes: Uint8Array } {
  const { bytes, id } = serializeVersion(v);
  const file = `positions/${nnnn}-${id.slice(7, 23)}.yaml`;
  put(root, file, bytes);
  return { id, file, bytes };
}

export function writeState(
  root: string,
  heads: { policy: string | null; positions: string | null },
) {
  put(
    root,
    ".capdesk/state.yaml",
    `policy: ${heads.policy === null ? "null" : `"${heads.policy}"`}\npositions: ${heads.positions === null ? "null" : `"${heads.positions}"`}\n`,
  );
}
