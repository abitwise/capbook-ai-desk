// Hosted-log timeout survey (CAP-112). Two steps, no network, no child process.
//
//   parse: node scripts/survey-timeouts.mjs parse <job-log> --leg <label> > rows.jsonl
//     Reads one vitest default-reporter job log, as `gh api` returns it, and writes one JSON
//     line per timed case: { leg, project, file, describe, title, ms, status }. The count
//     check goes to stderr: parsed case rows + file lines must equal the raw lines that end
//     in a duration. If they do not, the unplaced lines are named and the exit code is 1.
//   join:  node scripts/survey-timeouts.mjs join rows.jsonl --src <repo-root> [--threshold 2500]
//     Finds each light row at the threshold or more in the source tree by file, describe path
//     and title, and prints one verdict per row: `ok <ms> <source>`, `UNDECLARED <file>:<line>`,
//     `UNJOINED <reason>` or `AMBIGUOUS <file>:<lines>`. A totals line follows per leg. Heavy
//     rows are counted, not joined. Placeholders in `.each` and template titles match as
//     patterns, so a row that matches no call is UNJOINED and a row that matches two is
//     AMBIGUOUS, never `ok`.
//
// Fetch a log (the response holds ANSI escapes, so gh needs the flag):
//   gh api --allow-escape-sequences repos/{owner}/{repo}/actions/jobs/<job-id>/logs > job.log
//   Job ids: gh api repos/{owner}/{repo}/actions/runs/<run-id>/jobs --jq '.jobs[]|[.id,.name]|@tsv'
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

/** @typedef {{ leg: string, project: string, file: string, describe: string[], title: string, ms: number, status: string }} Row */
/** @typedef {{ code: number, stdout: string, stderr: string }} Result */

const ESC = String.fromCharCode(27);
const ANSI = new RegExp(`${ESC}\\[[0-9;]*m`, "g");
const STAMP = /^\uFEFF?\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z /;
const FILE_LINE =
  /^ [✓×❯↓] +(light|heavy) +(\S+) \(\d+ tests?(?: \| [^)]*)?\)(?: \d+ms)?$/;
const SUITE_LINE = /^( {3,})[✓×❯↓] (.+) \(\d+(?: \| [^)]*)?\)$/;
const CASE_LINE = /^( {3,})([✓×↓]) (.+) (\d+)ms$/;
const HEAD_LINE = /^( {3,})([✓×↓]) (.+)$/;
const DURATION_END = /\d+ms$/;
const STATUS = /** @type {Record<string, string>} */ ({
  "✓": "passed",
  "×": "failed",
  "↓": "skipped",
});

/**
 * Rows and the count check of one job log.
 * @param {string} text the raw log
 * @param {string} leg the caller's label
 * @returns {{ rows: Row[], files: number, durationLines: number, unplaced: string[] }}
 */
export function parseLog(text, leg) {
  /** @type {Row[]} */
  const rows = [];
  /** @type {string[]} */
  const unplaced = [];
  let files = 0;
  let durationLines = 0;
  let project = "";
  let file = "";
  /** @type {string[]} */
  let stack = [];
  // A case title with a line break prints over several log lines: an untimed head line, raw
  // middle lines and a timed last line. The head waits here for its last line.
  /** @type {{ depth: number, glyph: string, parts: string[] } | undefined} */
  let pending;
  const lines = text.split("\n");
  lines.forEach((raw, index) => {
    const line = raw.replace(/\r$/, "").replace(STAMP, "").replace(ANSI, "");
    const timed = DURATION_END.test(line);
    if (timed) durationLines += 1;
    const where = `line ${String(index + 1)}: ${line.trim()}`;
    const fileMatch = FILE_LINE.exec(line);
    if (fileMatch) {
      pending = undefined;
      project = fileMatch[1] ?? "";
      file = fileMatch[2] ?? "";
      stack = [];
      files += 1;
      if (!timed) unplaced.push(where);
      return;
    }
    const suite = SUITE_LINE.exec(line);
    if (suite && !timed) {
      pending = undefined;
      const depth = ((suite[1] ?? "").length - 3) / 2;
      if (file !== "" && Number.isInteger(depth) && depth <= stack.length) {
        stack = [...stack.slice(0, depth), suite[2] ?? ""];
      }
      return;
    }
    const item = CASE_LINE.exec(line);
    if (item) {
      pending = undefined;
      const depth = ((item[1] ?? "").length - 3) / 2;
      if (file === "" || !Number.isInteger(depth) || depth > stack.length) {
        unplaced.push(where);
        return;
      }
      rows.push({
        leg,
        project,
        file,
        describe: stack.slice(0, depth),
        title: item[3] ?? "",
        ms: Number(item[4]),
        status: STATUS[item[2] ?? ""] ?? "",
      });
      return;
    }
    const head = timed ? null : HEAD_LINE.exec(line);
    if (head) {
      pending = {
        depth: ((head[1] ?? "").length - 3) / 2,
        glyph: head[2] ?? "",
        parts: [head[3] ?? ""],
      };
      return;
    }
    if (!timed) {
      pending?.parts.push(line);
      return;
    }
    const tail = pending ? /^(.*) (\d+)ms$/.exec(line) : null;
    const last = pending;
    pending = undefined;
    if (last && tail) {
      const { depth, glyph, parts } = last;
      if (file !== "" && Number.isInteger(depth) && depth <= stack.length) {
        rows.push({
          leg,
          project,
          file,
          describe: stack.slice(0, depth),
          title: [...parts, tail[1] ?? ""].join("\n"),
          ms: Number(tail[2]),
          status: STATUS[glyph] ?? "",
        });
        return;
      }
    }
    unplaced.push(where);
  });
  return { rows, files, durationLines, unplaced };
}

