---
id: 20261130T084808Z-tech-lead-decision-2cacebf4
kind: decision
by: tech-lead
at: 2026-11-30T08:48:08.927Z
verified_by: 
confidence: high
refs:
  - CAP-077
  - ADR-0002
supersedes: 
seal: sha256:90fe1680f3bf4c8e14da31b90e14a4683c411d644709bda0cfede7c7f738b538
---

Tech Lead plan for CAP-077 (subtask cap-077-tl, Workflow 04 step 2). Level MID, adapter `grugops-software-engineer-mid`. Sum 6 (F1 1, F2 0, F3 2, F4 0, F5 1, F6 2). Rules 5 and 7 fired. Rules 1 and 2 do not: size S holds (3 files), and every selector is ratified verbatim in ADR-0002 (gf-arch46). No owner veto point: the ADR records the change as an Architect amendment, not an owner rule change, and the ticket names no veto point. Security/NFR review is required (ticket).

Sources read: AGENTS.md; the ticket; ADR-0002 lines marked gf-arch40 and gf-arch46; Architect note 37b95e16 (context gf-arch46); CAP-073 Security/NFR 0bf1ea80 (R1, R2, G6, G7, contract-module gap) and Tech Lead 66f7ab76; `git show main:` of eslint.config.js and test/lint/determinism-breadth.test.ts; the board.

## Re-check on merged main (fbe71ac, 2026-11-30), as the ticket's Dependencies ask
Detached worktree from fbe71ac in the session scratchpad, with this checkout's node_modules (ESLint 10, typescript-eslint 8, Node v26.12.1). A candidate eslint.config.js with all five entries was written there only. Nothing written to the repository. The worktree is removed.
- The tier (a) `tier()` call shape is as the ticket assumes: `tier({ files: ["src/core/**/*.{ts,mts,cts}"], imports: [...coreImportsBase, ...processNamedImports] })` with the default `syntax = coreSyntax`. The CAP-073 `no-undef` block with `coreHostGlobals` follows it. The tier (b) block is `src/core/{context,artifacts}/**/*.{ts,mts,cts}`.
- The criterion 7 row still holds `process.exitCode`: test/lint/determinism-breadth.test.ts line 170, `'import process from "node:process";\nexport const a = process.exitCode;'`.
- test/lint plus test/build with the candidate config: 1105 of 1106 pass; the one failure is exactly "src/core/book: allows node:process". With the planned line change, determinism-breadth passes 92 of 92. Type-aware `npx eslint .` exits 0.
- A scratch probe of every criterion 2 to 8 case (185 cases) with the texts below: on the candidate config all 185 hold. On the fbe71ac config, the 128 refusing cases (70 + 38 + 8 + 8 + 2 + 2) give no report, and the 57 not-refused and control cases hold. No case gave a fatal parse message.

## In-flight branches (type-aware `npx eslint src` with the candidate config, branch `src` swapped into the worktree)
- grugops/ticket-to-pr-CAP-075 dab5a87 (K1, In Development, merge-base fbe71ac): exit 0.
- grugops/ticket-to-pr-CAP-009 07fc6a3 (integration round, merge-base fbe71ac; it moved from 9f2b21b while measured): exit 0.
- grugops/ticket-to-pr-CAP-010 dddab88 (Blocked, merge-base a5ee32c): exit 0.
- None of the three edits eslint.config.js, test/lint or test/build since its merge-base, so there is no text conflict with this ticket. No test outside test/lint and test/build runs ESLint.
- `git grep` over all 108 local branches: no `declare` statement, no `import.meta`, no `new WeakRef` or `new FinalizationRegistry`, no `Atomics.wait*`, no `process` member other than `process.kill` in src/core, and no `process` or `node:` import in codes.ts or result.ts. CAP-094 (Ready for Dev) has no branch yet.
- **Refused: nothing. No ticket must adapt. No merge order is needed** against CAP-075, CAP-009 or CAP-010. CAP-077 can merge before or after each. The watch item stays: a branch that later adds one of the refused forms adapts at its own merge, not this ticket.

## Factors
- F1 = 1. Three files: eslint.config.js, test/lint/core-ambient-process.test.ts (new), test/lint/determinism-breadth.test.ts (one line).
- F2 = 0. Exact files, entries (selectors verbatim in ADR-0002 gf-arch46) and test texts are named below and were probed.
- F3 = 2. Tags: security (NFR-08 and NFR-01 tripwires, closes CAP-073 R1 and R2), test integrity (one declared existing-test line), config.
- F4 = 0. Same shape as existing code. eslint.config.js `modelSyntax` is a list spread into one `tier()` call, as `processSyntax` will be. The test precedent is test/lint/core-host-globals.test.ts and determinism-breadth.test.ts (`disableTypeChecked` with `lintText`).
- F5 = 1. New tests in one layer (lint), table-driven. No fixture files.
- F6 = 2. eslint.config.js is read by `npm run lint` on all of src and tools, by all 20 test/lint files and by test/build/src-layout.test.ts. Every in-flight branch merges against it.

