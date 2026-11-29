---
id: 20261129T194912Z-tech-lead-decision-66f7ab76
kind: decision
by: tech-lead
at: 2026-11-29T19:49:12.670Z
verified_by: 
confidence: high
refs:
  - CAP-073
  - ADR-0002
supersedes: 
seal: sha256:71eaa3dd38a00da4b4dce17c2d89d138da924586c315c788abc71dbb19e456bf
---

Tech Lead plan for CAP-073 (subtask cap-073-tl, Workflow 04 step 2). Level MID, adapter `grugops-software-engineer-mid`. Sum 7 (F1 1, F2 0, F3 2, F4 1, F5 1, F6 2). Rules 5 and 7 fired. Rules 1 and 2 do not: size S holds, 3 files, the design is ratified in ADR-0002 (gf-arch40) and the code is prototyped.

Sources read: AGENTS.md; the ticket; ADR-0002 lines marked gf-arch40 (rule 1, and rule 2 bullets "Folder names are lower-case ASCII", "Data-only holds through imports", "Host globals in `src/core`: an allow-list"); `git show main:` of eslint.config.js, test/build/src-layout.test.ts, test/build/src-layout-qe.test.ts, test/lint/core-globals.test.ts, package.json and vitest.config.ts; the CAP-063 notes (Orchestrator 3ea5fcfa, Tech Lead 7db84827 and 68bc923b); the CAP-074 plan note 90247024. Context cap-073 was empty before this note.

## What was measured (local main 46df4f9, 2026-11-29, nothing written to the repository)
All runs used `git archive` copies in a session scratchpad, with the repository's node_modules (ESLint 10, typescript-eslint 8, Node v26). The candidate change below was added to each copy.
- The re-check the ticket asks for: both declared cases still exist on 46df4f9, with the same names and specifiers. "accepts relative paths that leave src/core and come back" (line 270) imports `../../core/model/y.js`, `../../cli/../core/y.js` and `..` from `src/core/model/x.ts`. "accepts the named subpaths, bare and relative specifiers" (line 338) imports `../../core/model/y.js`, `../../cli/../core/y.js` and `../../../src/core/y.js` from `src/core/model/x.ts`. Against the candidate checker, exactly these 2 tests fail, with exactly the criterion 6 lines: (`../../cli/../core/y.js`, `..`) and (`../../cli/../core/y.js`, `../../../src/core/y.js`). The other 209 tests in test/build/ pass unedited, src-layout-qe.test.ts included.
- After the planned change (the importing file becomes `src/core/positions/x.ts`), all of test/build passes. A scratch suite of criteria 1 to 5 passed: 6 + 4 + 9 + 14 + 1 cases. Against the unchanged checker, all 6 criterion 1 cases and all 9 criterion 3 cases are red. Criteria 2, 4 and 5 are green before and after, as the ticket says.
- Lint with the candidate eslint.config.js: type-aware `eslint src/core` gives 0 messages on main 46df4f9, CAP-010 dddab88, CAP-008 f849c64 and CAP-075 0da8e12. All 17 test/lint files pass unedited on main. A probe file in src/core/book gave `no-undef` for console, setTimeout, structuredClone, URL and `NodeJS`. It gave `no-restricted-globals` with the gf-arch40 tag for URL, and nothing for `Buffer.from` or `TextEncoder`. That proves the block takes effect.
- Sweep of every local branch (97), lint-test harness (`disableTypeChecked` with `lintText`): the 62 distinct `src/core` blobs give 0 `no-undef` and 0 gf-arch40 reports. A `git grep` over the 97 branches for 40 other host names (console, timers, structuredClone, URL, File, Event, Blob, AbortSignal, NodeJS, BufferEncoding, the streams and others) finds no code line in `src/core`.
- Candidate checker on the trees of CAP-010, CAP-008 and CAP-075: the real-run case passes, as does src-layout-qe, and so do their test/lint suites under the candidate config.

