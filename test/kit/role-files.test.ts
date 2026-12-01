// CAP-034 (ADR-0028, ADR-0008): the kit role-file front matter and the charter size cap.
// This is the producer-side guard of the format CAP-039's generator reads (ADR-0028
// decision 3). Criteria 2, 3 and 5 to 8 are content review against design 6.3, not here.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { Lexer, parseDocument, visit } from "yaml";
import { parseBook } from "../../src/core/model/yaml.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const ROLES_DIR = `${root}kit/roles/`;
const CHARTER = `${root}kit/charter.md`;

/** ADR-0028 decision 5: `kit/charter.md` holds at most 6 KiB of raw UTF-8 bytes. */
const CHARTER_MAX_BYTES = 6144;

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
 * The M0 roles: workflows from ADR-0028 decision 1 (the ADR-0026 builder table),
 * budgets from ADR-0008 (Compliance 32768 since gf-arch8), job from the design 6.1
 * roster line.
 */
const M0_ROLES: Readonly<
  Record<string, { workflows: string[]; budget: number; job: string }>
> = {
  "desk-lead": {
    workflows: ["setup", "status", "update"],
    budget: 12288,
    job: "Routes each request or trigger to the right workflow, sequences the roles, holds the gates, and reports back.",
  },
  strategist: {
    workflows: ["setup"],
    budget: 49152,
    job: "Keeps the written strategy and the machine policy true to what the owner wants, and turns experience into lessons.",
  },
  bookkeeper: {
    workflows: ["setup", "update"],
    budget: 32768,
    job: "Keeps positions true and complete.",
  },
  "portfolio-analyst": {
    workflows: ["status"],
    budget: 32768,
    job: "Says where the portfolio stands and what changed, and reviews how past decisions turned out.",
  },
  "compliance-checker": {
    workflows: ["setup", "status", "update"],
    budget: 32768,
    job: "Independent gate: no broken rule, missing check or untraceable number reaches the owner.",
  },
};

/**
 * The ADR-0007 M0 command list as amended, written as typed after `capdesk`.
 * `--version` and `--help` are flags, not commands.
 */
const M0_COMMANDS: ReadonlySet<string> = new Set([
  "adapter generate", // ADR-0007
  "artifact submit", // ADR-0007
  "compute", // ADR-0007
  "context", // ADR-0007
  "doctor", // ADR-0007
  "init", // ADR-0007
  "instruments set", // ADR-0009 (amends ADR-0007)
  "ledger adopt", // ADR-0007, ADR-0011
  "policy set", // ADR-0007
  "policy show", // ADR-0007
  "policy validate", // ADR-0007
  "positions add", // ADR-0007, ADR-0018
  "positions diff", // ADR-0007
  "positions import", // ADR-0007, ADR-0014
  "prices set", // ADR-0007, ADR-0015
  "render", // ADR-0007
  "run abandon", // ADR-0013 (amends ADR-0007)
  "run finish", // ADR-0007
  "run start", // ADR-0007, ADR-0020
  "run status", // ADR-0007
  "show", // ADR-0007
  "verify", // ADR-0007
]);

const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const JOB = /^[\x20-\x7e]+$/;
const EFFORTS: ReadonlySet<string> = new Set(["low", "medium", "high"]);

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function listProblems(key: string, v: unknown): string[] {
  if (!Array.isArray(v) || !v.every((e) => typeof e === "string")) {
    return [`${key}: not a list of strings`];
  }
  const out: string[] = [];
  if (v.length === 0) out.push(`${key}: empty`);
  if (new Set(v).size !== v.length) out.push(`${key}: duplicate entry`);
  if (JSON.stringify([...v].sort()) !== JSON.stringify(v)) {
    out.push(`${key}: not sorted`);
  }
  return out;
}

/** The YAML between the opening and closing `---` lines, or a problem. */
function frontMatter(text: string): { yaml: string } | { problem: string } {
  if (!text.startsWith("---\n")) return { problem: "no front matter" };
  const end = text.indexOf("\n---\n", 3);
  if (end === -1) return { problem: "front matter not closed" };
  return { yaml: text.slice(4, end + 1) };
}