## Scope (every place the change reaches)
- eslint.config.js:
  - `coreSyntax` gets three entries: the R1 selector `:matches(VariableDeclaration, TSDeclareFunction, ClassDeclaration, TSEnumDeclaration, TSModuleDeclaration)[declare=true]` (message contains `ADR-0002 rule 2, gf-arch46`); `NewExpression:matches([callee.name='WeakRef'], [callee.name='FinalizationRegistry'])` and `MetaProperty[meta.name='import']` (messages contain `ADR-0002 rule 1, gf-arch46`). `modelSyntax` spreads `coreSyntax`, so tier (c) inherits them.
  - `coreProperties` gets `Atomics.wait` and `Atomics.waitAsync` (message contains `ADR-0002 rule 1, gf-arch46`). `modelProperties` spreads it.
  - New `processSyntax` with the two ADR selectors verbatim (messages contain `ADR-0002 rule 2, gf-arch46`). Only the tier (a) `tier()` call takes it: `syntax: [...coreSyntax, ...processSyntax]`.
  - The tier (b) `tier()` files gain `"src/core/codes.ts"` and `"src/core/result.ts"`.
  - A short comment per entry with its tag. Keep the existing comment style.
- test/lint/core-ambient-process.test.ts (new): 185 cases.
- test/lint/determinism-breadth.test.ts line 170: `process.exitCode` becomes `process.kill`. The import line, the test names and the assertions stay.
- Callers: none in src. Unchanged: every file under src/, the `no-undef` block, `coreHostGlobals`, `coreGlobals`, `dataOnlyGlobals`, the import lists, the named `process` entries in `coreProperties`, ADRs and docs.

## Dropped options (nobody asked)
- Banning the names WeakRef, FinalizationRegistry or SharedArrayBuffer (out of scope; refuses canonical.ts).
- Closing the alias route (`const p = process`) and `Reflect.get(process, …)` (accepted risk A1).
- Removing the named `process` entries from `coreProperties` (kept for their messages).
- `/// <reference path>`, G3, `Buffer.allocUnsafe`, the M2 provider block, the duplicate gf-arch26 ADR line.
- Exact message counts per case (a form can give several reports; assert the named one).
- Splitting the new cases over several files.

## Never-cut floor
- Every new case first asserts 0 fatal messages, so a text that fails to parse cannot pass a "gives none" case.
- "Gives a report" asserts the rule id and the tag text; "gives none" asserts 0 messages with that rule id (and tag where the criterion says so).
- `processSyntax` stays out of `coreSyntax` and `modelSyntax` (no double report in tiers (b) and (c)).
- No file under src/ changes. Skip count 0. No existing test edited except the declared line.