## Host globals src/core uses (the allow-list watch)
- main 46df4f9: Buffer (book/config.ts, input-file.ts, read.ts, writer.ts), TextDecoder (book/approval.ts, config.ts, versions.ts, positions/csv.ts), TextEncoder (book/init.ts, positions/store.ts, positions/version.ts), process (book/lock.ts:92 `process.kill`; tier (a), so allowed).
- CAP-010 dddab88: the same four. Adds TextEncoder in policy/commands.ts:186 and policy/schema.ts:357. New folders `src/core/policy` and `src/core/instruments` are lower-case and tier (a).
- CAP-008 f849c64 (in development): the same four. It adds Buffer and TextDecoder in book/chain.ts, git.ts, read.ts and scan.ts. `Buffer` is also used as a type there (`bytes: Buffer`, `raw?: Buffer`). The `globals` entry declares it for type references too: measured, 0 reports.
- CAP-075 0da8e12: model/yaml.ts only, no host global. Model imports stay `./canonical.js`, `./codes.js`, `./escape.js`, `./order.js`, `node:crypto` and `node:util/types`.
- CAP-074 (no branch yet): its plan (note 90247024 T3) adds `bytes.length > VERSION_FILE_MAX_BYTES` in positions/store.ts and a code in codes.ts. No host global and no relative import, so nothing is refused.
- **Refused: none.** No global, import or folder on any of these heads, or on any of the 97 local branches, is refused by the three rules.

## Scope (every place the change reaches)
- `eslint.config.js`: three `coreGlobals` entries, plus one config object for tier (a). `dataOnlyGlobals` re-lists `coreGlobals`, so tiers (b) and (c) inherit the entries.
- `test/build/src-layout.test.ts`: the checker (`checkSrc`, plus new constants and a helper inside the slice src-layout-qe.test.ts extracts), the two declared case edits, and the new checker cases.
- `test/lint/core-host-globals.test.ts` (new): the 33 lint cases.
- Callers: `checkSrc` is file-local. src-layout-qe.test.ts extracts and evaluates the text from `const coreBuiltins` up to the first `return failures;\n}`, with only `ts` and `path` in scope. eslint.config.js is read by `npm run lint` and by every test/lint file.
- Unchanged: every file under `src/`, `dataOnlyTier`, the tier globs, the tier `node:` lists, every deny list, ADRs and docs.

## Dropped options (nobody asked)
- A separate test/build file for the checker cases. They go next to the CAP-063 cases. No in-flight branch edits that file, so rebases stay cheap.
- Contract-module spellings other than `codes.js` and `result.js` (`../codes`, `../codes.ts`, `../codes.mjs`). They are refused, which fails closed (the ticket leaves it to the Tech Lead).
- A self-import of a contract module: refused ("the other contract module" is read literally).
- A `Buffer.allocUnsafe` ban, JS-escape refusal, the phantom specifier fix and a case-insensitive tier match (out of scope).
- Keeping tier (b) coverage for the bare `zod/v4` specifiers in the declared case by splitting it. The case is renamed in place, as criterion 6 says. QE may add a tier (b) bare-specifier control.

## Never-cut floor
- Both rules fail closed: an unrecognised target or folder segment is refused.
- One failure line per file (layout) and one per specifier (import-boundary). The gf-arch30 character rule stays the first branch.
- The `process` ban in tiers (b) and (c) stays.
- No file under `src/` changes.
- Existing tests are unedited except the two declared cases.

