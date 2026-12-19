// The kit side of the adapter generator (CAP-039; ADR-0005 rule 1 as amended by
// cap-039-arch2, ADR-0028, ADR-0031 decision 4). Pure: kit text in, data out, no
// I/O. Imports only src/core/model and bare yaml (ADR-0005 rule 1 import rule).
import { Lexer } from "yaml";
import { byCodeUnit } from "../model/order.js";
import { parseBook } from "../model/yaml.js";

/** Kit-relative path (for example `roles/desk-lead.md`) to its UTF-8 text. */
export type KitFiles = ReadonlyMap<string, string>;

/** Output path to its UTF-8 text, in `byCodeUnit` path order. */
export type FileSet = ReadonlyMap<string, string>;

/**
 * Why the generator refuses the whole kit. `file` is the kit-relative path,
 * `key` the front-matter key at fault, or null when no one key is. Not a CODES
 * entry: CAP-041 maps it when `adapter generate` first emits it.
 */
export interface KitRefusal {
  ok: false;
  file: string;
  key: string | null;
  reason: string;
}

export interface Role {
  name: string;
  job: string;
}

/** ADR-0028 decision 1: exactly these keys, in this order. */
const KEYS = [
  "name",
  "job",
  "workflows",
  "core_commands",
  "web",
  "effort",
  "pack_budget_bytes",
] as const;

/**
 * The ADR-0007 M0 command list as amended, as typed after `capdesk`. A copy of
 * the CAP-034 checker's list in test/kit/role-files.test.ts; a test holds the
 * two equal.
 */
export const M0_COMMANDS: ReadonlySet<string> = new Set([
  "adapter generate",
  "artifact submit",
  "compute",
  "context",
  "doctor",
  "init",
  "instruments set",
  "ledger adopt",
  "policy set",
  "policy show",
  "policy validate",
  "positions add",
  "positions diff",
  "positions import",
  "prices set",
  "render",
  "run abandon",
  "run finish",
  "run start",
  "run status",
  "show",
  "verify",
]);

const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const JOB = /^[\x20-\x7e]+$/;
const EFFORTS: ReadonlySet<string> = new Set(["low", "medium", "high"]);
/** ADR-0028 decision 2: the only plain scalar values, `true`, `false` and a decimal integer. */
const PLAIN_VALUE = /^(true|false|[1-9][0-9]*)$/;
const ROLE_PATH = /^roles\/([^/]+)\.md$/;

/**
 * ADR-0031 decision 4: the file starts with `---` LF, and the front matter ends
 * at the first LF `---` LF that starts at byte offset 3 or later. `yaml` is the
 * text from offset 4 up to and including that LF; `body` is what follows the
 * closing line.
 */
export function splitFrontMatter(
  text: string,
): { yaml: string; body: string } | { reason: string } {
  if (!text.startsWith("---\n")) return { reason: "no front matter" };
  const end = text.indexOf("\n---\n", 3);
  if (end === -1) return { reason: "front matter not closed" };
  return { yaml: text.slice(4, end + 1), body: text.slice(end + 5) };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** A non-empty, duplicate-free list of strings sorted by code unit, or why not. */
function listReason(v: unknown): string | null {
  if (!Array.isArray(v) || !v.every((e) => typeof e === "string")) {
    return "not a list of strings";
  }
  if (v.length === 0) return "empty";
  for (let i = 1; i < v.length; i++) {
    const [a, b] = [v[i - 1] as string, v[i] as string];
    if (a === b) return "duplicate entry";
    if (a > b) return "not sorted";
  }
  return null;
}

/**
 * ADR-0028 decision 2 at the token level: no comment, anchor, alias or tag; no
 * flow collection or block scalar; every string value double-quoted; plain
 * values only `true`, `false` or a decimal integer. Returns the first problem,
 * with the top-level key it sits under (null before the first key).
 */
function tokenProblem(
  yaml: string,
): { key: string | null; reason: string } | null {
  const tokens = [...new Lexer().lex(yaml)];
  let key: string | null = null;
  let lineStart = true;
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i] as string;
    const head = t[0];
    if (head === "#") return { key, reason: "front matter holds a comment" };
    if (head === "&") return { key, reason: "front matter holds an anchor" };
    if (head === "*") return { key, reason: "front matter holds an alias" };
    if (head === "!") return { key, reason: "front matter holds a tag" };
    if (head === "[" || head === "{") {
      return { key, reason: "front matter holds a flow collection" };
    }
    if (head === "|" || head === ">") {
      return { key, reason: "front matter holds a block scalar" };
    }
    if (head === "'") return { key, reason: "a string is not double-quoted" };
    if (t === "\x1f") {
      // A plain scalar: the next token is its text.
      const text = tokens[i + 1] ?? "";
      let j = i + 2;
      while (tokens[j] === " ") j++;
      if (tokens[j] === ":") {
        if (lineStart) key = text;
      } else if (!PLAIN_VALUE.test(text)) {
        return {
          key,
          reason:
            "a value is not double-quoted, plain true or false, or an integer",
        };
      }
      i++;
      lineStart = false;
      continue;
    }
    lineStart = t === "\n" || t === "\x02";
  }
  return null;
}