/** Every ADR-0028 front-matter rule broken by a role file, as one line each. */
function roleFileProblems(stem: string, text: string): string[] {
  const out: string[] = [];
  if (text.codePointAt(0) === 0xfeff) out.push("file starts with a BOM");
  if (text.includes("\r")) out.push("file holds a CR");
  const fm = frontMatter(text.codePointAt(0) === 0xfeff ? text.slice(1) : text);
  if ("problem" in fm) return [...out, fm.problem];

  // ADR-0028 decision 2: no comment, anchor, alias or tag. A lexer token starts
  // with one of these indicators only for those four forms.
  for (const token of new Lexer().lex(fm.yaml)) {
    const head = token[0];
    if (head === "#") out.push("front matter holds a comment");
    if (head === "&") out.push("front matter holds an anchor");
    if (head === "*") out.push("front matter holds an alias");
    if (head === "!") out.push("front matter holds a tag");
  }

  const parsed = parseBook(fm.yaml);
  if (!parsed.ok) return [...out, `parseBook: ${parsed.reason}`];
  const fmv = parsed.value;
  if (!isRecord(fmv)) return [...out, "front matter is not a map"];

  // Every string value, list entries included, is double-quoted. Keys are plain.
  visit(parseDocument(fm.yaml), {
    Scalar(key, node) {
      if (key === "key" || typeof node.value !== "string") return;
      if (node.type !== "QUOTE_DOUBLE") {
        out.push(
          `string value ${JSON.stringify(node.value)} not double-quoted`,
        );
      }
    },
  });

  const keys = Object.keys(fmv);
  for (const k of KEYS) if (!keys.includes(k)) out.push(`missing key ${k}`);
  for (const k of keys) {
    if (!(KEYS as readonly string[]).includes(k)) out.push(`extra key ${k}`);
  }
  const known = keys.filter((k) => (KEYS as readonly string[]).includes(k));
  const ordered = KEYS.filter((k) => keys.includes(k));
  if (JSON.stringify(known) !== JSON.stringify(ordered)) {
    out.push(`keys out of order: ${known.join(", ")}`);
  }

  const { name, job, workflows, core_commands, web, effort } = fmv;
  if ("name" in fmv) {
    if (typeof name !== "string" || !NAME.test(name)) {
      out.push("name: not a kebab-case string");
    } else if (name !== stem) out.push(`name: ${name} is not the stem ${stem}`);
  }
  if ("job" in fmv) {
    if (typeof job !== "string" || !JOB.test(job)) {
      out.push("job: not one line of printable ASCII");
    } else if (job.trim() !== job) out.push("job: leading or trailing space");
  }
  if ("workflows" in fmv) out.push(...listProblems("workflows", workflows));
  if ("core_commands" in fmv) {
    out.push(...listProblems("core_commands", core_commands));
    if (Array.isArray(core_commands)) {
      for (const c of core_commands) {
        if (typeof c !== "string" || !M0_COMMANDS.has(c)) {
          out.push(
            `core_commands: ${JSON.stringify(c)} is not an ADR-0007 command`,
          );
        }
      }
    }
  }
  if ("web" in fmv && typeof web !== "boolean") {
    out.push("web: not a boolean");
  }
  if ("effort" in fmv && (typeof effort !== "string" || !EFFORTS.has(effort))) {
    out.push("effort: not low, medium or high");
  }
  if ("pack_budget_bytes" in fmv) {
    const b = fmv.pack_budget_bytes;
    if (typeof b !== "number" || !Number.isInteger(b) || b <= 0) {
      out.push("pack_budget_bytes: not a positive integer");
    }
  }
  return out;
}

/** ADR-0028 decision 1: a listed command is one the body uses as `capdesk <cmd>`. */
function unusedCommands(text: string, commands: readonly string[]): string[] {
  const fm = frontMatter(text);
  const body = "yaml" in fm ? text.slice(fm.yaml.length + 8) : text;
  // Every M0 command is lowercase words and single spaces, so no escaping.
  return commands.filter(
    (c) => !new RegExp(`capdesk ${c}(?![\\w-])`).test(body),
  );
}

function charterProblems(bytes: Uint8Array): string[] {
  return bytes.byteLength > CHARTER_MAX_BYTES
    ? [
        `charter is ${String(bytes.byteLength)} bytes, over ${String(CHARTER_MAX_BYTES)}`,
      ]
    : [];
}

