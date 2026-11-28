---
id: 20261128T214158Z-tech-lead-decision-77e3c44e
kind: decision
by: tech-lead
at: 2026-11-28T21:41:58.452Z
verified_by: 
confidence: high
refs:
  - CAP-055
  - ADR-0002
  - ADR-0007
  - ADR-0001
  - ADR-0016
  - NFR-01
  - NFR-10
  - NFR-14
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
  - 20261128T213541Z-ba-pm-decision-699ec3f5
  - 20261128T085119Z-architect-design-decision-1aa040a4
  - 20261128T085119Z-architect-design-decision-95d8119d
  - 20261128T090829Z-architect-design-decision-6ddf013d
  - 20261128T180243Z-architect-design-decision-27a54df8
  - 20261128T180613Z-architect-design-decision-af4029a5
  - 20261128T213416Z-tech-lead-decision-159ffbaa
  - CAP-007
  - CAP-012
  - CAP-056
supersedes: 
seal: sha256:6ce4931e032706f2a0fe83281439108eeb1f379597cedb9e5ea34f2df861ce6d
---

Tech Lead plan, CAP-055 (Workflow 04 step 2), subtask cap-055-tl1, 2026-11-28.

Level: senior. Adapter: grugops-software-engineer-senior. Sum 9. Size L (not XL). Verdict: no SPLIT_REQUIRED, one PR. Branch: grugops/ticket-to-pr-CAP-055, cut from main 7b2a5d2.

Sources read: the ticket; ADR-0002 rule 4 in full (gf-arch15, gf-arch16, gf-arch18, gf-arch19 as committed) and rule 2 (gf-arch16 node:util line); ADR-0007 Output and Consequences (gf-arch15); ADR-0001 YAML row; BA/PM note 20261128T213541Z-ba-pm-decision-699ec3f5 (gf-plan11); the CAP-012 plan 20261128T213416Z-tech-lead-decision-159ffbaa and Orchestrator split decision 20261128T213520Z-orchestrator-decision-92a2d05c (cap-012); the CAP-007 and CAP-056 tickets. On main 7b2a5d2: src/core/model/canonical.ts, yaml.ts, hash.ts, src/cli/main.ts, src/cli/commands.ts, eslint.config.js, docs/commands.md, package.json, tsconfig.json, vitest.config.ts, and the tests named below. Context cap-055 was empty before this note.

Notation: characters are written as U+XXXX here. "JSON escape of U+202E" means the 6 ASCII characters backslash, u, 2, 0, 2, e. Nothing in this note is a raw member of the set.

## Facts measured on main 7b2a5d2 (they settle the ticket's UNKNOWN - verify test notes)
- CAP-006 test hook: EXISTS. run(argv, io, registry) takes a registry, and test/cli/main.test.ts has a probe(name, extra) helper whose run() can return any registered error with any field, or throw. Criteria 5 to 8 use it. No hook under src is needed.
- CAP-005/CAP-006 goldens holding a member of the set: NONE. A scripted scan of every src/, test/ and docs/ file on main for the 195 code points finds raw members only in test/core/positions/rows.test.ts and rows-qe.test.ts (CAP-016 CSV-reader tests, raw U+202E inside input strings). Those files never call canonicalJson or stringifyBook and are not criterion 19 files. Leave them alone (coding rule 12; flag only).
- canonical.ts and yaml.ts are unchanged between 16a2b42 and main (git diff empty), so "bytes at 16a2b42" in criteria 10 and 12 means main's current output.
- stringifyBook has 0 production callers. Its tests: test/core/model/yaml.test.ts (5 cases), test/core/model/edges.test.ts (the lookalikes case at line 85-89 asserts out.startsWith("k: "), which breaks under defaultKeyType null and must move to the quoted-key form), test/core/model/replan-qe.test.ts (R4 cases: type and trailing LF only, expected to pass unedited).
- canonicalJson callers in src: src/core/model/hash.ts (sha256Canonical) and src/cli/main.ts (the --json document). Tests calling it: canonical.test.ts (25), edges.test.ts (6), escalation-qe.test.ts (13), replan-qe.test.ts (6). None asserts a member of the set, so all should pass unedited (criterion 12). edges.test.ts line 32 asserts the lone-surrogate escape, which the set does not touch.
- clean() in src/cli/main.ts has 3 call sites (JSON-mode stderr; text-mode stdout and stderr). Existing CLI tests assert the C0/C1 behaviour it already has (main.test.ts line 325-331, contract-qe.test.ts line 151-157 and 237-241, contract.test.ts line 211); the new escapes keep those outputs, so they should pass unedited.
- fast-check 4.11 is already a dev dependency (canonical.test.ts uses fc). No new dependency is needed. yaml is 2.9.1 in the lockfile.
- tsconfig lib es2024: Object.groupBy, Object.hasOwn and WeakRef are typed; Float16Array is not, so its case is guarded at runtime in the test.
- node:util/types predicates on the Node 24.11.0 floor: still UNKNOWN - verify; the ADR-0016 CI matrix proves it. Local runs are Node 26.12.1.