/**
 * @param {string} text
 * @param {string} leg
 * @returns {Result}
 */
function parseStep(text, leg) {
  const { rows, files, durationLines, unplaced } = parseLog(text, leg);
  const ok = rows.length + files === durationLines;
  const check = `count check: ${String(rows.length)} case rows + ${String(files)} file lines ${ok ? "=" : "!="} ${String(durationLines)} raw lines ending in a duration${ok ? "" : ": MISMATCH"}\n`;
  const detail = unplaced.map((u) => `  unplaced ${u}\n`).join("");
  return {
    code: ok ? 0 : 1,
    stdout: rows.map((r) => `${JSON.stringify(r)}\n`).join(""),
    stderr: check + (ok ? "" : detail),
  };
}

/** A title as parts: a literal string, or null for "anything". @typedef {(string | null)[]} Parts */

const PLACEHOLDER = /%[sdifjoOp#]|%%|\$[A-Za-z_][\w.]*|\$#/g;

/**
 * The parts of a title expression: string literals are literal, anything else is a wildcard.
 * @param {ts.Expression} node
 * @returns {Parts}
 */
function titleParts(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return [node.text];
  }
  if (ts.isTemplateExpression(node)) {
    return [
      node.head.text,
      ...node.templateSpans.flatMap((span) => [null, span.literal.text]),
    ];
  }
  if (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.PlusToken
  ) {
    return [...titleParts(node.left), ...titleParts(node.right)];
  }
  if (ts.isParenthesizedExpression(node)) return titleParts(node.expression);
  return [null];
}

/** @param {string} s */
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * A matcher for a title. In an `.each` call the vitest placeholders match anything too.
 * @param {Parts} parts
 * @param {boolean} each
 * @returns {RegExp}
 */
function titlePattern(parts, each) {
  const source = parts
    .map((part) => {
      if (part === null) return ".*";
      if (!each) return escapeRegExp(part);
      let out = "";
      let last = 0;
      for (const m of part.matchAll(PLACEHOLDER)) {
        out += escapeRegExp(part.slice(last, m.index));
        out += m[0] === "%%" ? "%" : ".*";
        last = m.index + m[0].length;
      }
      return out + escapeRegExp(part.slice(last));
    })
    .join("");
  return new RegExp(`^${source}$`, "s");
}

/** @typedef {{ value: string, source: string }} Timeout */
/** @typedef {{ pattern: RegExp, line: number, timeout: Timeout | undefined, name: string }} Describe */
/** @typedef {{ pattern: RegExp, line: number, timeout: Timeout | undefined, path: Describe[] }} Call */

const CONFIG_CALLS = new Set(["each", "for", "skipIf", "runIf"]);

/**
 * Whether a call expression registers a test or a suite, and of which kind.
 * `it.each(rows)` and `it.skipIf(c)` only configure, so they are not registrations.
 * @param {ts.LeftHandSideExpression} callee
 * @returns {{ kind: "describe" | "it", each: boolean } | undefined}
 */
function registration(callee) {
  let each = false;
  let first = true;
  /** @type {ts.Expression} */
  let e = callee;
  for (;;) {
    if (ts.isPropertyAccessExpression(e)) {
      const name = e.name.text;
      if (first && CONFIG_CALLS.has(name)) return undefined;
      if (name === "each" || name === "for") each = true;
      e = e.expression;
    } else if (ts.isCallExpression(e)) {
      e = e.expression;
    } else if (ts.isTaggedTemplateExpression(e)) {
      e = e.tag;
    } else if (ts.isIdentifier(e)) {
      if (e.text === "describe" || e.text === "suite") {
        return { kind: "describe", each };
      }
      if (e.text === "it" || e.text === "test") return { kind: "it", each };
      return undefined;
    } else {
      return undefined;
    }
    first = false;
  }
}