/** Every ADR-0028 rule on one role file; the first broken rule, or the role and its budget. */
function readRole(
  file: string,
  stem: string,
  text: string,
): { ok: true; role: Role; budget: number } | KitRefusal {
  const refuse = (key: string | null, reason: string): KitRefusal => ({
    ok: false,
    file,
    key,
    reason,
  });
  if (text.codePointAt(0) === 0xfeff)
    return refuse(null, "file starts with a BOM");
  if (text.includes("\r")) return refuse(null, "file holds a CR");
  const fm = splitFrontMatter(text);
  if ("reason" in fm) return refuse(null, fm.reason);
  const token = tokenProblem(fm.yaml);
  if (token !== null) return refuse(token.key, token.reason);
  const parsed = parseBook(fm.yaml);
  if (!parsed.ok) return refuse(null, `front matter: ${parsed.reason}`);
  const v = parsed.value;
  if (!isRecord(v)) return refuse(null, "front matter is not a map");

  const keys = Object.keys(v);
  for (const k of KEYS) if (!keys.includes(k)) return refuse(k, "missing key");
  for (const k of keys) {
    if (!(KEYS as readonly string[]).includes(k)) return refuse(k, "extra key");
  }
  const wrong = keys.findIndex((k, i) => k !== KEYS[i]);
  if (wrong !== -1) return refuse(keys[wrong] ?? null, "keys out of order");

  const { name, job, workflows, core_commands, web, effort } = v;
  if (typeof name !== "string" || !NAME.test(name)) {
    return refuse("name", "not a kebab-case string");
  }
  if (name !== stem) return refuse("name", `not the file stem ${stem}`);
  if (typeof job !== "string" || !JOB.test(job)) {
    return refuse("job", "not one line of printable ASCII");
  }
  if (job.trim() !== job) return refuse("job", "leading or trailing space");
  for (const [k, list] of [
    ["workflows", workflows],
    ["core_commands", core_commands],
  ] as const) {
    const reason = listReason(list);
    if (reason !== null) return refuse(k, reason);
  }
  for (const c of core_commands as string[]) {
    if (!M0_COMMANDS.has(c)) {
      return refuse(
        "core_commands",
        `${JSON.stringify(c)} is not an M0 command`,
      );
    }
  }
  if (typeof web !== "boolean") return refuse("web", "not a boolean");
  if (typeof effort !== "string" || !EFFORTS.has(effort)) {
    return refuse("effort", "not low, medium or high");
  }
  const budget = v.pack_budget_bytes;
  if (typeof budget !== "number" || !Number.isInteger(budget) || budget <= 0) {
    return refuse("pack_budget_bytes", "not a positive integer");
  }
  // ADR-0028 decision 1: the body uses each listed command as `capdesk <cmd>`.
  // Every M0 command is lowercase words and single spaces, so no escaping.
  for (const c of core_commands as string[]) {
    if (!new RegExp(`capdesk ${c}(?![\\w-])`).test(fm.body)) {
      return refuse("core_commands", `the body never uses capdesk ${c}`);
    }
  }
  return { ok: true, role: { name, job }, budget };
}

/**
 * Reads every `roles/<stem>.md` in the kit under ADR-0028, in path order.
 * Returns all roles, or the first refusal and nothing else.
 */
export function readRoles(
  kit: KitFiles,
): { ok: true; roles: Role[] } | KitRefusal {
  const roles: Role[] = [];
  for (const file of [...kit.keys()].sort(byCodeUnit)) {
    const stem = ROLE_PATH.exec(file)?.[1];
    if (stem === undefined) continue;
    const read = readRole(file, stem, kit.get(file) ?? "");
    if (!read.ok) return read;
    roles.push(read.role);
  }
  return { ok: true, roles };
}

/** The `pack_budget_bytes` of `roles/<role>.md`, checked under every ADR-0028 rule. */
export function roleBudget(
  kit: KitFiles,
  role: string,
): { ok: true; budget: number } | KitRefusal {
  const file = `roles/${role}.md`;
  const text = kit.get(file);
  if (text === undefined) {
    return { ok: false, file, key: null, reason: "missing file" };
  }
  const read = readRole(file, role, text);
  return read.ok ? { ok: true, budget: read.budget } : read;
}