## Scope (every place the change reaches)
Production: src/core/model/escape.ts (new), src/core/model/canonical.ts, src/core/model/yaml.ts, src/cli/main.ts, eslint.config.js, docs/commands.md.
Tests: 7 new files and 2 edited (list in the tasks). Exports: escape.ts is a new internal module; src/index.ts is not touched. hash.ts is not edited (it inherits the new canonical bytes and refusals). commands.ts is not edited (help and version renderers print code literals only; the document pass covers stdout).

## Dropped (nobody asked for them)
- mdInline and mdFence (CAP-030 or CAP-026).
- The 64-code-point cut and moving untrusted text out of message and hint (CAP-017).
- POSIX shell quoting of the exact commands (CAP-017).
- Refusing input that holds a member of the set (NFR-14 keeps cells exact).
- A lint rule for ADR-0002 rule 3; deny-list residuals (iterators without a predicate, DisposableStack, Temporal, Intl, private fields, Proxies, WeakRef/FinalizationRegistry with own keys, V8 externals).
- Escaping lone surrogates or a backslash in text mode (not in ADR-0007; text output is not reversible by design).
- A Unicode property class, a configurable set, a CLI-only JSON post-escape, colour or TTY handling, exporting escape.ts from src/index.ts, any change to hash.ts.

## Never-cut floor
- 0 raw members of the set in --json output, text stdout, stderr and stringifyBook output; 0 forged capdesk: lines from a value (NFR-14).
- The set is enumerated ranges in one module; never a property class; no second copy (NFR-01).
- Round trip exact: JSON.parse(canonicalJson(v)) and the ADR-0001 YAML parse return the same values.
- The ADR vector rows held verbatim (criteria 1 and 15), built from ADR-0002 as committed after gf-arch19 (7b83b7a).
- CanonicalJsonError for every deny-list brand and for an inherited value in an array hole, so no hash ever equals sha256Canonical({}) by accident (data integrity).
- Criterion 19 raw-character guard.

## Dev tasks (in order; test first per task)

T1. src/core/model/escape.ts (new) + test/core/model/escape.test.ts (new). Criteria 2 (set half), 4.
- Export the 195-member set as an enumerated, frozen array of [first, last] code-point ranges, exactly ADR-0002's 11 ranges, written as numeric literals (0x7f..0x9f and so on), plus a predicate inEscapeSet(cp). No property class; no raw characters in the source.
- Export the two text-mode escapes (ADR-0007 Output): escapeValue(s): U+0000-U+001F and U+007F-U+009F become \xNN (2 lowercase hex; tab, LF, CR included); every other member becomes \u{...} (lowercase hex, at least 4 digits, padStart(4, "0")); everything else unchanged, backslash included. escapeDocument(s): the same, except LF (U+000A) and tab (U+0009) are kept.
- Names are a suggestion; ADR-0002 says only "exports the set and the two text-mode escapes".
- Tests: Given the ADR range list rebuilt in the test file independently (criterion 2 note), when compared with the exported set, then exactly 195 code points and equal. Given each boundary neighbour U+007E, U+00A0, U+200A, U+2027, U+202F, U+2065, U+2070, U+FFFC, U+E0080, then inEscapeSet is false. Given tab, LF, CR, U+001B, U+009B, U+E0041, U+202E, when escapeValue runs, then \x09, \x0a, \x0d, \x1b, \x9b, \u{e0041}, \u{202e}. Given the same through escapeDocument, then tab and LF raw, the rest as above. Given "a\b" (a backslash), then unchanged.

