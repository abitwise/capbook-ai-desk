---
id: 20261129T173521Z-qe-e2e-observation-2fe71f8a
kind: observation
by: qe-e2e
at: 2026-11-29T17:35:21.420Z
verified_by: 
confidence: high
refs:
  - CAP-063
  - ADR-0002
supersedes: 
seal: sha256:53502dbd8bccb11833b92af0f3d04a9a2da4c895de9808272f58a5d3c2753e16
---

QE/E2E re-check for CAP-063 (subtask cap-063-qe2), 2026-11-29, Node v26.12.1, TypeScript 6.0.3, Linux. Branch grugops/ticket-to-pr-CAP-063. I reviewed fix commit 923115c (on c855cf7) and added one test-only commit, so QE head is bb0d9cc. Not pushed. Answers: my FAIL note 20261129T171722Z-qe-e2e-observation-f323385a (gap 1), Tech Lead re-plan 20261129T172438Z-tech-lead-decision-7db84827, engineer note 20261129T172727Z-software-engineer-decision-90711088, and the Orchestrator probe in 20261129T172845Z-orchestrator-observation-a584ccb0.

## Result: PASS
Gap 1 is closed end to end. The Orchestrator's escape probe is not a gap (see below). No new blocking gap.

## Gap 1, end to end (scratch `git archive 923115c`, git init, node_modules symlinked, nothing written to the repo)
Proof files, tracked in the scratch index:
- src/core/model/zzq_ns.ts: `export * as sq from "node:sqlite"` plus `export * as cli from "../../cli/zzq_target.js"`.
- zzq_with.ts: `export * as "sq" from "node:sqlite"` plus `export * as cli from "../../cli/zzq_target.js" with { type: "js" }`.
- zzq_regex.ts: `/`/` then a blank line, then `import { DatabaseSync } from "node:sqlite"` and the src/cli import.
- zzq_regex2.ts: `/"/` and `/'/` regexes, then `import * as` node:sqlite and `export * from` src/cli.
- book/zzq_esc.ts: escaped `node:fs`, `node:sqlite` and `../../cli/zzq_target.js`.

Results:
- eslint exit 0 on all of them; the checker is the only tripwire, as expected.
- tsc --noEmit exit 0, and build exit 0.
- Node loaded the built regex, regex2, ns and esc files. The src/cli value arrived, and DatabaseSync is a function. So every form is a real run-time route.
- The real-run case in test/build/src-layout.test.ts now fails with exactly 10 lines, one per specifier: node:sqlite and ../../cli/zzq_target.js for each of the five files. Only `node:fs` in book is accepted, which is correct because it is node:fs in tier (a). At c855cf7 these files passed.

## Orchestrator probe (decoded literal.text): not a gap, INFO
- The premise that preProcessFile reports the raw text is false. The scan decodes JS escapes too.
  - `import a from "node:fs"` gives scan fileName `node:fs`.
  - The existing CAP-052 B1 and criterion 8 cases already rely on this. They are written with `\\` and `\t` escapes, and the expected line holds the run-time character. See the comments "ts.preProcessFile unescapes".
- tsc emits the decoded form. The built zzq_esc.js reads `export * as f from "node:fs"; ... "node:sqlite"; ... "../../cli/zzq_target.js"`. So the decoded value is the specifier Node loads.
- Every escaped form that decodes to a refused specifier is refused, with one line. I checked:
  - `node:sqlite` in book, both as `export * as` and after a regex literal;
  - `../../cli/x.js` and `../../cli/x.js`;
  - `node:fs` in model;
  - `import(\`node:sqlite\`)`.
- What passes is only what decodes to an allowed specifier, for example `node:fs`, `node:f\x73` and a line continuation in book. That is the same answer the scan gives for a plain import, so the supplement adds no route.
- gf-arch30's "refused, never decoded" covers % and URL forms (B3, ?, #, TAB/LF/CR as run-time characters), not JS string escapes.
- Recommendation: keep `literal.text`. Raw source text (getText without the quotes) would make the tree path disagree with the scan path, and with tsc's output, for the same specifier. It would only add false refusals.
- If the Architect wants JS escapes in specifiers refused outright, that is a new rule for scan and tree alike. It would be stricter, not a hole.