## Dev tasks (red first)
T1 (red: checker cases). In `test/build/src-layout.test.ts`, append two describe blocks after the CAP-063 QE gap 1 block. Use the existing `checkSrc`, `reading` and `none` helpers, `toEqual([...])` for exactly one line and `toEqual([])` for none.
- "folder names are lower-case ASCII (CAP-073, ADR-0002 rule 2 gf-arch40)": criteria 1 and 2.
  - Given each of `src/core/Model/x.ts`, `src/core/MODEL/x.ts`, `src/core/mоdel/x.ts` (written as the escape, so the source stays ASCII), `src/core/model/Sub/x.ts`, `src/core/model/x y/a.ts` and `src/cli/Sub/x.ts`, holding `export {};`, when checked, then `[\`${file}: layout rule\`]`.
  - Given `src/Core/x.ts`, then exactly `["src/Core/x.ts: layout rule"]`.
  - Given `src/core/model/x.TS`, then exactly `["src/core/model/x.TS: file-type rule"]`.
  - Given `src/core/model/a-b_c.1/x.ts` and `src/cli/sub/x.ts`, then `[]`.
- "data-only holds through imports (CAP-073, gf-arch40)": criteria 3, 4 and 5. Use `it.each` of [file, specifier] with the text `import a from "<specifier>";`.
  - Criterion 3: 9 cases, each `[\`${file}: import-boundary rule: ${specifier}\`]`.
  - Criterion 4: the 14 listed cases, each `[]`.
  - Criterion 5: `import a from "../book/y.js?x";` in `src/core/model/x.ts` gives exactly `["src/core/model/x.ts: import-boundary rule: ../book/y.js?x"]`.
- Run `npx vitest run test/build/src-layout.test.ts`. The 6 criterion 1 cases and the 9 criterion 3 cases must fail; criteria 2, 4 and 5 pass. Record the red count in the dev note.

T2 (green: checker). In the same file, inside the extracted slice: after `const dataOnlyTier` and before `function moduleSpecifiers`, using no import other than `ts` and `path`:
```ts
// gf-arch40 (CAP-063 QE gap 3): a data-only file imports only data-only files and the
// ADR-0007 contract modules; a contract module imports only the other one.
const contractFiles = ["src/core/codes.ts", "src/core/result.ts"];
const contractTargets = ["src/core/codes.js", "src/core/result.js"];
function relativeOk(file: string, target: string): boolean {
  if (dataOnlyTier.test(file)) {
    return dataOnlyTier.test(target) || contractTargets.includes(target);
  }
  const own = contractFiles.indexOf(file);
  if (own !== -1) return target === contractTargets[1 - own];
  return /^src\/core(?:\/|$)/.test(target);
}
```
- In `checkSrc`, the layout condition becomes `file.split("/").slice(0, -1).some((s) => !/^[a-z0-9._-]+$/.test(s)) || (<the existing three-part condition>)`, with one comment tag gf-arch40, gap 2.
- In the `ok` expression, the relative branch calls `relativeOk(file, path.normalize(path.join(path.dirname(file), fileName)))`.
- The `node:` branch picks `dataOnlyBuiltins` when `dataOnlyTier.test(file) || contractFiles.includes(file)`.
- Update the header comment at lines 22 to 24 in one line.
- The prototype of exactly this passed T1, all of test/build, and the real run on main, CAP-010, CAP-008 and CAP-075.

T3 (declared planned changes, criterion 6). First run the two unchanged cases against T2 and record the two failure lines of each, which are the red proof. Then change only the importing file:
- line 276: `checkSrc(["src/core/model/x.ts"], ...)` becomes `checkSrc(["src/core/positions/x.ts"], ...)`;
- line 354: `checkSrc(["src/core/model/x.ts", "src/core/book/x.ts"], read)` becomes `checkSrc(["src/core/positions/x.ts", "src/core/book/x.ts"], read)`.
- Every specifier string and both test names stay. Add one comment line per case: "CAP-073 criterion 6 (gf-arch40): the importer is tier (a), so the path shape is still tested."
- Then, given both cases, when run, then each gives `[]` (measured).