T2. src/core/model/canonical.ts: the JSON escape pass. Test file test/core/model/canonical-escape.test.ts (new). Criteria 1, 2 (serialisation half), 3.
- Every string, keys included, is JSON.stringify'd as now, then each member of the set becomes a lowercase backslash-u + 4 hex escape; above U+FFFF, two lowercase surrogate escapes (hi = 0xd800 + ((cp - 0x10000) >> 10), lo = 0xdc00 + ((cp - 0x10000) & 0x3ff)). Import inEscapeSet (or the ranges) from ./escape.js. Keys still sorted by byCodeUnit on the unescaped key (sort before escaping, as now).
- Tests: the 8 gf-arch15/gf-arch19 rows verbatim (criterion 1), byte for byte, including the key row and the U+00E9 row (raw c3 a9). Each of the 195 code points written as its escape, U+E0041 as 12 ASCII characters; the 9 neighbours written raw (criterion 2). fast-check property, fixed seed, numRuns >= 1000, strings from the whole set, astral code points and lone surrogates: JSON.parse round trip deep-equal, no raw member in the output (criterion 3).
- Do not edit canonical.test.ts or the other CAP-005 tests (criterion 12 says unedited).

T3. src/core/model/canonical.ts: the object domain and the hole check. Test file test/core/model/canonical-domain.test.ts (new). Criteria 9, 10, 11, 12.
- Array branch: replace `i in value` with `Object.hasOwn(value, i)`.
- Object branch, in this order: (1) the unchanged prototype check and its "not a plain object" reason; (2) the 13 node:util/types rows, imported as `node:util/types` (never the bare `util/types`: CAP-056 criterion 3 refuses a bare specifier in src/core); (3) checkOwnKeys; (4) the two probes, only when Reflect.ownKeys(value).length === 0: WeakRef.prototype.deref called on the value, and FinalizationRegistry.prototype.unregister called on the value with a fresh {} token; a probe that returns without throwing means the brand. Read both methods once at module load. The reason names the brand (for example "built-in Map is not a plain object").
- Lint hazard to verify: typescript-eslint recommendedTypeChecked includes @typescript-eslint/unbound-method, which may flag reading the prototype method into a const. Do not use an inline eslint-disable in src/core (CAP-056 turns on noInlineConfig there). Pick a form lint accepts, keep "read once at load", and record the choice. Do not reference globalThis (banned in src/core).
- Tests: every row's built-in with prototype set to null and to Object.prototype, at top level (path $) and nested as { v } (path $.v): CanonicalJsonError and the path, and sha256Canonical throws. Cover at least Uint8Array, DataView, Float16Array when typeof Float16Array !== "undefined", the five boxed primitives, a sync and an async generator object, WeakRef and FinalizationRegistry with no own keys, plus Map, Set, WeakMap, WeakSet, Date, Promise, ArrayBuffer, SharedArrayBuffer, Map and Set iterators. Assert class and path, never wording (criterion 9). A Map with its own prototype: "not a plain object" at the same path as on main (criterion 10). Array.prototype[1] set, then Object.prototype[1] set, each deleted in finally: canonicalJson([1,,3]) throws at $[1] (criterion 11). The six accepted objects (literal, Object.create(null) with properties, JSON.parse('{"__proto__":1,"b":2}'), Object.groupBy result, RegExp groups object, frozen object): bytes equal to main's output (hard-code the expected strings measured on main before the change) (criterion 12). The existing sparse-array test uses an inline eslint-disable for no-sparse-arrays in a test file; that is allowed outside src/core.