## Other syntax the tree visits differently from the scan (real checkSrc, extracted as in src-layout-qe.test.ts)
- Template literals in `import()`/`require()`:
  - a no-substitution template is checked by both paths, and after a backtick regex by the tree;
  - a template with a substitution is checked by neither path, but lint refuses every dynamic import() in src/core ("No dynamic import() in src/core", gf-arch14);
  - `(require)(...)`, `module.require` and `process.getBuiltinModule` are refused by lint (no-restricted-globals, no-require-imports, no-restricted-properties), measured on a .cts file in artifacts.
- `require` shadowed by a local: refused anyway, by the scan and the tree alike. This is a false positive that fails closed, and it is old. INFO.
- `require?.("node:sqlite")`: the tree now refuses it (base: missed). Stricter, fine.
- Import attributes: an attribute value such as `with { type: "node:sqlite" }` is never read as a specifier, by either path, including after a regex.
- `declare module "node:sqlite" { ... }`: not counted, including after a regex. An import inside a declare-module body is counted by both paths (type-only, fails closed, old).
- JSDoc `import("...")`, comments, string and template contents are not counted.

## Gaps
1. LOW, pre-existing (the scan, since CAP-056), fails closed, not a security hole. When a regex literal holds a quote and a later string holds the word `import`, the scan's misalignment invents a phantom specifier. Example: `export const q = /"/; export const s = " import "; import a from "node:sqlite";` gives `; import a from ` at c855cf7 and at head. At head the real `node:sqlite` line is added too, so this is one import with two lines, one of them a phantom. If all the real imports are allowed, the phantom alone fails the file (false refusal), at base and head alike. The fix belongs to whoever decides to retire the scan: use the tree only. The Tech Lead dropped that option as not strictly additive. It is not needed for CAP-063, and I did not pin it, so a later replacement stays free.
- My earlier gaps 2 (LOW, case-sensitive tier match) and 3 (INFO, per-file tiers) are routed by the Tech Lead to follow-ups. They were not re-checked here.
- No double lines for any real form. These each give one line per occurrence: import, export *, export * as (also with `with` and with a `"ns"` name), export type * as, import =, typeof import(), import(), require(), require?.(), the side-effect import, and comments between the keyword and the literal. Two namespace exports of one specifier give two lines.

## Integrity
- `git diff --name-status c855cf7 923115c` shows `M test/build/src-layout.test.ts` only.
- `git diff -U0` shows exactly 3 hunks: @@ -36,0 +37,44, @@ -54,2 +98 and @@ -524,0 +568,87. The only removed lines are the two-line `for` header.
- test/build/src-layout-qe.test.ts, test/lint/, eslint.config.js and src/ are byte-unchanged at 923115c. My 58 QE checker cases passed unedited at 923115c, within the 2099-test run.
- My commit bb0d9cc appends one describe (16 cases) to test/build/src-layout-qe.test.ts, and nothing else changes. Mutation check: against the c855cf7 checker, 10 of the 16 fail (the escaped namespace exports, the regex/comment/`export type * as`/`require?.()` forms, and two lines for two namespace exports). The 6 accept cases pass at both commits. A raw-text supplement would also fail these pins.

## Gate
At 923115c (before my commit): npm ci ok; lint exit 0; typecheck exit 0; build exit 0; vitest --coverage 82 files, 2099 passed, 0 failed.

At bb0d9cc (final):
- npm run lint exit 0, npm run typecheck exit 0, npm run build exit 0.
- npx vitest run --coverage: 82 files, 2115 passed (2099 + 16), 0 failed, 0 skipped. No timeouts, so no single-test re-run was needed.
- Coverage: statements 97.74, branches 94, functions 100, lines 98.3.
- check-licences exit 0. skip-integrity --skip-count 0: no findings.
- The real-run case over the tracked src/core gives 0.

Node 24.11 and macOS: UNKNOWN - verify. Scratch files are in the session scratchpad with the qe63b- prefix.