T4 (red: lint cases). New `test/lint/core-host-globals.test.ts`, copying the core-globals.test.ts harness: `new ESLint({ cwd: root, overrideConfig: tseslint.configs.disableTypeChecked })`, `lintText` with a virtual `filePath`, and no fatal messages. Tiers: `src/core/book/x.ts`, `src/core/context/x.mts`, `src/core/model/x.ts`; CLI `src/cli/x.ts`.
- Criterion 7 (16 cases): given each of `new File([], "x").lastModified;`, `new Event("x").timeStamp;`, `URL.createObjectURL(new Blob(["a"]));` and `new URL("https://example.invalid");` in each tier, when linted, then at least one `no-restricted-globals` message names `'File'`, `'Event'` or `'URL'` and holds `ADR-0002 rule 1, gf-arch40`. Assert presence, not an exact count, because `no-undef` fires too. Given the same 4 texts in src/cli, then no `no-restricted-globals` and no `no-undef` message.
- Criterion 8 (12 cases): given each of `structuredClone({});`, `setTimeout(() => {}, 0);` and `console.log("x");` in each tier, then a `no-undef` message. In src/cli, then none.
- Criterion 9 (5 cases):
  - Given `export const a = new TextEncoder().encode("a");`, `export const b = new TextDecoder().decode(new Uint8Array());` and `export const c = Buffer.from("a");` in `src/core/book/x.ts`, then no `no-undef` and no `no-restricted-globals` message.
  - Given `const File = 1; export const f = File;` in `src/core/model/x.ts`, then neither.
  - Given `export const p = process.pid;` in `src/core/model/x.ts`, then a `no-restricted-globals` message on `'process'`, the existing gf-arch14 ban.
- Run it: criteria 7 and 8 must fail on the unchanged config. Criterion 9 passes before and after.

T5 (green: lint). In `eslint.config.js`:
- At the end of `coreGlobals`, add `...["File", "Event", "URL"].map((name) => ({ name, message: "<reason>; banned in src/core (ADR-0002 rule 1, gf-arch40)." }))`. Each message must hold the exact tag `ADR-0002 rule 1, gf-arch40`. For example: File and Event read the clock, URL.createObjectURL makes a random value.
- Directly after the tier (a) `tier({...})` call, add one object with the same `files: ["src/core/**/*.{ts,mts,cts}"]`, `languageOptions: { globals: coreHostGlobals }` and `rules: { "no-undef": "error" }`. Define `const coreHostGlobals = { Buffer: "readonly", TextEncoder: "readonly", TextDecoder: "readonly", process: "readonly" };` next to `coreGlobals`, with a comment: host globals are refused unless listed, a new name needs an ADR-0002 amendment line (gf-arch40), and the process ban in tiers (b) and (c) stays (gf-arch14).
- Do not change `tier()`, the tier globs or any deny list.
- Measured: 0 messages on `src/core` at main and on the three branch heads, and the 17 existing test/lint files pass unedited.

T6 (gate, from the repository root on the ticket branch):
1. `npm ci`
2. `npm run lint`, and `npx prettier --check eslint.config.js test/build/src-layout.test.ts test/lint/core-host-globals.test.ts`
3. `npm run typecheck`
4. `npm test` (the 80% coverage threshold; the real-run case "passes on the tracked files of this repository" reports 0 failures)
5. `npm run build`
6. `node scripts/check-licences.mjs`
7. `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>`. Any exit other than 0 is a human-only stop under test_integrity: block.
8. `git diff --stat $(git merge-base main HEAD)..HEAD -- src` is empty. `git diff --stat $(git merge-base main HEAD)..HEAD -- test/lint test/build` lists only src-layout.test.ts and the new lint file.
9. Re-run step 8 and steps 2 to 4 after any rebase onto a newer main.