T4. src/core/model/yaml.ts: quoted strings and the YAML escape pass. Test files test/core/model/yaml-escape.test.ts (new), test/core/model/yaml.test.ts (edit), test/core/model/edges.test.ts (edit one case). Criteria 15, 16, 17, 18.
- Add defaultStringType: "QUOTE_DOUBLE" and defaultKeyType: null to BOOK_YAML_OPTIONS (still frozen, still the only options). Then one pass over the output: each member of the set becomes backslash-u + 4 lowercase hex up to U+FFFF, and backslash-U + 8 lowercase hex above it (U+E0041 becomes 10 ASCII characters). Import from ./escape.js.
- Tests (new file): the 8 gf-arch18 rows verbatim, first line byte for byte, document ends with exactly one LF; the key row as stringifyBook({ [key]: 1 }) (criterion 15). fast-check, fixed seed, numRuns >= 1000, keys and values from the set, C0 controls, lone surrogates, astral code points, YAML indicator characters and the words NO, yes, on, null, ~, 1.0, 2026-11-27, 1:20; parse back with yaml parse and the ADR-0001 options (version "1.2", schema "core", uniqueKeys true, no customTags, merge false): deep-equal, no raw member, no C0 other than LF (criterion 16). Every string scalar and key double-quoted, numbers/booleans/null plain, no block scalar indicator (criterion 17). Recommended extra case: each of the 195 code points alone gives exactly its \u or \U escape in the output; if yaml 2.9.1 pre-escapes any member in another form (for example a YAML short escape), stop and report it to the Architect rather than adapt the rule.
- Edits (criterion 18): yaml.test.ts keeps its 5 intents (byte-for-byte object, no anchor or alias, caller key order, one trailing LF and no CR, throw for no YAML form) with expected strings moved to the quoted form; the "two" value becomes one line with \n, not a |- block. edges.test.ts line 85-89: the lookalikes case keeps its intent (quoted, reads back the same) and its prefix check becomes the quoted-key form. replan-qe.test.ts R4 should pass unedited.

T5. src/cli/main.ts: replace clean(). Test file test/cli/escape.test.ts (new). Criteria 4 (CLI half), 5, 6, 7, 8.
- Delete clean(). Import the two escapes from ../core/model/escape.js. In problemLine, run the value escape on message, hint, file and field (code is a registry literal; line is a number). The renderer writes the line breaks. Run the document pass on the whole text stdout, the whole text stderr and the JSON-mode stderr (the 3 former clean() call sites). The stack goes through the document pass only.
- If CAP-007 has merged first: its init text renderer prints data.entries[] names; route each through the value escape here (ADR-0007: text a renderer copies from a directory listing). If CAP-055 merges first, CAP-007 does this itself.
- Tests via run() and probe(): field "x" + LF + "capdesk: ok" gives exactly one line starting "capdesk:" for that problem plus its hint line, field shown as x\x0acapdesk: ok (criterion 5). --as-of=<U+202E>1: text stderr shows \u{202e}1 and no raw U+202E; with --json, stdout holds no raw U+202E, the JSON escape of U+202E in each place (as_of and the error message), and the parsed values equal the exact argument (criterion 6). Field holding tab, CR, U+001B, U+009B, U+E0041: \x09, \x0d, \x1b, \x9b, \u{e0041}, none raw (criterion 7). A handler throwing new Error with U+001B and U+202E in the message: exit 1, stderr shows \x1b and \u{202e}, neither raw, LF line breaks kept (criterion 8).
- Existing CLI tests should pass unedited; if one asserts a raw tab or LF inside a value on stderr, update it to the escaped form and say so in the PR.

