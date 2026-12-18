// T1 gate selector (ADR-0035 §2.4, CAP-154).
// Usage: node scripts/gate-tier.mjs --base <ref> [--exclude-list]
// Decides which T1-gated calibration files the per-ticket gate may leave out. A gated file
// is left out only when no path changed between the merge base of <ref> and HEAD is in
// its trigger set: the file itself, its static import closure at HEAD, and FIXED_TRIGGERS.
// stdout is one JSON object { base, mergeBase, head, run, exclude, reasons }, or with
// --exclude-list only the comma-joined exclude, for CAPDESK_T1_EXCLUDE.
// Fails closed: on a base that does not resolve, a git error, dirty tracked files, an
// import( in no recognised form, a dist reference with no src file or an unresolved
// relative import, it excludes nothing and names the reason per file, exit 0. It exits
// non-zero only on a usage error. File content is read from HEAD, never the working tree.
// CAP-160: each file is also read with its comments blanked out (strings, templates and
// regex literals kept), and the stricter forms are scanned on that copy; the references
// are the union of both scans, so a closure only grows. A file whose comments and strings
// cannot be read, an import or export this reader cannot finish, a symlinked closure
// member, a flagged tracked file or an untracked .js beside a closure .ts fails closed.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

/**
 * Mirror of T1_GATED_FILES in vitest.config.ts. This script cannot load the TS config
 * without vitest; test/build/gate-tier.test.ts pins the two equal.
 */
export const GATED = [
  "test/core/model/parse-work-calibration-p4b-2.test.ts",
  "test/core/model/parse-work-calibration-p4b.test.ts",
  "test/core/model/parse-work-calibration.test.ts",
  "test/core/model/parse-work-p4b-children.test.ts",
  "test/core/model/parse-work-p4b-qe.test.ts",
];

/** ADR-0035 §2.4 item 3: a change to any of these runs every gated file. */
export const FIXED_TRIGGERS = [
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "tsconfig.build.json",
  "vitest.config.ts",
  "test/helpers/build-dist.ts",
  "scripts/gate-tier.mjs",
  "test/build/gate-tier.test.ts",
];

/** @typedef {{ has(p: string): boolean, read(p: string): string }} Tree */
/** @typedef {string[] | string} Closure sorted files, or a fail-closed reason */
/**
 * @typedef {{ run: string[], exclude: string[], reasons: Record<string, string[] | string> }} Selection
 */

// `(?<![\w$]|(?<!\.\.)\.)`: not inside a name or after a member dot; a spread `...` may come before.
const STATIC =
  /(?<![\w$]|(?<!\.\.)\.)(?:import|export)\s[^;]*?\sfrom\s*["']([^"']+)["']/g;
const BARE_IMPORT = /(?<!["'\w$.])import\s*["']([^"']+)["']/g;
const DYNAMIC = /(?<![\w$]|(?<!\.\.)\.)import\(/g;
const LITERAL_ARG = /^\s*["']([^"']+)["']\s*\)/;
const DIST_ARG =
  /^\s*`?\s*\$\{JSON\.stringify\(DIST\(\s*["'][^"']+["']\s*\)\)\}\s*`?\s*\)/;
const NAME_ARG =
  /^\s*`?\s*\$\{JSON\.stringify\(([A-Za-z_$][\w$]*)\)\}\s*`?\s*\)/;