function readRole(stem: string): string {
  return readFileSync(`${ROLES_DIR}${stem}.md`, "utf8");
}

function frontMatterOf(stem: string): Record<string, unknown> {
  const fm = frontMatter(readRole(stem));
  if (!("yaml" in fm)) throw new Error(fm.problem);
  const parsed = parseBook(fm.yaml);
  if (!parsed.ok || !isRecord(parsed.value)) throw new Error(stem);
  return parsed.value;
}

const listed = existsSync(ROLES_DIR)
  ? readdirSync(ROLES_DIR)
      .filter((f) => f.endsWith(".md"))
      .map((f) => f.slice(0, -3))
  : [];
const stems = [...new Set([...Object.keys(M0_ROLES), ...listed])].sort();

describe("kit role files (CAP-034, ADR-0028)", () => {
  it("kit/roles/ holds the five M0 role files", () => {
    expect(readdirSync(ROLES_DIR)).toEqual(
      expect.arrayContaining(Object.keys(M0_ROLES).map((s) => `${s}.md`)),
    );
  });

  for (const stem of stems) {
    it(`${stem}.md front matter keeps every ADR-0028 rule`, () => {
      expect(roleFileProblems(stem, readRole(stem))).toEqual([]);
    });

    it(`${stem}.md body uses every listed command as capdesk <cmd>`, () => {
      const commands = frontMatterOf(stem).core_commands;
      expect(Array.isArray(commands)).toBe(true);
      expect(unusedCommands(readRole(stem), commands as string[])).toEqual([]);
    });
  }

  for (const [stem, want] of Object.entries(M0_ROLES)) {
    it(`${stem}: M0 workflows, ADR-0008 budget, web false, roster job`, () => {
      const fm = frontMatterOf(stem);
      expect(fm.workflows).toEqual(want.workflows);
      expect(fm.pack_budget_bytes).toBe(want.budget);
      expect(fm.web).toBe(false);
      expect(fm.job).toBe(want.job);
    });
  }

  it("bookkeeper lists prices set (criterion 4)", () => {
    expect(frontMatterOf("bookkeeper").core_commands).toContain("prices set");
  });
});

describe("kit charter size (CAP-034 criterion 9, ADR-0028 decision 5)", () => {
  it(`kit/charter.md is at most ${String(CHARTER_MAX_BYTES)} bytes`, () => {
    expect(charterProblems(readFileSync(CHARTER))).toEqual([]);
  });

  it("the check passes 6144 bytes and fails 6145", () => {
    expect(charterProblems(new Uint8Array(6144))).toEqual([]);
    expect(charterProblems(new Uint8Array(6145))).toHaveLength(1);
  });
});