## Given/When/Then per criterion
1. Given the 6 folder cases, when checked, then each gives exactly one layout line (T1, red then green via T2).
2. Given `src/Core/x.ts`, `x.TS`, `a-b_c.1` and `src/cli/sub`, when checked, then 1 layout line, the file-type line only, 0 and 0 (T1; green before and after).
3. Given the 9 refused imports, when checked, then each gives exactly one import-boundary line (T1 red, T2 green; the `node:fs` case in codes.ts is the contract-module `node:` list).
4. Given the 14 listed accepted imports, when checked, then each gives `[]` (T1; green before and after). The ticket's text says "15 cases", but its list holds 14: model 5, model/sub 3, artifacts 1, result 1, codes 2, book 2. Assert the 14 listed. This is a count slip for BA/PM, not a missing case. Do not invent a 15th.
5. Given `../book/y.js?x` from model, when checked, then exactly one line (T1; green before and after, pinning no second line).
6. Given the two declared cases unchanged, when run against T2, then each fails with its two lines. When the importer is `src/core/positions/x.ts`, then each gives `[]`, and every specifier string stays (T3).
7. Given the File, Event and URL texts in each tier, when linted, then `no-restricted-globals` with the gf-arch40 tag. In src/cli, nothing (T4 red, T5 green).
8. Given structuredClone, setTimeout and console in each tier, when linted, then `no-undef`. In src/cli, nothing (T4 red, T5 green).
9. Given TextEncoder, TextDecoder and Buffer.from in book, a local `File` in model, and `process.pid` in model, when linted, then nothing, nothing, and the existing process ban (T4).
10. Given the clean branch, when the T6 gate runs, then every step exits 0, existing tests pass unedited except criterion 6, and the src diff is empty (T6).

## Factor scores
- F1 files touched = 1. 3 files: eslint.config.js, test/build/src-layout.test.ts, test/lint/core-host-globals.test.ts (new). No fixture and no other config.
- F2 spec completeness = 0. Exact code, positions, files and all 67 cases are named: 34 checker, 33 lint, plus the 2 declared edits. Each was prototyped against main 46df4f9.
- F3 risk surface = 2. Tags:
  - security: the NFR-01 and NFR-08 tripwires. It closes accepted gap 2 (LOW), gap 3 (INFO) and S1 (LOW).
  - test integrity: a checker edit, and two declared edits of existing cases under test_integrity: block.
  - config: eslint.config.js.
- F4 novelty = 1. Precedents: the CAP-063 `coreGlobals` entries and the tier-aware `ok` expression, the core-globals.test.ts harness, and the `**/*.js` block's `languageOptions.globals`. New mix: the first `no-undef` re-enable for TypeScript files, and the first file-aware relative branch.
- F5 test burden = 1. New tests in one layer: vitest checker and lint cases on in-memory virtual sources, with no fixtures.
- F6 blast radius = 2. eslint.config.js is the shared lint contract for every src/core tier, and the checker binds every src/core file on every branch. Today that is 26 files on main and 62 distinct blobs across 97 branches. Same reasoning as CAP-063 (note 7db84827).
- Sum 7. Rule 5 gives mid, and rule 7 agrees. Not senior: no open design, everything is prototyped. Same score as CAP-063, which had the same shape.

## Merge order
CAP-075, then CAP-074, then CAP-010, then CAP-008, then **CAP-073 last**.
- The first four keep the order of the CAP-074 plan (note 90247024). CAP-073 goes after all of them because CAP-075, CAP-010 and CAP-008 add `src/core` code, and CAP-074's plan does too. Landing last means CAP-073's own real runs judge the final combined main: criterion 10's lint, plus the checker's "passes on the tracked files" case.
- Measured: none of the three branch heads, and nothing in CAP-074's plan, is refused. An earlier merge would also be safe today. But CAP-008 is still in development, so last is the order that cannot surprise. It costs nothing, given P2 and an EPIC-001 deadline.
- No textual conflict: none of the four touches eslint.config.js, test/build/ or test/lint/.
- If CAP-073 must land before CAP-008 (for example, a P1 raise for gap 3), the watch item applies. CAP-008's merge gate then runs the new rules: `npm run lint`, plus the real-run case. A refusal shows as a red gate, never as a silent pass.

