---
id: 20261129T104549Z-tech-lead-decision-30bfe2f1
kind: decision
by: tech-lead
at: 2026-11-29T10:45:49.120Z
verified_by: 
confidence: high
refs:
  - CAP-052
  - ADR-0002
supersedes: 
seal: sha256:e8cbcb8c580eca4ecedf9d0a1cc7b42083fb6a1761d76b937642a8d9770783c5
---

Tech Lead re-plan, CAP-052 (Workflow 04 step 2, after a QE fail and the confirmed Move: architect), subtask cap-052-tl4, 2026-11-29.

Result: level MID, adapter `grugops-software-engineer-mid`. Sum 7 (F1 1, F2 0, F3 2, F4 1, F5 1, F6 2). Mapping rule 5 (4-7) gives mid, and rule 7 (F3 = 2) needs at least mid. Same level as the first plan 20261128T232028Z-tech-lead-decision-615a1860, so this note carries no `Move:` line: no level raise, so no escalation. Size M stands, no SPLIT_REQUIRED (3 files this round, one PR). F2 is not 2: every shape is ruled in ADR-0002 rule 2 gf-arch26 (Architect note 20261129T101321Z-architect-design-decision-9d9cd3a8), and the ticket is re-aligned with criteria 19-22 (BA/PM 20261129T102023Z-ba-pm-decision-e0638af0, DoR PASS).
Move count after this note (unchanged): the other move is spent (architect 20261128T234840Z-tech-lead-decision-7a9a0879, confirmed 20261129T100347Z-tech-lead-decision-5fee972b); the escalation is unspent; 0 of 3 hand-offs used. If CAP-052 blocks again, only `Move: escalate` (mid to senior) remains, then the hand-off.
Base: branch `grugops/ticket-to-pr-CAP-052` at 0baa688 (75823d6, b9cd4b7, d99de58 engineer; 0baa688 QE). Keep all four commits: commit on top of 0baa688, no rebase, no amend, no squash.

Sources read: the cap-052 context (12 notes, read with note.js); the Architect note 9d9cd3a8; ADR-0002 lines marked gf-arch26 (Status paragraph, rule 2 gf-arch6 pointer, struck gf-arch23 line, the three new bullets, M2 "never lifts" item, Alternatives, Consequences, Rollback); the gf-arch27 line (node:fs/promises, CAP-063 scope only); the ticket CAP-052 (criteria 1-22, scope G1-G3 and B3, out of scope); the BA/PM note e0638af0; QE note 20261128T234455Z-qe-e2e-observation-5b7d6970; my first plan 615a1860; owner set 20261129T100223Z-orchestrator-decision-66b50c2e (part 1 is CAP-007, not this ticket). Code read with `git show` only: on 0baa688 eslint.config.js, test/build/src-layout.test.ts, test/lint/core-routes.test.ts and every file under test/lint, test/build and test/scripts; local main afbe11c and the CAP-007 head 2aa9217.

## Measured (nothing written to the repository)
Scratch copy of 0baa688 built file by file with `git show` in the session scratchpad, node_modules linked. ESLint 10.16.0, typescript-eslint 8.74.0, vitest 5.1.2, Node v26.12.1.
- Prototype of T8 (11 lines added, 4 changed in eslint.config.js; prettier-clean):
  - every criterion 19-21 case (plus the 4 scope G2 extras below, and the same cases in src/core/positions and src/core/context) gives `no-restricted-imports` with `ADR-0002 rule 2, gf-arch26` in the message;
  - every src/cli case gives none; `import process from "node:process"` in book gives none; `import { createHash } from "node:crypto"` in book, model, context and positions gives none; `import "node:crypto"` gives none (side effect, not a criterion);
  - sample messages: "'hrtime' import from 'node:process' is restricted because only 'default' is allowed. <custom message>" and "* import is invalid because only 'default' from 'node:process' is allowed. <custom message>".