/**
 * @param {ts.SourceFile} sf
 * @param {ts.Node} node
 */
const lineOf = (sf, node) =>
  sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;

/**
 * The `timeout` of an options object literal.
 * @param {ts.ObjectLiteralExpression} obj
 * @returns {string | undefined}
 */
function objectTimeout(obj) {
  for (const prop of obj.properties) {
    if (
      ts.isPropertyAssignment(prop) &&
      (ts.isIdentifier(prop.name) || ts.isStringLiteral(prop.name)) &&
      prop.name.text === "timeout"
    ) {
      return prop.initializer.getText();
    }
    if (
      ts.isShorthandPropertyAssignment(prop) &&
      prop.name.text === "timeout"
    ) {
      return "timeout";
    }
  }
  return undefined;
}

/**
 * The timeout a call declares after its title: an options object, an options identifier
 * resolved to a const of the same file, or a trailing number.
 * @param {ts.SourceFile} sf
 * @param {readonly ts.Expression[]} args the arguments after the title
 * @param {Map<string, ts.Expression>} consts
 * @param {string} what the call and its line, for the source text
 * @returns {Timeout | undefined}
 */
function declaredTimeout(sf, args, consts, what) {
  for (const arg of args) {
    if (ts.isObjectLiteralExpression(arg)) {
      const value = objectTimeout(arg);
      if (value !== undefined) {
        return {
          value,
          source: `${what}, options object`,
        };
      }
    } else if (ts.isNumericLiteral(arg)) {
      return {
        value: arg.getText(),
        source: `${what}, trailing argument`,
      };
    } else if (ts.isIdentifier(arg)) {
      const init = consts.get(arg.text);
      if (init && ts.isObjectLiteralExpression(init)) {
        const value = objectTimeout(init);
        if (value !== undefined) {
          return {
            value,
            source: `${what}, options identifier ${arg.text}`,
          };
        }
      } else if (init && ts.isNumericLiteral(init)) {
        return {
          value: init.getText(),
          source: `${what}, trailing argument ${arg.text}`,
        };
      }
    }
  }
  return undefined;
}

/**
 * Every test call of one source text, with its describe path and declared timeout.
 * @param {string} text
 * @param {string} name
 * @returns {{ calls: Call[] }}
 */
export function collectCalls(text, name) {
  const sf = ts.createSourceFile(
    name,
    text,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  /** @type {Map<string, ts.Expression>} */
  const consts = new Map();
  /** @param {ts.Node} node */
  const findConsts = (node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer &&
      !consts.has(node.name.text)
    ) {
      consts.set(node.name.text, node.initializer);
    }
    ts.forEachChild(node, findConsts);
  };
  findConsts(sf);

  /** @type {Call[]} */
  const calls = [];
  /**
   * @param {ts.Node} node
   * @param {Describe[]} path
   */
  const visit = (node, path) => {
    let inner = path;
    if (ts.isCallExpression(node)) {
      const reg = registration(node.expression);
      const [titleArg, ...rest] = node.arguments;
      if (reg && titleArg) {
        const pattern = titlePattern(titleParts(titleArg), reg.each);
        if (reg.kind === "describe") {
          const title = ts.isStringLiteral(titleArg) ? titleArg.text : "";
          inner = [
            ...path,
            {
              pattern,
              line: lineOf(sf, node),
              name: title,
              timeout: declaredTimeout(
                sf,
                rest,
                consts,
                `describe "${title}" line ${String(lineOf(sf, node))}`,
              ),
            },
          ];
        } else {
          calls.push({
            pattern,
            line: lineOf(sf, node),
            path,
            timeout: declaredTimeout(
              sf,
              rest,
              consts,
              `call line ${String(lineOf(sf, node))}`,
            ),
          });
          return;
        }
      }
    }
    ts.forEachChild(node, (child) => {
      visit(child, inner);
    });
  };
  visit(sf, []);
  return { calls };
}

/**
 * Every light row at the threshold or more gets one verdict.
 * @param {Row[]} rows
 * @param {string} src the repository root
 * @param {number} threshold
 * @returns {Result}
 */