## Owner veto point (before merge, not before start)
The host-global allow-list, which is T5's `no-undef` and `globals` object, is an owner veto point (Orchestrator note 40bc71db).
- If the owner vetoes it, drop the T5 object, criterion 8, and the `no-undef` assertions in criteria 7 and 9.
- Keep the three named bans: their criterion 7 `no-restricted-globals` assertions do not depend on the block.
- The Orchestrator must have the owner's answer before the merge. Development and review can go ahead.
- Build the allow-list as its own commit (T4 and T5 lint cases, then config), so a veto is a clean revert.

## Security/NFR review list (required before UAT)
1. Folder rule: `^[a-z0-9._-]+$` on every folder segment of every tracked `src/` path. It refuses case variants, non-ASCII lookalikes (Cyrillic о) and spaces. It gives one layout line ("or" join), and file names are untouched.
2. Gap 3, both directions: for each data-only file, a relative target is data-only or `codes.js`/`result.js` after `path.normalize`. Leave-and-return paths (`../model/../book/y.js`) and `..` (the directory `src/core`) are refused.
3. Contract modules: a relative import may target only the other contract module, and `node:` is limited to `node:crypto` and `node:util/types`. Rate the fail-closed choices: other spellings and self-import are refused.
4. The gf-arch30 character branch is still first. Criterion 5 gives one line.
5. The slice src-layout-qe.test.ts extracts still holds every checker symbol: the QE file passes unedited.
6. S1: `File`, `Event` and the whole `URL` are banned in all three tiers with the rule 1 tag, and src/cli is not affected.
7. Allow-list: `no-undef` is on only for `src/core/**/*.{ts,mts,cts}`, and the globals are exactly the four, `readonly`. The `process` ban stays in tiers (b) and (c). Type refs (`NodeJS.*`, `BufferEncoding`) are refused. State the accepted residual (new ECMAScript built-ins).
8. `Buffer.allocUnsafe` rating (Orchestrator 40bc71db). Uses on main: book/config.ts:171, input-file.ts:95, read.ts:195. CAP-008 adds read.ts:271. The result does not change this ticket's criteria.
9. The `src` diff is empty, and existing tests are unedited except the two declared cases (test integrity).
10. The macOS case-only rename stays `UNKNOWN - verify` (local lint only, not CI).

## Tech Lead plan
- Level **mid**, adapter `grugops-software-engineer-mid`, sum 7 (F1 1, F2 0, F3 2, F4 1, F5 1, F6 2; rules 5 and 7). Size S.
- Scope:
  - The checker in test/build/src-layout.test.ts gets the folder-segment condition ("or" with layout), `relativeOk` for data-only and contract-module files, and the contract-module `node:` list. All of it goes inside the slice src-layout-qe extracts.
  - The two declared cases change only their importer, to `src/core/positions/x.ts`.
  - eslint.config.js gets File, Event and URL in `coreGlobals` (tag `ADR-0002 rule 1, gf-arch40`), plus one tier (a) object: `no-undef` error and globals Buffer, TextEncoder, TextDecoder and process, readonly.
  - New test/lint/core-host-globals.test.ts. No `src` change.
- Red first: criteria 1 and 3 (15 checker cases), criterion 6's unchanged cases, criteria 7 and 8 (lint).
- Criterion 4 lists 14 cases, not 15: assert the list.
- Globals found: only Buffer, TextEncoder, TextDecoder and process on main, CAP-010, CAP-008 and CAP-075. CAP-074's plan adds none. Refused: none, on any of the 97 branches.
- Dropped: other contract-module spellings and self-import (refused, fails closed), a separate test/build file, the out-of-scope items.
- Floor: fail closed, one line per file or specifier, process ban kept, empty `src` diff, no other existing test edited.
- Merge: CAP-075, CAP-074, CAP-010, CAP-008, then CAP-073 last.
- Owner veto on the allow-list before merge: drop T5's object and criterion 8 if vetoed; build it as its own commit.
- Security/NFR review required before UAT (10-item list in the note).
