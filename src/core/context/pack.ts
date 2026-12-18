// The context pack engine (CAP-026; ADR-0008, ADR-0026 gf-arch8 and gf-arch12,
// ADR-0032 decisions 1 to 3 and 5): the front matter, the budget fill, the
// `## Omitted` list and the guard on the builders. Pure of clock and paths: the
// same book, request and builders give the same bytes (NFR-01).
import type { ErrorCode } from "../codes.js";
import { ESCAPE_SET } from "../model/escape.js";
import { sha256 } from "../model/hash.js";
import { byCodeUnit } from "../model/order.js";
import { stringifyBook } from "../model/yaml.js";
import type { Problem } from "../result.js";
import type {
  Built,
  Heads,
  PackBuilder,
  RecordKind,
  Section,
} from "./builders.js";

/** The fixed reserve for the `## Omitted` text (ADR-0008 fill step 1). */
export const OMITTED_RESERVE = 1024;

export interface PackRequest {
  asOf: string;
  role: string;
  workflow: string;
  subject: readonly string[];
  coreVersion: string;
  kitVersion: string | null;
  /** Read only after the role and the workflow have a builder. */
  heads: () => Built<Heads>;
}

export interface Pack {
  role: string;
  text: string;
  /** `sha256:` of the UTF-8 bytes of `text`. */
  id: string;
  bytes: number;
  /** The skipped section ids, in fill order. */
  omitted: string[];
}

const size = (text: string) => Buffer.byteLength(text, "utf8");

/** The first 16 hex digits of a full `sha256:` id (ADR-0006 "Identity"). */
export const id16 = (id: string) => id.slice(7, 23);

/** ADR-0032 decision 3: a builder broke the engine's rules. Returned, never thrown. */
export const brokenRules = (): { ok: false; errors: [Problem<ErrorCode>] } => ({
  ok: false,
  errors: [
    {
      code: "INTERNAL_ERROR",
      message: "the core built a context pack that breaks its own rules",
    },
  ],
});

const SECTION_ID = /^[a-z][a-z0-9-]{0,47}$/;
const KIND = /^[a-z][a-z0-9-]{0,31}$/;
const ARG = /^[A-Za-z0-9._/-]{1,96}$/;

/** The record form's `<arg>`: no `/`-separated segment is empty, `.` or `..`. */
export const argForm = (arg: string) =>
  ARG.test(arg) && arg.split("/").every((s) => !["", ".", ".."].includes(s));

/** Every registered kind by name, or null when one is malformed or declared twice. */
export function kindsOf(
  builders: readonly PackBuilder[],
): Map<string, RecordKind> | null {
  const all = builders.flatMap((b) => b.kinds);
  const kinds = new Map(all.map((k) => [k.name, k]));
  return kinds.size === all.length && all.every((k) => KIND.test(k.name))
    ? kinds
    : null;
}

/** Each id in its form and used once; each record address one `show` can resolve. */
function sectionsFit(
  sections: readonly Section[],
  kinds: readonly RecordKind[],
): boolean {
  return (
    new Set(sections.map((s) => s.id)).size === sections.length &&
    sections.every(
      (s) =>
        SECTION_ID.test(s.id) &&
        (s.required ||
          (argForm(s.arg) &&
            kinds.some((k) => k.name === s.kind && k.validArg(s.arg)))),
    )
  );
}

// Policy first, in the lines and in `errors[]` (ADR-0026 gf-arch12).
const HEADS = ["policy", "positions"] as const;
const NOT_AVAILABLE = {
  policy: "Not available: no policy version yet.\n",
  positions: "Not available: no position version yet.\n",
};
const HEAD_NONE: Record<keyof Heads, Problem<ErrorCode>> = {
  policy: {
    code: "POLICY_HEAD_NONE",
    message: "the book has no policy head",
    hint: "set a policy with capdesk policy set <file> --approval <text>",
  },
  positions: {
    code: "POSITIONS_HEAD_NONE",
    message: "the book holds no position version yet",
    hint: "load positions with capdesk positions import",
  },
};