describe("the role-file checker can fail (negative cases)", () => {
  const VALID = [
    "---",
    'name: "desk-lead"',
    'job: "Routes each request."',
    "workflows:",
    '  - "setup"',
    '  - "status"',
    "core_commands:",
    '  - "context"',
    '  - "run start"',
    "web: false",
    'effort: "medium"',
    "pack_budget_bytes: 12288",
    "---",
    "",
    "Run `capdesk run start`, then `capdesk context`.",
    "",
  ].join("\n");
  const swap = (from: string, to: string): string => {
    if (!VALID.includes(from)) throw new Error(`not in VALID: ${from}`);
    return VALID.replace(from, to);
  };
  const problems = (text: string): string[] =>
    roleFileProblems("desk-lead", text);

  it("accepts the valid file", () => {
    expect(problems(VALID)).toEqual([]);
    expect(unusedCommands(VALID, ["context", "run start"])).toEqual([]);
  });

  const cases: [string, string, RegExp][] = [
    ["a missing key", swap('effort: "medium"\n', ""), /missing key effort/],
    [
      "an extra core-commands key",
      swap("web: false", 'web: false\ncore-commands:\n  - "init"'),
      /extra key core-commands/,
    ],
    [
      "keys out of order",
      swap(
        'effort: "medium"\npack_budget_bytes: 12288',
        'pack_budget_bytes: 12288\neffort: "medium"',
      ),
      /keys out of order/,
    ],
    ["name not the stem", swap('"desk-lead"', '"strategist"'), /name: .*stem/],
    ["a job with a leading space", swap('"Routes', '" Routes'), /job: leading/],
    [
      "a non-ASCII job",
      swap("Routes", `R${String.fromCodePoint(0xe9)}outes`),
      /job: not one line/,
    ],
    [
      "workflows unsorted",
      swap('  - "setup"\n  - "status"', '  - "status"\n  - "setup"'),
      /workflows: not sorted/,
    ],
    [
      "workflows duplicated",
      swap('  - "status"', '  - "setup"'),
      /workflows: duplicate/,
    ],
    [
      "workflows empty",
      swap('workflows:\n  - "setup"\n  - "status"', "workflows: []"),
      /workflows: empty/,
    ],
    ["a trade command", swap('"context"', '"trade"'), /"trade" is not/],
    [
      "a command with a flag",
      swap('"run start"', '"run start --dispatch"'),
      /"run start --dispatch" is not/,
    ],
    [
      "a double space",
      swap('"run start"', '"run  start"'),
      /"run {2}start" is not/,
    ],
    ["a quoted web", swap("web: false", 'web: "false"'), /web: not a boolean/],
    ["effort max", swap('"medium"', '"max"'), /effort: not low/],
    ["a zero budget", swap("12288", "0"), /pack_budget_bytes/],
    ["a fractional budget", swap("12288", "1.5"), /pack_budget_bytes/],
    ["a quoted budget", swap("12288", '"12288"'), /pack_budget_bytes/],
    [
      "a plain job",
      swap('"Routes each request."', "Routes each request."),
      /"Routes each request." not double-quoted/,
    ],
    [
      "a single-quoted value",
      swap('"medium"', "'medium'"),
      /"medium" not double/,
    ],
    [
      "a plain list entry",
      swap('  - "setup"', "  - setup"),
      /"setup" not double/,
    ],
    ["a comment", swap("web: false", "web: false # no web"), /comment/],
    [
      "an anchor and an alias",
      swap('  - "context"', '  - &c "context"\n  - *c'),
      /anchor/,
    ],
    ["a !!str tag", swap('"medium"', '!!str "medium"'), /tag/],
    ["a leading BOM", String.fromCodePoint(0xfeff) + VALID, /BOM/],
    ["a CRLF", VALID.replaceAll("\n", "\r\n"), /CR/],
    ["no front matter", "# Desk Lead\n", /no front matter/],
    [
      "an unclosed front matter",
      VALID.replace(/\n---\n\n/, "\n"),
      /not closed/,
    ],
    // CAP-034 QE G5: one case per checker branch no case above pins.
    [
      "an alias",
      swap('  - "context"', '  - &c "context"\n  - *c'),
      /front matter holds an alias/,
    ],
    [
      "a tag, at the lexer",
      swap('"medium"', '!!str "medium"'),
      /front matter holds a tag/,
    ],
    [
      "a duplicate key, at parseBook",
      swap("web: false", "web: false\nweb: true"),
      /^parseBook: /m,
    ],
    [
      "a merge key, at parseBook",
      swap("web: false", 'web: false\n<<:\n  web: "x"'),
      /^parseBook: merge keys/m,
    ],
    [
      "a name that is not kebab-case",
      swap('"desk-lead"', '"Desk_Lead"'),
      /name: not a kebab-case string/,
    ],
    [
      "a non-string list entry",
      swap('  - "status"', "  - 1"),
      /workflows: not a list of strings/,
    ],
  ];

  for (const [label, text, want] of cases) {
    it(`refuses ${label}`, () => {
      expect(problems(text).join("\n")).toMatch(want);
    });
  }

  it("refuses a listed command the body does not use", () => {
    expect(unusedCommands(VALID, ["context", "run finish"])).toEqual([
      "run finish",
    ]);
  });

  it("does not count a longer word as a use of a command (CAP-034 QE G5)", () => {
    const body = "Run `capdesk run start-all`, then `capdesk contexts`.";
    const text = swap("Run `capdesk run start`, then `capdesk context`.", body);
    expect(unusedCommands(text, ["context", "run start"])).toEqual([
      "context",
      "run start",
    ]);
  });
});