T6. eslint.config.js: the node:util ban. Test file test/lint/node-util-ban.test.ts (new; a new file avoids a conflict with CAP-056's test/lint edits). Criterion 13.
- Add "util" to the tier (a) banModules list in coreImportsBase (nodeAndBare gives node:util and util), with an ADR-0002 rule 2 (gf-arch16) message. no-restricted-imports paths match the exact specifier, so node:util/types stays allowed; prove it in the test.
- Tests with eslint.lintText and virtual paths (the determinism.test.ts harness pattern, disableTypeChecked): import { debuglog } from "node:util" as src/core/book/x.ts and src/core/model/x.ts, and import { types } from "util" as src/core/book/x.ts, each a no-restricted-imports error; import { isMap } from "node:util/types" as src/core/model/x.ts and import { parseArgs } from "node:util" as src/cli/x.ts, no finding.

T7. docs/commands.md: replace the line-36 sentence on control bytes. Criterion 14 (docs half).
- State the JSON rule (members of the set as lowercase JSON escapes, surrogate pairs above U+FFFF, values unchanged) and both text-mode levels (value escape, document pass, line structure), each naming src/core/model/escape.ts as the one source. Say text output is not reversible (a backslash is not escaped) and that an exact command holding a member of the set shows escaped in text mode while its JSON value stays exact. Write characters as U+XXXX or ASCII escape text only.

T8. test/core/model/escape-source.test.ts (new): the source guards. Criteria 4, 18, 19.
- escape.ts holds 0 occurrences of the 3 characters backslash, p, {. src/cli/main.ts defines no clean function and imports from core/model/escape.js. canonical.ts and yaml.ts import from ./escape.js. No other file under src holds the distinctive range bounds (for example 0x2066, 0x206f, 0xe007f, 0xfff9 as hex tokens).
- Criterion 19 as a test: the criterion 1, 2 and 15 test sources (canonical-escape.test.ts, escape.test.ts, yaml-escape.test.ts) and docs/commands.md hold 0 raw members of the set. Build the check from the test's own independent range list, never from escape.ts.

## Tooling hazard (measured in gf-arch18, gf-arch19, gf-plan10): read before writing any test
The tool layer turns a typed backslash + u + 4 hex digits into the raw character inside tool parameters (Write, Edit and Bash alike). So:
- Write inputs in JS sources with the brace form \u{...} (for example \u{202e}, \u{e0041}) or String.fromCodePoint(0x202e). Build expected escape text with a helper such as const BS = String.fromCharCode(92), then BS + "u" + hex, or emit the file from a small script; never type backslash-u-4hex.
- Before committing, run the guard: LC_ALL=C.UTF-8 grep -nP '[\x{7f}-\x{9f}\x{ad}\x{61c}\x{180e}\x{200b}-\x{200f}\x{2028}-\x{202e}\x{2060}-\x{2064}\x{2066}-\x{206f}\x{feff}\x{fff9}-\x{fffb}\x{e0000}-\x{e007f}]' over src/core/model/escape.ts, canonical.ts, yaml.ts, src/cli/main.ts, every new test file and docs/commands.md. Expect 0 lines. Read the vector lines with cat -v. (Pattern checked on main: it finds the known raw U+202E in rows.test.ts and nothing in hash.test.ts.)
- T8 makes the same check permanent for the criterion 19 files.

## Gate
npm run lint, npm run typecheck, npm test (coverage threshold 80% lines), npm run build, each exit 0 on a clean tree (criterion 14). Single file: npx vitest run <file>.

## Conflicts with in-flight tickets and the fixture rule
- CAP-007 (Ready for Dev, Tech Lead planning it now in cap-007-tl1): fixture rule from the ticket. Whichever of CAP-055 and CAP-007 merges second regenerates, in the same change, any golden or hash fixture holding a member of the set. If CAP-007 lands first, expect more: its stringifyBook output (.capdesk/config.yaml and any other YAML golden) changes to quoted keys and strings, so CAP-055 regenerates those goldens; any ledger or hash fixture whose canonical JSON holds a member of the set moves too; and CAP-055 routes the init entry names through the value escape (T5). Textual conflicts likely in src/cli/main.ts or commands.ts only if CAP-007 edits the renderer; CAP-007's book code calls canonicalJson and stringifyBook but should not edit them.
- The shared input-file reader ticket split from CAP-012 (BA/PM subtask gf-plan12; id not yet assigned): it adds src/core/book/input-file.ts and rows to src/core/codes.ts, test/core/codes.test.ts and the docs/commands.md Codes section. Overlap with CAP-055 is docs/commands.md (Output section here, Codes there: likely a clean merge). If its tests assert text-mode stderr for a file path holding a control character, whichever lands second updates that expectation to the value-escaped form. No other file overlaps.
- CAP-056 (Ready for Dev): both edit eslint.config.js. Flat config replaces rule options, so whichever lands second keeps both sets of entries. CAP-056's import-boundary test refuses bare util/types, so canonical.ts uses node:util/types (T3). CAP-056's noInlineConfig for src/core means no inline eslint-disable in escape.ts or canonical.ts (T3 lint hazard). Lint tests go in a new file to avoid a test/lint conflict.
- CAP-052 (Backlog): also adds coreImportsBase entries; same keep-both rule.
- CAP-012 approval part: edits src/cli/main.ts GLOBAL_OPTIONS and the flags filter; a different region from problemLine and clean(), so expect a small textual rebase at most.
- CAP-011 and CAP-017 must merge after CAP-055 (they depend on it). CAP-010 or CAP-015, if one merges first, regenerates its own golden YAML per the gf-arch18 rule; whichever lands second does it.

## Scores (complexity rubric)
- F1 files touched = 2. 15 files: 6 production or config or docs (escape.ts, canonical.ts, yaml.ts, main.ts, eslint.config.js, docs/commands.md) + 7 new test files (escape, canonical-escape, canonical-domain, yaml-escape, cli/escape, lint/node-util-ban, escape-source) + 2 edited tests (yaml.test.ts, edges.test.ts).
- F2 spec completeness = 0. Every file, change and Given/When/Then case is named; the outputs are fixed by normative ADR vectors; no Architect question is open (gf-plan11 note). The only open items are implementation choices (function names, the unbound-method form).
- F3 risk surface = 2. Tags: security (terminal-control, bidi and hidden-text injection, forged diagnostic lines, NFR-14), data writes (the canonical bytes of every hash, ledger and manifest), public interface (the --json and text output contract).
- F4 novelty = 1. Precedents: src/core/model/canonical.ts (walk and refusals), src/core/model/yaml.ts (fixed options), clean() in src/cli/main.ts (the char loop), test/core/model/canonical.test.ts (fast-check property tests), test/lint/determinism.test.ts (lintText harness). New mix: node:util/types brand checks and receiver probes; no new dependency.
- F5 test burden = 2. Cross-layer: core unit and property tests, CLI tests through run(), lint tests, source-scan guards, and edits to existing CAP-005 expectations.
- F6 blast radius = 2. A shared contract across modules: the canonical byte form behind every hash (hash.ts, ledger, manifests, --json), the only core YAML writer (every later book file), and the CLI text contract. grep on main: canonicalJson is called from src/core/model/hash.ts and src/cli/main.ts; stringifyBook from 0 production files; later tickets (CAP-007, CAP-010, CAP-011, CAP-015, CAP-017) depend on the bytes.
- Sum 9. Rules fired: mapping rule 6 (8-12 gives senior); rule 7 (F3 = 2 gives at least mid) is met.

## Split verdict
No SPLIT_REQUIRED. Size L, not XL. About 150 lines of production code across 6 files; the rest is tests built from fixed vectors. The ticket and ADR-0002 Consequences keep the JSON and YAML passes as one canonical-form change before the first real book. If the Orchestrator still wants smaller PRs, the only clean cut is the object domain (T3 + T6: hole check, brand rows, node:util ban), which changes no accepted bytes. It costs a second PR on canonical.ts. Not recommended. A text-mode-only split is worse: T5 needs T1.

## Open points for the engineer (record each outcome in the PR)
- The unbound-method lint form for the two probes (T3).
- Whether yaml 2.9.1 pre-escapes any member of the set (T4 extra case); stop and report if so.
- Whether any existing CLI test asserts a raw tab or LF inside a value on stderr (T5).
- node:util/types on Node 24.11.0: left to the ADR-0016 CI matrix.