- Red first at 0baa688's config: all 31 planned positive lint cases fail (named twins are not banned, or the old message lacks the gf-arch26 tag; namespace imports are already flagged by the old importNames entries but without the tag); all 21 planned negative cases pass (regression pins).
- Existing tests with the prototype: `npx vitest run test/lint test/build test/scripts`: 19 files, 447 tests, all pass unedited. `npx eslint src scripts eslint.config.js` exit 0.
- Prototype of T9 (`const ok = /[\\%]/.test(fileName)`, one changed line; prettier keeps the rest of the expression byte-equal): the 7 criterion 22 cases fail at base (each passes the old checker: the relative forms normalise inside src/core, `zod/%2e%2e/x` is one valid segment, `node:fs%2fpromises` matches `node:.+`) and pass after; the src/cli case passes before and after; src-layout.test.ts 70 tests pass.
- Merged tree (0baa688 + both prototypes + local main afbe11c's CAP-058/059 changes; `git merge-file` of eslint.config.js base 1c360d5 / branch / main: exit 0, no conflict): `npm run lint` 0, `npm run typecheck` 0, `vitest run --coverage` 1265 passed, 0 failed, 0 pending, 0 todo, `npm run build` 0, `node scripts/check-licences.mjs` ok.
- CAP-007 head 2aa9217 (its 22 src files placed under the prototype config): type-aware `npx eslint src` exit 0; checker real run 0 failures (70 tests pass). Its only node:crypto import is `createHash` (src/core/model/hash.ts); its only process use is `process.kill` in book/lock.ts (tier (a) property, not banned); no node:process import, no node:perf_hooks, no `%` in any specifier. Its src/core bare and node: specifiers: node:fs, node:path, node:child_process, node:crypto, yaml, zod.

## Scope (every place this round reaches)
- Edited: eslint.config.js (two entries replaced, one entry added); test/build/src-layout.test.ts (the first condition of the `ok` expression in `checkSrc`, one comment line, one appended describe). New: test/lint/core-imports-allow.test.ts.
- Unchanged: scripts/check-licences.mjs, test/lint/core-routes.test.ts, test/lint/core-routes-qe.test.ts, test/scripts/check-licences-version.test.ts and every other file. No src/ change, no package.json, lockfile, tsconfig, vitest config or fixture change, no dependency.
- Callers: every src/core file on every branch is linted under the new `paths` entries (12 on this branch, 18 on CAP-007); `checkSrc` is called only inside its own test file; the CAP-001 pin "src/core/book: allows node:process" and the determinism-breadth "named randomUUID" and "named env" cases keep passing (measured).

## Dev tasks
T7. test/lint/core-imports-allow.test.ts (new). Criteria 19-21. Write first; red on 0baa688.
- Harness: copy the `lint` / `expectRule` / `expectNone` helpers of test/lint/core-routes.test.ts (same `new ESLint({ cwd: root, overrideConfig: tseslint.configs.disableTypeChecked })`, `lintText(`${code}\nexport {};\n`, { filePath })`, no fatal message). Do not import from core-routes.test.ts and do not edit it. `const TAG = "ADR-0002 rule 2, gf-arch26"`. Every positive case asserts ruleId `no-restricted-imports` AND a message of that rule containing TAG; every negative case asserts no `no-restricted-imports` message.
- c19 (Given each snippet as src/core/book/x.ts, When linted, Then a no-restricted-imports error with TAG; 8 cases): `import { hrtime } from "node:process"; hrtime;` and the same for `uptime`, `getBuiltinModule`, `binding`, `dlopen`; `import * as p from "node:process"; p;`; `export { hrtime } from "node:process";`; `import { uptime } from "process"; uptime;`. Control: `import process from "node:process"; process.exitCode;` as book gives none (1). The 8 as src/cli/x.ts give none (8).
- c20 (each as src/core/book/x.ts and as src/core/model/x.ts, 10 cases): `import { getRandomValues } from "node:crypto"; getRandomValues;`; `import { webcrypto } from "node:crypto"; webcrypto.getRandomValues(new Uint8Array(4));`; `import { randomUUIDv7 } from "node:crypto"; randomUUIDv7;`; `import crypto from "node:crypto"; crypto;`; `import { getRandomValues } from "crypto"; getRandomValues;`. Scope G2 extras, same two paths (4 cases): `import * as c from "node:crypto"; c;` and `import type { Hash } from "node:crypto"; export type H = Hash;`. Control: `import { createHash } from "node:crypto"; export const h = createHash("sha256");` as book and as model gives none (2). The 5 criterion snippets and the 2 extras as src/cli/x.ts give none (7).
- c21 (each as src/core/book/x.ts, src/core/context/x.ts and src/core/model/x.ts, 9 cases): `import { performance } from "node:perf_hooks"; export const t = performance.timeOrigin;`; `import { performance as p } from "node:perf_hooks"; p.now();`; `import * as ph from "perf_hooks"; ph;`. The 3 as src/cli/x.ts give none (3).
- Totals: 31 positive (red at base), 21 negative (green at base). Use `it.each` tables like core-routes.test.ts; titles must not contain a raw `%` other than vitest's `%s`.

T8. eslint.config.js. Criteria 19-21 (G1, G2, G3).
- In `coreImportsBase`, replace the crypto entry `importNames: ["randomUUID", "randomBytes", "randomInt"]` with `allowImportNames: ["createHash"]`, keep `nodeAndBare(["crypto"])`, and give it a message holding `ADR-0002 rule 2, gf-arch26` (for example "src/core imports only createHash from node:crypto; randomness is produced in src/cli (ADR-0002 rule 2, gf-arch26)."). One comment line above: allow-list, not ban-list.
- In `coreImportsBase`, add `...banModules(["perf_hooks"], "Clock read; pass the time in (ADR-0002 rule 2, gf-arch26).")` (gives node:perf_hooks and perf_hooks). `dataOnlyImports` spreads `coreImportsBase`, so every tier gets both entries.
- Replace the body of `processNamedImports` (`importNames: ["env", "argv", "cwd"]`) with `allowImportNames: ["default"]` and a message holding `ADR-0002 rule 2, gf-arch26` (for example "src/core imports only the default export of node:process (ADR-0002 rule 2, gf-arch26)."). Keep the constant's name and its use in the tier (a) `tier()` call. Tiers (b)/(c) keep the whole-module node:process ban in `dataOnlyImports`, unchanged.
- Touch nothing else: not `tier()`, not the globals/properties/syntax arrays, not the L4 block, not the global ignores object or its two comment lines (CAP-059's hunk on main). No `crypto.webcrypto` property entry (ADR: not needed). Run `npx prettier --write eslint.config.js`.

T9. test/build/src-layout.test.ts. Criterion 22 (B3).
- In `checkSrc`, change only the first condition of the `ok` expression: `fileName.includes("\\")` becomes `/[\\%]/.test(fileName)` (a backslash or a `%` fails, for every specifier: relative, bare or node:; refused, never decoded). Add one comment line to the block above it: B3, `%` is refused, never decoded (ADR-0002 rule 2, gf-arch26). Keep the failure format `${file}: import-boundary rule: ${fileName}`. Measured: prettier leaves the rest of the expression byte-equal.
- Append, at the end of the file, `describe("import boundary: no % in a src/core specifier (CAP-052 B3, gf-arch26)", ...)`:
  - c22 (Given a synthetic tracked src/core/model/x.ts holding one line per case, When `checkSrc` runs, Then it returns exactly [`src/core/model/x.ts: import-boundary rule: ` + specifier]; 7 cases): `export * from "../%2e%2e/cli/x.js";`, `import { a } from "../%2E%2E/cli/x.js";`, `import { a } from "../.%2e/cli/x.js";`, `import { a } from "..%2f..%2fcli/x.js";`, `import { a } from "..%5c..%5ccli/x.js";`, `import { z } from "zod/%2e%2e/x";`, `import { readFile } from "node:fs%2fpromises";`. These hold no backslash character, so only B3 refuses them (the `%5c` case is the B3-only proof).
  - Given `export * from "../%2e%2e/cli/x.js";` in src/cli/x.ts, Then `checkSrc` returns [] (1 case).
  - Criterion 18's accepted case and the real run over `git ls-files src` stay as they are and must pass (0 failures).

T10. Gate and records. Criteria 10, 18, 22 and the Security/NFR review input.
- Full gate on the branch head, from the worktree root: `npm ci` (when node_modules is missing), `npm run lint` (in a checkout with agent worktrees under .claude/ and without CAP-059: `npx eslint . --ignore-pattern '.claude/'`), `npm run typecheck`, `npm test`, `npm run build`, `node scripts/check-licences.mjs`; all exit 0.
- Skip count: `npx vitest run --reporter=json --outputFile=<file>`, N = numPendingTests + numTodoTests (expect 0); `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>` exit 0.
- Diff checks: `git diff --name-status 0baa688..HEAD` lists exactly `M eslint.config.js`, `M test/build/src-layout.test.ts`, `A test/lint/core-imports-allow.test.ts`. `git diff 0baa688..HEAD -- test/ | grep -E '^-[^-]'` prints exactly one line, the old `const ok = fileName.includes("\\")` line. `git diff 1c360d5...HEAD -- package.json package-lock.json` is empty. `grep -nP '[^\x00-\x7F]'` over the three changed files prints 0 lines.
- Merge check with local main: `git merge-tree --write-tree main HEAD` exits 0 (no conflict with CAP-058/CAP-059 at afbe11c).
- Engineer note: list each gf-arch26 addition with its test names, for Security/NFR: (1) node:process tier (a) allow-list `default` (c19, including the class-wide names beyond QE's: the namespace import and `export { } from`); (2) node:crypto allow-list `createHash` (c20, including `randomUUIDv7`, the default import, the namespace and type imports); (3) node:perf_hooks / perf_hooks whole-module ban (c21); (4) B3 `%` refusal (c22). Name the red-first counts (31 lint, 7 checker).

Order: T7 red, then T8 to green; T9 test-first (7 red, then green); T10. T7/T8 and T9 are independent.

## Test-integrity rules (checkpoints.test_integrity = block)
- Every test file that exists at 0baa688 stays byte-unchanged, except test/build/src-layout.test.ts. There the planned and declared change is: the one `ok` condition line inside `checkSrc` (the checker under test lives in this file, as for B1/B2), one added comment line, and one describe appended at the end. No existing `it` / `it.each` case, row, title or assertion in it changes (the 39 CAP-056 cases, the 12 CAP-052 criterion 16-18 cases and the 11 QE cases).
- Criteria 19-21 go into a new file, not into core-routes.test.ts, so that file stays byte-unchanged.
- Allow-list versus ban-list tests: the planned list of obsolete ban-list tests is EMPTY. Measured: determinism-breadth "named randomUUID from node:crypto" (asserts the message names `randomUUID`) and "named env from node:process" (asserts `node:process`) still pass, because ESLint's allowImportNames message names the import and the module; ADR-0002 rule 2 says the gf-arch6 named-import bullets still hold as cases of the allow-lists. No test asserts the two replaced message texts ("Randomness is produced only in src/cli", "env, argv and cwd are read only in src/cli"; grep of test/ on 0baa688: 0 hits). So no existing test is deleted, edited, skipped or weakened. If the engineer finds an existing case that fails under T8 or T9, it is NOT edited: the engineer stops, reports BLOCKED with a failed-attempt note, and only a case named in a Tech Lead plan note becomes a planned change.
- Criterion 18's `import e from "node:fs/promises";` line in the src/core/model/x.ts accepted case (src-layout.test.ts at 0baa688) stays byte-unchanged here. Its change is declared in CAP-063 (ADR-0002 gf-arch27), not in CAP-052.
- No `.skip`, `.only`, `.todo` or `.fails`; skip count 0.

## Scores (complexity rubric)
- F1 files touched = 1. This round's dev plan: 3 files (eslint.config.js, test/build/src-layout.test.ts, test/lint/core-imports-allow.test.ts new). Reading considered and rejected: counting the whole branch (6 committed files plus 1 new = 7, F1 2, sum 8, senior). The rubric counts the dev plan's file list; the 4 kept commits passed review and QE on all 18 original criteria and are not reworked, and 2 of the 3 files are among them.
- F2 spec completeness = 0. Exact entries, the regex change, files and all 60 cases named; both changes prototyped and the full gate run on the merged tree.
- F3 risk surface = 2. Tags: security (NFR-01/NFR-08 lint tripwire; Security/NFR confirms the gf-arch26 additions), config (eslint.config.js), test integrity (a planned edit of the checker inside an existing test file).
- F4 novelty = 1. Precedents: the importNames entries and `banModules` in eslint.config.js, the B1 condition in `checkSrc`, the core-routes.test.ts harness. New mix: the first `allowImportNames` use in the repo. No new dependency.
- F5 test burden = 1. New tests in one layer (vitest: lint cases and checker cases). No fixture files.
- F6 blast radius = 2. eslint.config.js is the shared lint contract for every src/core tier (12 src/core files here, 18 on CAP-007); the checker binds every src/core file on every branch (CAP-007, CAP-063).
- Sum 7. Rule 5 gives mid, rule 7 agrees. Not junior (F3 = 2). Not senior: no open design, everything prototyped.

## Dropped (nobody asked)
- A `crypto.webcrypto` property ban (ADR gf-arch26: not needed); the default-import alias and side-effect imports (out of scope); `WebSocket`, `navigator`, the `crypto` global and the per-tier node: allow-list (CAP-063); QE gaps 7 and 8 (A1, Security/NFR rules); decoding `%`; node: dot segments; duplicate cases in src/core/positions; renaming `processNamedImports`; editing core-routes.test.ts or core-routes-qe.test.ts; rebasing or squashing the branch; changing criterion 18's node:fs/promises case (CAP-063); any change to the A7, L1-L4, B1 or B2 work.

## Floor (never cut)
- Every positive case asserts the rule id and the gf-arch26 tag; every core-only ban has its src/cli "no error" case.
- `import process from "node:process"` stays allowed in book (CAP-001 pin); `createHash` stays allowed in book and model (CAP-007 src/core/model/hash.ts uses it).
- B3 refuses relative, bare and node: specifiers, with exactly one failure per specifier in the B1 format; the src/cli case gives none.
- Nothing relaxed; no existing test edited beyond the declared checker line; no skip; no new dependency; no src/ production change; no raw invisible character and no typed backslash-u in any changed file.

## Merge order
- CAP-059 (local main afbe11c; it changed only the global ignores object and added test/lint/scope-claude*.test.ts). This branch is based on 1c360d5 and never touches the ignores object or its comment lines, and T8 keeps it that way. `git merge-file` of eslint.config.js (base 1c360d5, branch with T8, main) is clean, and the merged tree passes the full gate (measured above, with CAP-058's invisible-chars guard included). So CAP-052 lands second, as a plain merge into local main by the Orchestrator; no rebase, so the four kept commits keep their ids. The integration merge reruns the full gate on the merged tree; the new test file must also pass CAP-058's guard there.
- CAP-007 (head 2aa9217, QE3 PASS, in Security/NFR). No shared file (its diff from main touches src/, test/ outside test/lint and test/build, docs/commands.md and vitest.config.ts). Its 18 src/core files lint clean under the new rules and pass the B3 checker (measured above). First ready merges first; CAP-052 is never a reason to hold CAP-007. The second lander reruns the full gate on the merged tree. If a later CAP-007 round adds a refused import (a node:process named import, a node:crypto name other than createHash, node:perf_hooks, or a `%` specifier), the fix is in CAP-007's code (inject the value from src/cli), never a relaxation of a CAP-052 entry.
- CAP-063 (Backlog, depends on CAP-052). CAP-063 merges after CAP-052 and should be cut from local main after CAP-052 lands (or from this branch's head), because it edits the same `ok` expression in `checkSrc` (the per-tier node: allow-list) and the same `coreGlobals` array. CAP-063 then changes CAP-052 criterion 18's `node:fs/promises` line in the src/core/model/x.ts accepted case, as its own declared planned change under ADR-0002 gf-arch27 (for example, the line moves to a src/core/book file); CAP-052 must not pre-empt it. Hazard for CAP-063's plan: criterion 22's `node:fs%2fpromises` case expects exactly one failure, so its node: allow-list check must not add a second failure line for the same specifier, or it must declare that change.

## Not checked
- The Node 24.11.0 floor's exports (for example `randomUUIDv7`, `process.getBuiltinModule`): UNKNOWN - verify; only v26.12.1 is installed. A refusal of a name the floor lacks costs nothing, and no case depends on it.
- The real engineer code: only the prototypes were measured.

Ticket body: per my brief I did not edit memory-bank/plans/tickets/CAP-052.md. Its `## Tech Lead plan` section still names the first plan 615a1860, and this note should replace it there (level mid, adapter `grugops-software-engineer-mid`, sum 7, 4 tasks T7-T10, 3 files).