// ADR-0032 decision 6 (CAP-166): each section is checked before it is placed or
// shown, so a builder's missed escape cannot forge the pack's structure. Only
// the builder's heading and body are checked; the marker and `## ` are engine text.
const HEADING = /^[A-Za-z][A-Za-z0-9 ,()'-]{0,79}$/;
const cp = (n: number) => `\\u{${n.toString(16)}}`;
// One class, built once from the one escape set, plus C0 but tab and LF.
const RAW = new RegExp(
  `[${cp(0)}-${cp(8)}${cp(0xb)}-${cp(0x1f)}${ESCAPE_SET.map(([a, b]) => `${cp(a)}-${cp(b)}`).join("")}]`,
  "u",
);
const LAYERS: readonly string[] = ["standing", "situation", "memory", "task"];
const FENCE_OPEN = /^(`{3,})[a-z]+$/;
// `| `, or at most one `- ` and then a character that is no ASCII white space or
// punctuation and does not start an ordered-list marker. The other C0 controls
// and DEL never reach it: RAW refuses them first.
const LINE =
  /^(?:\| |(?:- )?(?!\d{1,9}[.)](?:\s|$))[^\t\n\v\f\r !-/:-@[-`{-~])/;

/**
 * Whether `line` closes a fence of `n` backticks: 0 to 3 spaces, at least `n`
 * backticks, then only spaces or tabs. A plain scan: a RegExp built from `n`
 * throws once `n` passes a few million (S166-2).
 */
function closesFence(line: string, n: number): boolean {
  let at = 0;
  while (at < 3 && line.charCodeAt(at) === 0x20) at++;
  const ticks = at;
  while (line.charCodeAt(at) === 0x60) at++;
  if (at - ticks < n) return false;
  for (; at < line.length; at++) {
    const c = line.charCodeAt(at);
    if (c !== 0x20 && c !== 0x09) return false;
  }
  return true;
}

/** The body's lines in the rule 4 form; scanned with indexOf, not split (NFR-15). */
function bodyFits(body: string): boolean {
  // A lone surrogate has no UTF-8 form (ADR-0002 rule 4; S166-4).
  if (!body.isWellFormed() || RAW.test(body)) return false;
  let fence = 0; // the open fence's backtick count; 0 outside a fence
  for (let at = 0; at < body.length;) {
    const lf = body.indexOf("\n", at);
    const end = lf === -1 ? body.length : lf;
    const line = body.slice(at, end);
    at = end + 1;
    if (fence > 0) {
      if (closesFence(line, fence)) fence = 0;
      continue;
    }
    const open = FENCE_OPEN.exec(line);
    if (open !== null) {
      fence = (open[1] ?? "").length;
    } else if (line !== "" && !LINE.test(line)) {
      return false;
    }
  }
  return fence === 0;
}

/**
 * A section's bytes: exactly what it adds to a pack, from its marker line to the
 * empty line after it (ADR-0032 decision 1). `show` builds the same text.
 */
export function sectionText(section: Section, heads: Heads): Built<string> {
  // The marker's id and layer first, before any part renders (S166-1).
  if (!SECTION_ID.test(section.id) || !LAYERS.includes(section.layer)) {
    return brokenRules();
  }
  let body = "";
  for (const part of section.parts) {
    const missing = HEADS.filter(
      (h) => heads[h] === null && part.heads.includes(h),
    );
    if (missing.length > 0) {
      body += missing.map((h) => NOT_AVAILABLE[h]).join("");
      continue;
    }
    const built = part.render();
    if (!built.ok) return built;
    body += built.value.endsWith("\n") ? built.value : `${built.value}\n`;
  }
  if (!HEADING.test(section.heading) || !bodyFits(body)) return brokenRules();
  return {
    ok: true,
    value: `<!-- capdesk:section id=${section.id} layer=${section.layer} -->\n## ${section.heading}\n\n${body}\n`,
  };
}

/** Builds one pack, or refuses. The first failing check is the only one reported. */
export function buildPack(
  req: PackRequest,
  builders: readonly PackBuilder[],
): Built<Pack> {
  const { asOf, role, workflow } = req;
  const builder = builders.find((b) => b.role === role);
  if (builder === undefined || !builder.workflows.includes(workflow)) {
    return {
      ok: false,
      errors: [
        {
          code: "PACK_UNDEFINED",
          message: "no pack is defined for this role and workflow",
          hint: "use a workflow the role serves; with --json, data.workflows lists them",
        },
      ],
      data: { role, workflow, workflows: [...(builder?.workflows ?? [])] },
    };
  }
  const read = req.heads();
  if (!read.ok) return read;
  const heads = read.value;
  const subject = [...new Set(req.subject)].sort(byCodeUnit);
  const input = { asOf, heads, workflow, subject };

  const listed = builder.sections(input);
  if (!listed.ok) return listed;
  const sections = listed.value;
  if (kindsOf(builders) === null || !sectionsFit(sections, builder.kinds)) {
    return brokenRules();
  }
  const required = sections.filter((s) => s.required);
  const [none, ...more] = HEADS.filter(
    (h) =>
      heads[h] === null &&
      required.some((s) => s.parts.some((p) => p.heads.includes(h))),
  ).map((h) => HEAD_NONE[h]);
  if (none !== undefined) return { ok: false, errors: [none, ...more] };

  const prices = builder.prices(input);
  if (!prices.ok) return prices;
  let text = `---\n${stringifyBook({
    role,
    workflow,
    subject,
    as_of: asOf,
    budget_bytes: builder.budgetBytes,
    core_version: req.coreVersion,
    kit_version: req.kitVersion,
    policy: heads.policy,
    positions: heads.positions,
    prices: prices.value,
  })}---\n\n`;
  for (const section of required) {
    const built = sectionText(section, heads);
    if (!built.ok) return built;
    text += built.value;
  }
  let used = size(text) + OMITTED_RESERVE;
  if (used > builder.budgetBytes) {
    return {
      ok: false,
      errors: [
        {
          code: "PACK_REQUIRED_OVER_BUDGET",
          message: "the pack's required sections do not fit in its budget",
          hint: "give the role less to review at once, for example fewer subjects",
        },
      ],
      data: { budget_bytes: builder.budgetBytes, required_bytes: used },
    };
  }

  const omitted: string[] = [];
  let list = "";
  for (const section of sections) {
    if (section.required) continue;
    const built = sectionText(section, heads);
    if (!built.ok) return built;
    const bytes = size(built.value);
    if (used + bytes <= builder.budgetBytes) {
      text += built.value;
      used += bytes;
      continue;
    }
    const record = `${section.kind}:${section.arg}@${id16(sha256(built.value))}`;
    omitted.push(section.id);
    list += `- ${section.id} (${bytes} bytes): \`capdesk show '${record}' --as-of ${asOf}\`\n`;
  }
  const closing = `## Omitted\n\n${list === "" ? "Nothing was omitted.\n" : list}`;
  if (size(closing) > OMITTED_RESERVE) return brokenRules();
  text += closing;
  return {
    ok: true,
    value: { role, text, id: sha256(text), bytes: size(text), omitted },
  };
}