export function joinRows(rows, src, threshold) {
  /** @type {Map<string, Call[] | undefined>} */
  const cache = new Map();
  /** @param {string} file */
  const callsOf = (file) => {
    if (!cache.has(file)) {
      let calls;
      try {
        calls = collectCalls(readFileSync(join(src, file), "utf8"), file).calls;
      } catch {
        calls = undefined;
      }
      cache.set(file, calls);
    }
    return cache.get(file);
  };
  /** @type {Map<string, Record<string, number>>} */
  const totals = new Map();
  const out = [];
  for (const row of rows) {
    let total = totals.get(row.leg);
    if (!total) {
      total = {
        light: 0,
        ok: 0,
        UNDECLARED: 0,
        UNJOINED: 0,
        AMBIGUOUS: 0,
        heavy: 0,
      };
      totals.set(row.leg, total);
    }
    if (row.ms < threshold) continue;
    if (row.project === "heavy") {
      total["heavy"] = (total["heavy"] ?? 0) + 1;
      continue;
    }
    total["light"] = (total["light"] ?? 0) + 1;
    const calls = callsOf(row.file);
    /** @type {string} */
    let verdict;
    /** @type {string} */
    let key;
    if (calls === undefined) {
      key = "UNJOINED";
      verdict = "UNJOINED no such file or not parseable";
    } else {
      const hits = calls.filter(
        (call) =>
          call.path.length === row.describe.length &&
          call.path.every((d, i) => d.pattern.test(row.describe[i] ?? "")) &&
          call.pattern.test(row.title),
      );
      const [hit] = hits;
      if (!hit) {
        key = "UNJOINED";
        verdict = "UNJOINED no call matches file, describe path and title";
      } else if (hits.length > 1) {
        key = "AMBIGUOUS";
        verdict = `AMBIGUOUS ${row.file}:${hits.map((h) => String(h.line)).join(",")}`;
      } else {
        const declared =
          hit.timeout ??
          [...hit.path].reverse().find((d) => d.timeout)?.timeout;
        if (declared) {
          key = "ok";
          verdict = `ok ${declared.value} ${declared.source}`;
        } else {
          key = "UNDECLARED";
          verdict = `UNDECLARED ${row.file}:${String(hit.line)}`;
        }
      }
    }
    total[key] = (total[key] ?? 0) + 1;
    out.push(
      `${row.leg}\t${row.file}\t${String(row.ms)}ms\t${[...row.describe, row.title].join(" > ")}\t${verdict}\n`,
    );
  }
  for (const [leg, t] of totals) {
    out.push(
      `${leg}: light rows at ${String(threshold)} ms or more ${String(t["light"])}: ok ${String(t["ok"])}, UNDECLARED ${String(t["UNDECLARED"])}, UNJOINED ${String(t["UNJOINED"])}, AMBIGUOUS ${String(t["AMBIGUOUS"])}; heavy rows at ${String(threshold)} ms or more (not joined) ${String(t["heavy"])}\n`,
    );
  }
  return { code: 0, stdout: out.join(""), stderr: "" };
}

const USAGE =
  "usage: survey-timeouts parse <job-log> --leg <label>\n       survey-timeouts join <rows.jsonl> --src <root> [--threshold <ms>]\n";

/**
 * @param {string[]} args
 * @param {string} name
 * @returns {string | undefined}
 */
function option(args, name) {
  const at = args.indexOf(name);
  return at < 0 ? undefined : args[at + 1];
}

/**
 * @param {string[]} args
 * @returns {Result}
 */
export function main(args) {
  const [step, input] = args;
  const fail = (/** @type {string} */ why) => ({
    code: 2,
    stdout: "",
    stderr: `survey-timeouts: ${why}\n${USAGE}`,
  });
  if ((step !== "parse" && step !== "join") || !input) {
    return fail("a step and an input file are needed");
  }
  let text;
  try {
    text = readFileSync(input, "utf8");
  } catch {
    return fail(`cannot read ${input}`);
  }
  if (step === "parse") {
    const leg = option(args, "--leg");
    return leg ? parseStep(text, leg) : fail("--leg <label> is needed");
  }
  const src = option(args, "--src");
  const threshold = Number(option(args, "--threshold") ?? "2500");
  if (!src) return fail("--src <root> is needed");
  if (!Number.isFinite(threshold)) return fail("--threshold is not a number");
  try {
    const rows = text
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((line) => /** @type {Row} */ (JSON.parse(line)));
    return joinRows(rows, src, threshold);
  } catch {
    return fail(`${input} is not JSON lines of rows`);
  }
}

if (import.meta.main) {
  const result = main(process.argv.slice(2));
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  process.exitCode = result.code;
}