## Dev tasks (red first)
T1 (red, commit 1, test only). New test/lint/core-ambient-process.test.ts. Harness as determinism-breadth.test.ts: `new ESLint({ cwd: root, overrideConfig: tseslint.configs.disableTypeChecked })`, `lintText(code, { filePath: \`${root}${virtualPath}\` })`, expect no fatal message, then filter by rule id and `message.includes(tag)`. Tags: `R2T = "ADR-0002 rule 2, gf-arch46"`, `R1T = "ADR-0002 rule 1, gf-arch46"`. Use `it.each`. Texts (probed; the form named in the criterion is what matters):
- Criterion 2 (14 forms x 5 paths = 70 refused with R2T; the 14 as `src/cli/x.ts` give no R2T `no-restricted-syntax`): `declare const File: unknown;`, `declare let a: number;`, `declare var b: number;`, `declare function f(): void;`, `declare class C {}`, `declare abstract class D {}`, `declare enum E { A }`, `declare const enum F { A }`, `declare module "node:http" {}`, `declare global {}\nexport {};`, `declare namespace N {}`, `export declare const g: number;`, `export declare function h(): void;`, `export declare class I {}`. Paths `src/core/book/x.ts`, `src/core/model/x.ts`, `src/core/context/x.mts`, `src/core/artifacts/x.cts`, `src/core/x.ts`.
- Criterion 3 (5, `src/core/model/x.ts`, no `no-restricted-syntax`): an overload pair plus implementation (`export function f(a: string): string;` / `export function f(a: number): number;` / `export function f(a: unknown): unknown { return a; }`), `export class C { declare x: number; }`, `export interface I { a: number; }`, `export enum E { A }`, `export const enum F { A }`.
- Criterion 4 second half (2): `export const p = process.pid;` as `src/core/model/x.ts` and `src/core/context/x.mts` gives `no-restricted-globals` mentioning `process` and no `no-restricted-syntax` containing `gf-arch46`.
- Criterion 5 (19 x 2 = 38 refused with R2T, as `src/core/book/x.ts` and `src/core/positions/x.ts`; the 19 as `src/cli/x.ts` give no R2T `no-restricted-syntax`): `export const a = process.report.getReport();`, `export const a = process.stdin;`, `export const a = process.cpuUsage();`, `export const a = process.resourceUsage();`, `process.execve("/bin/true");`, `process.loadEnvFile();`, `process.chdir("/");`, `process.exit(1);`, `export const a = process.pid;`, `process.nextTick(() => {});`, `process.exitCode = 1;`, `export const a = process?.pid;`, `export const a = process["pid"];`, `process["kill"](1, 0);`, `const k = "pid";\nexport const a = process[k];`, `const { pid } = process;\nexport const a = pid;`, `const { kill } = process;\nexport const a = kill;`, `let pid: unknown;\n({ pid } = process);\nexport const a = pid;`, `import process from "node:process";\nexport const a = process.pid;`.
- Criterion 6 (4): `process.kill(1, 0);` and `export const k = process.kill;` as `src/core/book/x.ts` and `src/core/x.ts` give no `no-restricted-syntax`, `no-restricted-globals` or `no-undef`. Note: the shared `restricted` helper filters `no-restricted-*`; this case also needs `no-undef`, so filter on the three ids.
- Criterion 8 (a) (8 refused with R1T via `no-restricted-syntax` or `no-restricted-properties`, book and model; 4 cli controls; 1 clean): `export const a = new WeakRef({});`, `export const a = new FinalizationRegistry(() => {});`, `export const a = Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);`, `export const a = Atomics.waitAsync(new Int32Array(new SharedArrayBuffer(4)), 0, 0);`. Clean: `export const a = Reflect.get(WeakRef.prototype, "deref");` in model gives none of the four rule ids.
- Criterion 8 (b) (8 refused with R1T, book and model; 4 cli controls; 1 clean): `export const a = import.meta.dirname;`, `…filename;`, `…url;`, `export const a = import.meta.resolve("x");`. Clean: `export function F(this: unknown): boolean { return new.target !== undefined; }` in model.
- Criterion 8 (c) (2 + 2 refused; 1 clean; 2 cli controls): `export const p = process.platform;` as `src/core/codes.ts` and `src/core/result.ts` gives `no-restricted-globals` on `process`; `import fs from "node:fs";\nexport const a = fs;` as each gives `no-restricted-imports`; `import { CODES } from "./codes.js";\nexport const a = CODES;` as result.ts gives no `no-restricted-imports`; both refused texts as `src/cli/x.ts` give neither rule.
- Run `npx vitest run test/lint/core-ambient-process.test.ts` on the unchanged config. Expected: 128 fail (70 + 38 + 8 + 8 + 2 + 2), 57 pass. Record the counts in the engineer note. Commit.

T2 (green, commit 2, eslint.config.js only). Add the entries in Scope. Run the new file: 185 of 185 pass. Run test/lint: exactly one failure, "src/core/book: allows node:process" in determinism-breadth.test.ts (the red proof of criterion 7). Record it. Commit.

T3 (declared planned change, commit 3). In test/lint/determinism-breadth.test.ts line 170, change only `process.exitCode` to `process.kill`. "src/core/book: allows node:process" and "src/core/artifacts: flags node:process" pass; line 169's import is byte-identical. Commit.

T4 (gate). `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `node scripts/check-licences.mjs`, `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` ("No findings"), `git diff --stat <merge-base>..HEAD -- src` empty. Then type-aware `npx eslint src` with the branch's eslint.config.js against the `src` of every branch in Ready for Dev through Ready for UAT that day (today: CAP-075, CAP-009; CAP-010 is Blocked but measured too), named with commits in the engineer note. Use a detached scratch worktree; remove it.

## Declared existing-test changes
Exactly one line: test/lint/determinism-breadth.test.ts line 170, the `node:process` row of `dataOnly`, used by "src/core/book: allows node:process" and "src/core/artifacts: flags node:process". It changes the fixture input only. No assertion and no test name changes, so there is no assertion change for the owner to sign off. It is declared in the ticket (criterion 7) and in ADR-0002 (gf-arch46).

## Merge order
No constraint against CAP-075, CAP-009 or CAP-010 (no shared file edits, nothing refused). It needs CAP-073, which is on main. CAP-020's planned decimal.ts block builds from `coreSyntax`, so it inherits the selectors whichever lands first.