const DIST_CALL = /\bDIST\(\s*["']([^"']+)["']\s*\)/g;
const DIST_LITERAL = /["'`][^"'`]*?\bdist\/([\w./-]+)\.js["'`]/g;

/**
 * The src file a dist module path (`core/model/yaml.js` or `core/model/yaml`) maps to.
 * @param {string} rel
 */
const srcOf = (rel) => `src/${rel.replace(/\.js$/, "")}.ts`;

/**
 * Whether `const <name> = <initializer>;` in `text` holds exactly one dist/…js literal.
 * @param {string} text
 * @param {string} name
 */
function constIsDist(text, name) {
  const m = new RegExp(
    `\\bconst\\s+${name.replace(/\$/g, "\\$")}\\s*=([^;]*);`,
  ).exec(text);
  return m !== null && [...(m[1] ?? "").matchAll(DIST_LITERAL)].length === 1;
}

/**
 * The module references in one file: relative and bare specifiers, and dist modules.
 * The CAP-154 scan; `isDist` is the const check behind `import(${JSON.stringify(<name>)})`.
 * @param {string} text
 * @param {(text: string, name: string) => boolean} [isDist]
 * @returns {{ specs: string[], dist: string[] } | string}
 */
function scan(text, isDist = constIsDist) {
  const specs = [
    ...[...text.matchAll(STATIC)].map((m) => m[1] ?? ""),
    ...[...text.matchAll(BARE_IMPORT)].map((m) => m[1] ?? ""),
  ];
  for (const m of text.matchAll(DYNAMIC)) {
    const rest = text.slice((m.index ?? 0) + m[0].length);
    const literal = LITERAL_ARG.exec(rest);
    if (literal) {
      specs.push(literal[1] ?? "");
      continue;
    }
    if (DIST_ARG.test(rest)) continue;
    const name = NAME_ARG.exec(rest)?.[1];
    if (name !== undefined && isDist(text, name)) continue;
    return `unrecognised import( form: import(${rest.slice(0, 60).split("\n")[0] ?? ""}`;
  }
  const dist = [
    ...[...text.matchAll(DIST_CALL)].map((m) => m[1] ?? ""),
    ...[...text.matchAll(DIST_LITERAL)].map((m) => m[1] ?? ""),
  ];
  return { specs, dist };
}

/**
 * Keywords an operand must follow, so a `/` after one starts a regex literal. Those of
 * UNSURE_AFTER are not here: they can also name a variable or a type, or end a type.
 */
const REGEX_AFTER = new Set([
  "return",
  "typeof",
  "instanceof",
  "in",
  "new",
  "delete",
  "throw",
  "case",
  "do",
  "else",
  "default",
  "extends",
]);
const UNSURE_AFTER = new Set(["of", "yield", "await", "void"]);

// Sticky: an identifier or keyword with its escapes, and a number.
const WORD =
  /(?:[\p{ID_Continue}$\u200c\u200d]|\\u\{[\da-f]+\}|\\u[\da-f]{4})+/iuy;
const NUMBER =
  /0[xob]\w+|0[0-7]+(?!\d)|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:e[+-]?[\d_]+)?n?/iy;

/**
 * @typedef {"start" | "operand" | "member" | "division?" | "regex literal?"} Before what
 *   the code before a point proves about a `/` there. "start": an operand must come, so it
 *   opens a regex literal. "operand": one ended on this line, so it divides. "member": a
 *   name must come, after `.` or `#`. The other two prove nothing; the word names the
 *   usual reading, for the reason.
 */

/**
 * @typedef {{ at: number, body: string, more: boolean }} Literal a string (at its opening
 *   quote) or a template text chunk (at its first character), with its raw body; `more`
 *   is true for a chunk that ends at `${`, so more text follows it in the same template
 * @typedef {{ code: string, mask: string, literals: Literal[] }} Lexed `code` is the text
 *   with every comment replaced by spaces; `mask` also blanks the bodies of strings,
 *   template text and regex literals (delimiters and `${…}` code kept). Newlines are kept,
 *   so offsets and line numbers match the text.
 */

/**
 * One pass over a JS or TS source. Fails closed, with a reason, where it can be wrong: a
 * `'` or `"` string that reaches a newline, a regex literal that does, a string,
 * template, `${`, block comment or regex literal still open at the end of the text, or a
 * `/` that may be a division or a regex literal where the choice changes what is read.
 * @param {string} text
 * @param {boolean} script whether the file is CommonJS, so not a module
 * @returns {Lexed | string}
 */
function lex(text, script) {
  const n = text.length;
  const code = text.split("");
  const mask = text.split("");
  /** @type {Literal[]} */
  const literals = [];
  /** @param {string[]} out @param {number} from @param {number} to */
  const blank = (out, from, to) => {
    for (let k = from; k < to; k++) if (text[k] !== "\n") out[k] = " ";
  };
  /** @param {string} what @param {number} at */
  const open = (what, at) =>
    `cannot read comments and strings: ${what} at line ${text.slice(0, at).split("\n").length}`;
  /** @type {Before} */
  let before = "start";
  let last = { token: "", end: 0 }; // the last `...` or word
  /** Whether only blanks stand between `token` and `at`. @param {string} token @param {number} at */
  const follows = (token, at) =>
    last.token === token && mask.slice(last.end, at).join("").trim() === "";
  // A `/` is read only where `before` proves what it is, or where no other `/` is left on
  // its line to close a regex literal. Any other `/` may be either, and a regex literal
  // ends on its line, so the two readings can differ only up to the line's end: the file
  // fails closed if the rest of the line could open a string, template or comment, or move
  // the end of a `${`; if not, that rest is kept as code and proves nothing.
  /** @param {number} at the `/` @param {string} rest its line after it */
  const unproven = (at, rest) => {
    const risk = (exprs.length > 0 ? /["'`{}]|\/[/*]/ : /["'`]|\/[/*]/).exec(
      rest,
    );
    if (risk === null) return null;
    const slash = before === "regex literal?" ? "regex literal" : "division";
    // Read as a division, a quote with no partner on the line keeps the plain reason for an open string.
    const closed = /(["'])(?:\\.|(?!\1)[^\\])*\1/g;
    if (
      slash === "division" &&
      /["']/.test(risk[0]) &&
      /["']/.test(rest.replace(closed, ""))
    )
      return open("string", at);
    /** @type {Record<string, string>} */
    const names = {
      "`": "template",
      "//": "line comment",
      "/*": "block comment",
      "{": "brace",
      "}": "brace",
    };
    return open(`${names[risk[0]] ?? "string"} after a ${slash}`, at);
  };
  /** @type {{ depth: number, at: number }[]} the brace depth and template of each `${` */
  const exprs = [];
  let depth = 0;
  let inTemplate = false;
  let template = 0;
  // A block comment later on the line of any division fails closed too (ed709780).
  let division = -1;
  // JS ends a line at a lone CR, U+2028 and U+2029 too; this reader counts only LF.
  const terminator = /\r(?!\n)|[\u2028\u2029]/.exec(text);
  if (terminator) return open("a line end other than LF", terminator.index);
  let i = text.startsWith("#!") ? text.indexOf("\n") : 0;
  if (i < 0) i = n;
  blank(code, 0, i);
  blank(mask, 0, i);
  while (i < n) {
    if (inTemplate) {
      const start = i;
      while (i < n && text[i] !== "`" && !text.startsWith("${", i))
        i += text[i] === "\\" ? 2 : 1;
      if (i >= n) return open("template", template);
      blank(mask, start, i);
      literals.push({
        at: start,
        body: text.slice(start, i),
        more: text[i] !== "`",
      });
      if (text[i] === "`") {
        inTemplate = false;
        before = "operand";
        i += 1;
      } else {
        exprs.push({ depth, at: template });
        inTemplate = false;
        before = "start";
        i += 2;
      }
      continue;
    }
    const c = text[i] ?? "";
    if (c === "\n") {
      // A statement may have ended here with no semicolon, so a regex literal may follow.
      if (before === "operand") before = "division?";
      i += 1;
    } else if (/\s/.test(c)) {
      i += 1;
    } else if (c === "/" && text[i + 1] === "/") {
      const nl = text.indexOf("\n", i);
      const end = nl < 0 ? n : nl;
      blank(code, i, end);
      blank(mask, i, end);
      i = end;
    } else if (c === "/" && text[i + 1] === "*") {
      const close = text.indexOf("*/", i + 2);
      if (close < 0) return open("block comment", i);
      if (division >= 0 && !text.slice(division, i).includes("\n"))
        return open("block comment after a division", i);
      blank(code, i, close + 2);
      blank(mask, i, close + 2);
      if (before === "operand" && text.slice(i, close).includes("\n"))
        before = "division?";
      i = close + 2;
    } else if (c === "/" && before === "start") {
      let k = i + 1;
      let inClass = false;
      for (;;) {
        const ch = text[k];
        if (ch === undefined || ch === "\n") return open("regex literal", i);
        if (ch === "\\") k += text[k + 1] === "\n" ? 1 : 2;
        else if (ch === "/" && !inClass) break;
        else {
          if (ch === "[") inClass = true;
          else if (ch === "]") inClass = false;
          k += 1;
        }
      }
      blank(mask, i + 1, k);
      i = k + 1;
      while (i < n && /[a-z]/i.test(text[i] ?? "")) i++;
      before = "operand";
    } else if (c === "/") {
      const nl = text.indexOf("\n", i);
      const end = nl < 0 ? n : nl;
      const rest = text.slice(i + 1, end);
      if (before === "operand" || !rest.includes("/")) {
        division = i;
        before = "start";
        i += 1;
      } else {
        const reason = unproven(i, rest);
        if (reason !== null) return reason;
        before = "division?";
        i = end;
      }
    } else if (c === "'" || c === '"') {
      let k = i + 1;
      for (;;) {
        const ch = text[k];
        if (ch === undefined || ch === "\n") return open("string", i);
        if (ch === "\\") k += text.startsWith("\r\n", k + 1) ? 3 : 2;
        else if (ch === c) break;
        else k += 1;
      }
      blank(mask, i + 1, k);
      literals.push({ at: i, body: text.slice(i + 1, k), more: false });
      before = "operand";
      i = k + 1;
    } else if (c === "`") {
      inTemplate = true;
      template = i;
      i += 1;
    } else if (c === "{") {
      depth += 1;
      before = "start";
      i += 1;
    } else if (c === "}") {
      const top = exprs.at(-1);
      if (top !== undefined && top.depth === depth) {
        exprs.pop();
        inTemplate = true;
        template = top.at;
      } else depth -= 1;
      before = "division?"; // the end of a block or of an object
      i += 1;
    } else if (/^\.?\d/.test(text.slice(i, i + 2))) {
      NUMBER.lastIndex = i;
      i += NUMBER.exec(text)?.[0].length ?? 1;
      before = "operand";
    } else {
      WORD.lastIndex = i;
      const word = WORD.exec(text)?.[0];
      if (word !== undefined) {
        if (before === "member") before = "operand";
        // The type query `typeof default` may name a keyword, so that proves nothing.
        else if (REGEX_AFTER.has(word))
          before = follows("typeof", i) ? "regex literal?" : "start";
        // In a module, `yield` right after a spread is the keyword: a type there ends.
        else if (word === "yield" && !script && follows("...", i))
          before = "start";
        else before = UNSURE_AFTER.has(word) ? "regex literal?" : "operand";
        i += word.length;
        last = { token: word, end: i };
      } else if (text.startsWith("...", i)) {
        before = "start";
        i += 3;
        last = { token: "...", end: i };
      } else if (text.startsWith("++", i) || text.startsWith("--", i)) {
        i += 2; // postfix after an operand, prefix at a start: `before` holds
      } else {
        if (c === "." || c === "#") before = "member";
        else if (c === "]") before = "operand";
        else if (text.startsWith("=>", i - 1) || "([,;:?&|^~=<*%+-".includes(c))
          before = "start";
        // `)` may end a condition, `>` a type; a `!` is non-null after an operand and
        // a negation at a start, so `before` holds.
        else if (c !== "!") before = "division?";
        i += 1;
      }
    }
  }
  if (inTemplate) return open("template", template);
  const top = exprs.at(-1);
  if (top !== undefined) return open("${", top.at);
  return { code: code.join(""), mask: mask.join(""), literals };
}

/**
 * H2 on the blanked copy: `const <name> =` appears exactly once in the file, and its
 * initializer holds exactly one literal, the `dist/…js` one.
 * @param {Lexed} lx
 * @param {string} name
 */
function constIsDistStrict(lx, name) {
  const decl = new RegExp(
    `(?<![\\w$])const\\s+${name.replace(/\$/g, "\\$")}\\s*=`,
    "g",
  );
  const decls = [...lx.code.matchAll(decl)];
  const first = decls[0];
  if (decls.length !== 1 || first === undefined) return false;
  const from = (first.index ?? 0) + first[0].length;
  const end = lx.mask.indexOf(";", from);
  if (end < 0) return false;
  const inside = lx.literals.filter((l) => l.at >= from && l.at < end);
  return (
    inside.length === 1 &&
    [...lx.code.slice(from, end).matchAll(DIST_LITERAL)].length === 1
  );
}

const QUOTED = /^\s*["']([^"']+)["']\s*\)/;
const DIST_ANY = /(?<![\w$]|(?<!\.\.)\.)DIST\(/g;
const DIST_IN_TEXT = /\bdist\/[\w./-]+?\.js/g;
const SPACED_IMPORT = /(?<![\w$]|(?<!\.\.)\.)import\s+\(/g;
const REQUIRE = /(?<![\w$]|(?<!\.\.)\.)require\s*\(/g;
const CREATE_REQUIRE = /(?<![\w$]|(?<!\.\.)\.)createRequire\s*\(/g;
const CREATE_REQUIRE_CALL = /^[^()]*\)\s*\(\s*["']([^"']+)["']\s*\)/;
const MODULE_WORD = /(?<![\w$]|(?<!\.\.)\.)(?:import|export)(?![\w$])/g;
// Sticky forms, tried at each import or export word of the mask.
// import.meta, import( and a property key (`import:` or `export?:`), which is no statement.
const AT_NOT_STATIC = /(?:import\s*[.(]|(?:import|export)\s*\??:)/y;
const AT_BARE = /import\s*(["'])/y;
const AT_STATIC = /(?:import|export)(?=[\s{*])[^;]*?(?<![\w$])from\s*(["'])/y;
const AT_EXPORT_DECL =
  /export\s+(?:default|const|let|var|function|class|async|interface|enum|abstract|declare|namespace|type(?=\s+[\w$]))(?![\w$])/y;
const AT_EXPORT_LOCAL = /export(?:\s+type)?\s*\{[^}]*\}(?!\s*from(?![\w$]))/y;

/**
 * @param {string} text
 * @param {number} at
 */
const lineOf = (text, at) => text.slice(0, at).split("\n").length;

/**
 * The CAP-160 rules, read on the blanked copy so a comment can neither hide nor fire
 * them: the CAP-154 scan with the strict const check (H2), H1, H3, the spaced import form
 * (G-c), require and createRequire (G-d), and every import or export word in code read
 * to its end (L-1), which also reads the compact static form (G-c).
 * @param {Lexed} lx
 * @returns {{ specs: string[], dist: string[] } | string}
 */
function codeReferences(lx) {
  const { code, mask } = lx;
  const base = scan(code, (_, name) => constIsDistStrict(lx, name));
  if (typeof base === "string") return base;
  const specs = [...base.specs];
  /** @param {number} at */
  const snippet = (at) => code.slice(at, at + 60).split("\n")[0] ?? "";
  for (const m of code.matchAll(DIST_ANY)) {
    const at = (m.index ?? 0) + m[0].length;
    if (!QUOTED.test(code.slice(at)))
      return `DIST( with a non-literal argument at line ${lineOf(code, at)}: ${snippet(m.index ?? 0)}`;
  }
  for (const l of lx.literals) {
    for (const m of l.body.matchAll(DIST_IN_TEXT)) {
      if (l.more || (m.index ?? 0) + m[0].length !== l.body.length)
        return `a dist path with more text in its string at line ${lineOf(code, l.at)}: ${m[0]}`;
    }
  }
  for (const m of code.matchAll(SPACED_IMPORT)) {
    const at = (m.index ?? 0) + m[0].length;
    const literal = QUOTED.exec(code.slice(at));
    if (literal) specs.push(literal[1] ?? "");
    else
      return `spaced import ( with a non-literal argument at line ${lineOf(code, at)}: ${snippet(m.index ?? 0)}`;
  }
  for (const m of code.matchAll(REQUIRE)) {
    const at = (m.index ?? 0) + m[0].length;
    const literal = QUOTED.exec(code.slice(at));
    if (literal) specs.push(literal[1] ?? "");
    else
      return `require( with a non-literal argument at line ${lineOf(code, at)}: ${snippet(m.index ?? 0)}`;
  }
  for (const m of code.matchAll(CREATE_REQUIRE)) {
    const at = (m.index ?? 0) + m[0].length;
    const call = CREATE_REQUIRE_CALL.exec(code.slice(at));
    if (call) specs.push(call[1] ?? "");
    else
      return `createRequire in an unrecognised form at line ${lineOf(code, at)}: ${snippet(m.index ?? 0)}`;
  }
  /** The specifier of the literal that opens at `at`, if any. @param {number} at */
  const literalAt = (at) => lx.literals.find((l) => l.at === at)?.body;
  for (const m of mask.matchAll(MODULE_WORD)) {
    const at = m.index ?? 0;
    /** @param {RegExp} re */
    const sticky = (re) => {
      re.lastIndex = at;
      return re.exec(mask);
    };
    if (sticky(AT_NOT_STATIC)) continue;
    if (sticky(AT_EXPORT_DECL) || sticky(AT_EXPORT_LOCAL)) continue;
    const form = sticky(AT_BARE) ?? sticky(AT_STATIC);
    const spec =
      form === null
        ? undefined
        : literalAt(at + form[0].length - (form[1] ?? "").length);
    if (spec !== undefined) {
      specs.push(spec);
      continue;
    }
    return `an ${m[0]} this reader cannot finish at line ${lineOf(code, at)}: ${snippet(at)}`;
  }
  return { specs, dist: base.dist };
}

/**
 * The module references in one file: the union of the CAP-154 scan on the raw text and
 * the CAP-160 rules on the copy with comments blanked. A reason from either fails closed.
 * @param {string} text
 * @param {boolean} script
 * @returns {{ specs: string[], dist: string[] } | string}
 */
function references(text, script) {
  const raw = scan(text);
  if (typeof raw === "string") return raw;
  const lx = lex(text, script);
  if (typeof lx === "string") return lx;
  const more = codeReferences(lx);
  if (typeof more === "string") return more;
  return {
    specs: [...raw.specs, ...more.specs],
    dist: [...raw.dist, ...more.dist],
  };
}

/**
 * The static import closure of `entry` (itself included), or the first fail-closed reason.
 * @param {string} entry
 * @param {Tree} tree
 * @returns {Closure}
 */
export function closure(entry, tree) {
  const seen = new Set();
  const queue = [entry];
  while (queue.length > 0) {
    const file = /** @type {string} */ (queue.shift());
    if (seen.has(file)) continue;
    seen.add(file);
    // L-2: a committed <stem>.js beside a closure <stem>.ts joins the closure.
    const sibling = file.replace(/\.ts$/, ".js");
    if (sibling !== file && tree.has(sibling)) queue.push(sibling);
    const refs = references(tree.read(file), /\.c[jt]s$/.test(file));
    if (typeof refs === "string") return `${file}: ${refs}`;
    for (const rel of refs.dist) {
      const src = srcOf(rel);
      if (!tree.has(src)) return `${file}: dist/${rel} has no ${src}`;
      queue.push(src);
    }
    for (const spec of refs.specs) {
      if (!spec.startsWith(".")) continue; // node: and bare: package-lock.json covers them
      const target = path.posix.normalize(
        path.posix.join(path.posix.dirname(file), spec),
      );
      const ts = target.replace(/\.js$/, ".ts");
      if (tree.has(ts)) queue.push(ts);
      else if (tree.has(target)) queue.push(target);
      else return `${file}: unresolved import ${spec}`;
    }
  }
  return [...seen].sort();
}

/**
 * The pure core: which gated files run, given the changed paths and each closure.
 * @param {readonly string[]} changedPaths
 * @param {Readonly<Record<string, Closure>>} closures
 * @returns {Selection}
 */
export function select(changedPaths, closures) {
  const changed = [...new Set(changedPaths)].sort();
  /** @type {Selection} */
  const out = { run: [], exclude: [], reasons: {} };
  for (const g of [...GATED].sort()) {
    const c = closures[g] ?? "no closure";
    if (typeof c === "string") {
      out.run.push(g);
      out.reasons[g] = c;
      continue;
    }
    const triggers = new Set([g, ...c, ...FIXED_TRIGGERS]);
    const matched = changed.filter((p) => triggers.has(p));
    (matched.length > 0 ? out.run : out.exclude).push(g);
    out.reasons[g] = matched;
  }
  return out;
}

/**
 * @param {string[]} args
 * @param {string} cwd
 */
function git(args, cwd) {
  // GIT_* is stripped so a hook-set GIT_DIR or GIT_INDEX_FILE cannot redirect the read.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
  );
  return execFileSync("git", args, {
    cwd,
    env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
    timeout: 30_000,
    killSignal: "SIGKILL",
  });
}

/**
 * Every gated file failed closed for one reason.
 * @param {string} reason
 * @returns {Selection}
 */
const allRun = (reason) =>
  select([], Object.fromEntries(GATED.map((g) => [g, reason])));

/**
 * @param {string} base
 * @param {string} cwd
 * @returns {{ mergeBase: string | null, head: string | null } & Selection}
 */
function decide(base, cwd) {
  let head = null;
  let mergeBase = null;
  try {
    git(["rev-parse", "--verify", "--quiet", `${base}^{commit}`], cwd);
  } catch (e) {
    // G-f: git itself could not be started, which is not a base that fails to resolve.
    if (e instanceof Error && "code" in e && e.code === "ENOENT") {
      const detail = e.message.split("\n")[0] ?? "";
      return { mergeBase, head, ...allRun(`git could not be run: ${detail}`) };
    }
    return { mergeBase, head, ...allRun(`base does not resolve: ${base}`) };
  }
  try {
    head = git(["rev-parse", "HEAD"], cwd).trim();
    mergeBase = git(["merge-base", base, "HEAD"], cwd).trim();
    if (git(["status", "--porcelain", "--untracked-files=no"], cwd) !== "") {
      return { mergeBase, head, ...allRun("tracked files are dirty") };
    }
    // S21: a tracked file git does not compare with the index can hide an edit from
    // the status check above. Lowercase tag: assume-unchanged; S or s: skip-worktree.
    for (const entry of git(["ls-files", "-v", "-z"], cwd).split("\0")) {
      const tag = entry.slice(0, 1);
      const flag = /^[sS]$/.test(tag)
        ? "skip-worktree"
        : /^[a-z]$/.test(tag)
          ? "assume-unchanged"
          : null;
      if (flag === null) continue;
      return {
        mergeBase,
        head,
        ...allRun(`tracked file is marked ${flag}: ${entry.slice(2)}`),
      };
    }
    const changed = git(
      ["diff", "--no-renames", "--name-only", "-z", `${base}...HEAD`],
      cwd,
    )
      .split("\0")
      .filter((p) => p !== "");
    const files = new Set();
    const links = new Set();
    for (const entry of git(["ls-tree", "-r", "-z", "HEAD"], cwd).split("\0")) {
      const tab = entry.indexOf("\t");
      if (tab < 0) continue;
      const p = entry.slice(tab + 1);
      files.add(p);
      if (entry.startsWith("120000 ")) links.add(p);
    }
    /** @type {Tree} */
    const tree = {
      has: (p) => files.has(p),
      read: (p) => git(["show", `HEAD:${p}`], cwd),
    };
    const closures = Object.fromEntries(
      GATED.map((g) => {
        const c = tree.has(g) ? closure(g, tree) : `${g}: not at HEAD`;
        // G-b: a symlink's target is not read, so an edit to it would not be seen.
        const link =
          typeof c === "string" ? undefined : c.find((p) => links.has(p));
        return [
          g,
          link === undefined
            ? c
            : `${link}: closure member is a symlink at HEAD`,
        ];
      }),
    );
    // S22: an untracked or ignored <stem>.js beside a closure <stem>.ts, which a run
    // could load in place of what HEAD holds.
    const top = git(["rev-parse", "--show-toplevel"], cwd).trim();
    for (const c of Object.values(closures)) {
      if (typeof c === "string") continue;
      for (const p of c) {
        const js = p.replace(/\.ts$/, ".js");
        if (js !== p && !files.has(js) && existsSync(path.join(top, js))) {
          return {
            mergeBase,
            head,
            ...allRun(`untracked or ignored .js beside a closure .ts: ${js}`),
          };
        }
      }
    }
    return { mergeBase, head, ...select(changed, closures) };
  } catch (e) {
    const detail = e instanceof Error ? e.message.split("\n")[0] : String(e);
    return { mergeBase, head, ...allRun(`git error: ${detail ?? ""}`) };
  }
}

const USAGE =
  "usage: node scripts/gate-tier.mjs --base <ref> [--exclude-list]\n";

/**
 * @param {string[]} args
 * @param {string} cwd
 * @returns {{ code: number, stdout: string, stderr: string }}
 */
export function main(args, cwd) {
  let base;
  let list = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--base" && base === undefined && i + 1 < args.length) {
      base = args[++i];
    } else if (a === "--exclude-list" && !list) {
      list = true;
    } else {
      return {
        code: 2,
        stdout: "",
        stderr: `gate-tier: bad argument ${String(a)}\n${USAGE}`,
      };
    }
  }
  if (base === undefined || base === "") {
    return {
      code: 2,
      stdout: "",
      stderr: `gate-tier: --base is required\n${USAGE}`,
    };
  }
  const d = decide(base, cwd);
  const stdout = list
    ? `${d.exclude.join(",")}\n`
    : `${JSON.stringify({ base, mergeBase: d.mergeBase, head: d.head, run: d.run, exclude: d.exclude, reasons: d.reasons }, null, 2)}\n`;
  return { code: 0, stdout, stderr: "" };
}

if (import.meta.main) {
  const result = main(process.argv.slice(2), process.cwd());
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  process.exitCode = result.code;
}
