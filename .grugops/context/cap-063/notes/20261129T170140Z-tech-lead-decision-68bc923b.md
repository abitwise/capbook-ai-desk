---
id: 20261129T170140Z-tech-lead-decision-68bc923b
kind: decision
by: tech-lead
at: 2026-11-29T17:01:40.200Z
verified_by: 
confidence: high
refs:
  - CAP-063
  - ADR-0002
supersedes: 
seal: sha256:b0c209f959fc908b75aba936dbb07ac2ab1ecc548190ca733bd6c5d5bc1f24a5
---

Tech Lead plan for CAP-063 (subtask cap-063-tl). Workflow 04 step 2.

Result: dispatchable, no split. Level MID, adapter `grugops-software-engineer-mid`. Sum 7 (F1 1, F2 0, F3 2, F4 1, F5 1, F6 2). Rules fired: 5 (a sum of 4-7 gives mid) and 7 (F3 = 2 gives at least mid). Rules 1 and 2 do not fire: size S confirmed, 3 files, one PR, F2 = 0. Junior is ruled out: security and test integrity are F3 = 2 tags. 6 dev tasks (T1-T6).

Sources read: AGENTS.md; roles/tech-lead.md; checklists/complexity-rubric.md; Workflow 04 steps 2 and 13; .grugops/factory.config.json (checkpoints.test_integrity: block); memory-bank/plans/tickets/CAP-063.md; ADR-0002 rule 2 lines marked gf-arch26, gf-arch27, gf-arch30; Architect notes 20261129T101321Z-architect-design-decision-9d9cd3a8 (gf-arch26), 20261129T102319Z-architect-design-decision-b00e3826 (gf-arch27), 20261129T111643Z-architect-design-decision-47bea9b2 (gf-arch30); Security/NFR note 20261129T110902Z-security-nfr-decision-022d9228 sections 2 and 4 (context cap-052); Tech Lead precedents in contexts cap-052 and cap-056. Code read with `git show main:` only: eslint.config.js, test/build/src-layout.test.ts (the checker `checkSrc` lives in it), test/lint/core-imports-allow.test.ts (harness precedent).

## Base: local main moved past 63dfea3
- At plan time local `main` is 28face5, not 63dfea3. Integration batch 6 merged CAP-066 (f817566) and CAP-065 (28face5) on top of 63dfea3. origin/main is still afbe11c. 63dfea3 is an ancestor of 28face5.
- 63dfea3..28face5 changes, among the files this plan reads, only src/core/book/config.ts (CAP-066). Its imports stay `node:fs` and `node:path`. eslint.config.js, test/build/ and test/lint/ are byte-identical between 63dfea3 and 28face5.
- The engineer branches `grugops/ticket-to-pr-CAP-063` from the local `main` tip at start time and records that sha in the first commit body.

## Criterion 7 re-check against the merged file (main 63dfea3, same at 28face5)
- CAP-052 merged as its branch head f7fd48a (`63dfea3^2`). `git diff --quiet f7fd48a main -- test/build/src-layout.test.ts` exits 0: the merged checker test is byte-identical to the file the Architect measured at f7fd48a (gf-arch30: 114 specifier checks agree). CAP-052 did not change the file between f7fd48a and the merge. The only eslint.config.js change since f7fd48a is the `.claude/` ignore entry (CAP-059), which touches no tier.
- The planned change still holds, at a new line number. The case "accepts the named subpaths, bare and relative specifiers" opens at l.272 (the ticket's l.277 refers to 0baa688). Its `import e from "node:fs/promises";` is l.278, and the call `checkSrc(["src/core/model/x.ts"], reading(text))` is l.283.
- The unedited cases still hold. Measured (2026-11-29, Node v26.12.1, `git archive main` extracted into my scratchpad, node_modules symlinked, nothing written to the repository): with the planned checker (T3) and no other change, `npx vitest run test/build/src-layout.test.ts` gave 68 passed and 2 failed of 70. The failures were exactly the criterion 18 case (one failure line, `node:fs/promises`) and the real-run case. The real-run case failed only because the extract had no git repository. After `git init` and `git add src` in the extract, it passed: 0 failures over main's 20 src/core files. With T4 applied as well, 70 of 70 pass. That includes the CAP-056 case "accepts the allowed imports and TypeScript file types", every B1, B2 and B3 case, and the QE `node:`, `node:fs\promises` and `node:fs%2fpromises` cases in src/core/model/x.ts, each with exactly one failure line.
- Scratch probes of every criterion 4, 5, 6, 8 and 9 case (23 `it` rows covering all 33 cases, each asserting with `toEqual`) passed against the T3 checker. That includes the escaped TAB, LF and CR forms: `ts.preProcessFile` unescapes them, and the regex has no `m` flag, so `$` does not match before a trailing LF.
- Lint side, same extract, with the T1 entries added: the 15 existing test/lint files (553 tests) all pass unedited. So no existing case asserts an exact error count on a `crypto` snippet (the ticket's test-notes check). A probe of criteria 1-3 (12 core cases, 4 cli cases, 2 createHash cases) passed with the precedent harness. Type-aware `npx eslint src eslint.config.js` exited 0.

## Scores (F1-F6)
- F1 files touched = 1. 3 files: eslint.config.js, test/build/src-layout.test.ts, test/lint/core-globals.test.ts (new). No fixture and no other config.
- F2 spec completeness = 0. Exact entries, the regex, the tier test, the files and all 51 cases (33 checker, 18 lint) are named below. Each one was prototyped against main.
- F3 risk surface = 2. Tags: security (the NFR-08 and NFR-01 tripwire; this ticket carries the accepted MEDIUM risk N1 and its deadline), test integrity (a planned edit of the checker and of one existing case, under test_integrity: block), config (eslint.config.js).
- F4 novelty = 1. Precedents: the `coreGlobals` entries (`Temporal`, CAP-052), the B3 first branch of `ok` (commit 31c8bb1), and the test/lint/core-imports-allow.test.ts harness. New mix: the checker becomes tier-aware for the first time, using a path test drawn from the eslint.config.js tier globs. No new dependency.
- F5 test burden = 1. New tests in one layer (vitest: lint cases and checker cases). No fixture files; every case is an in-memory virtual source.
- F6 blast radius = 2. eslint.config.js is the shared lint contract for every src/core tier, and `coreGlobals` also feeds `dataOnlyGlobals`. The checker binds every src/core file on every branch: 20 on main, 25 on CAP-015, 21 on CAP-012.
- Sum 7. Rule 5 gives mid, and rule 7 agrees. Not senior: no open design, everything is prototyped. Same score and level as the CAP-052 re-plan (note 20261129T100347Z-tech-lead-decision-5fee972b), which had the same shape.

## Reach
- Callers: none. `checkSrc` is local to test/build/src-layout.test.ts and nothing imports eslint.config.js. Exports: none.
- Bound code: every src/core file. On main, the `node:` specifiers in src/core are node:fs, node:path and node:child_process (book), node:crypto (model/hash.ts) and node:util/types (model/canonical.ts). Every one is on its tier's list. No src/core file on main, 81fe163, ab20f31 or 68531b6 names `WebSocket`, `navigator` or a `crypto` global (`git grep -nwE` over src/core).
- Tests: test/build/src-layout.test.ts (the checker, one declared case change, appended cases). test/lint/ gains one new file. Every other test file stays byte-unchanged.
- Dropped options (nobody asked for them, or the ADR rejects them): a lint twin of gf-arch30 (a `no-restricted-imports` pattern); decoding a specifier; scoped packages or any other character; `EventSource`; a `crypto.webcrypto` property ban; any change to the lint deny lists; `node:path/posix`, `node:os`, `node:url` or bare twins on a list; parsing eslint.config.js to derive the tiers (a single-use abstraction; the T3 regex mirrors the two tier globs); exporting `checkSrc` into its own module; a separate checker test file (`checkSrc` is file-local, so a separate file would need that export); and, for T4, moving the whole criterion 18 case to src/core/book. That last option would also move the 7 other specifiers out of the model tier, and the ticket's own example moves only the one line.
- Never-cut floor:
  - every ban is added and none is relaxed;
  - the whole specifier is matched, against the allow-list, refused and never decoded;
  - each refused specifier gives exactly one failure line, in the unchanged form `<file>: import-boundary rule: <specifier>`;
  - the real run reports 0 failures;
  - no existing case changes except the T4 declared change;
  - the B1 and B3 comments stay;
  - the lint deny lists stay byte-unchanged.

## Dev tasks
Test-first per behavior (quality.tdd encouraged): write each group of cases red, then make the change.

T1. eslint.config.js: three `coreGlobals` entries.
- Change: append three objects to the `coreGlobals` array (l.13-35 on main), after the `Temporal` entry:
  - `{ name: "WebSocket", message: "No network in src/core (ADR-0002 rule 2, gf-arch26, NFR-08)." }`
  - `{ name: "navigator", message: "Reads the locale and the host; pass values in (ADR-0002 rule 2, gf-arch26, NFR-01)." }`
  - `{ name: "crypto", message: "Web Crypto global; hash with createHash from node:crypto (ADR-0002 rule 2, gf-arch26)." }`
- The wording is the engineer's. Each message must hold `ADR-0002 rule 2, gf-arch26`.
- Change nothing else in the file. `dataOnlyGlobals` already spreads `coreGlobals`, so tiers (b) and (c) inherit the entries. The `crypto.*` property bans stay.
- Tests: T2.

T2. test/lint/core-globals.test.ts (new). Criteria 1-3.
- Harness: copy the test/lint/core-imports-allow.test.ts harness. That is `new ESLint({ cwd: root, overrideConfig: tseslint.configs.disableTypeChecked })` and `lintText(\`${code}\nexport {};\n\`, { filePath: \`${root}${virtualPath}\` })`, with no fatal message. The plain `new ESLint({ cwd: root })` in the ticket's criteria text fails with a project-service parsing error on virtual paths (measured), so the precedent harness is the one "the existing lint tests" use.
- Each positive case asserts that some message has `ruleId === "no-restricted-globals"`, contains `'<name>'`, and contains `ADR-0002 rule 2, gf-arch26`. Each cli case asserts that no `no-restricted-globals` message names `'<name>'`.
- G/W/T:
  - T2.1 (crit 1). Given `new WebSocket("ws://example.invalid");` as BOOK, CONTEXT and MODEL, when linted, then each gives a tagged `no-restricted-globals` error on `WebSocket`. Given the same text as CLI, then there is none. (3 + 1 cases)
  - T2.2 (crit 2). Given `navigator.language;` and `navigator.hardwareConcurrency;`, each as BOOK, CONTEXT and MODEL, when linted, then each gives a tagged error on `navigator`. Given both as CLI, then there is none. (6 + 2 cases)
  - T2.3 (crit 3). Given `crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, true, ["sign"]);` as BOOK, CONTEXT and MODEL, when linted, then each gives a tagged error on `crypto`. Given the same text as CLI, then there is none. (3 + 1 cases)
  - T2.4 (crit 3). Given `import { createHash } from "node:crypto"; export const h = createHash("sha256");` as BOOK and as MODEL, when linted, then neither gives a `no-restricted-globals` or a `no-restricted-imports` message. (2 cases)

T3. test/build/src-layout.test.ts: the checker (`checkSrc`, l.22-58 on main). Declared planned edit of the checker, as CAP-052 did.
- Above `function checkSrc`, add the tier lists with a comment citing ADR-0002 rule 2, gf-arch26 (and gf-arch27 for node:fs/promises):
  - `const coreBuiltins = ["node:fs", "node:fs/promises", "node:path", "node:child_process", "node:crypto", "node:process", "node:util/types"];`
  - `const dataOnlyBuiltins = ["node:crypto", "node:util/types"];`
  - `const dataOnlyTier = /^src\/core\/(?:model|context|artifacts)\//;` This mirrors the eslint.config.js globs `src/core/{context,artifacts}/**` and `src/core/model/**`, and it is case-sensitive like them.
- Replace the `ok` expression (l.45-53) with one expression. Its first branch is the gf-arch30 condition. A later branch holds the tier list. `node:.+` leaves the bare regex.
  ```ts
  const ok = !/^(?:node:)?[A-Za-z0-9._/-]+$/.test(fileName)
    ? false
    : fileName.startsWith(".")
      ? /^src\/core(?:\/|$)/.test(path.normalize(path.join(path.dirname(file), fileName)))
      : fileName.startsWith("node:")
        ? (dataOnlyTier.test(file) ? dataOnlyBuiltins : coreBuiltins).includes(fileName)
        : /^(?:yaml|zod)(?:\/(?!\.\.?(?:\/|$))[^/]+)*$/.test(fileName);
  ```
- Prettier sets the line breaks. Add no `m` or `u` flag.
- Keep the B1, B2 and B3 comment lines (l.41-44). Add a gf-arch30 comment: the whole specifier is ASCII letters, digits, `.`, `_`, `-` and `/`, plus one leading `node:`; it is refused, never decoded; backslash (B1) and `%` (B3) are named cases of it. Add a gf-arch26 comment by the tier branch.
- The failure push (l.54) stays byte-unchanged. So does everything else in the function.
- Tests: T5. All existing cases must pass (T6).

T4. test/build/src-layout.test.ts: the one declared change to an existing case (criterion 7; ADR-0002 rule 2, gf-arch27).
- File and lines: the case "accepts the named subpaths, bare and relative specifiers", l.272-284 on main.
- Change:
  - remove l.278 `'import e from "node:fs/promises";',` from `text`;
  - replace l.283 with a read that gives `src/core/book/x.ts` the text `'import e from "node:fs/promises";'` and gives every other file `text`;
  - assert `expect(checkSrc(["src/core/model/x.ts", "src/core/book/x.ts"], read)).toEqual([]);`.
- The other 7 specifiers stay in src/core/model/x.ts. The title and the 8 specifiers stay the same. Prototyped: it passes.
- One added comment line may cite CAP-063 and gf-arch27. Change nothing else in the case.
- Commit T4 alone, with the declared-change message below.

T5. test/build/src-layout.test.ts: new checker cases, appended at the end of the file after the B3 describe. This adds lines and edits none. Each refusal asserts `toEqual([\`<file>: import-boundary rule: <specifier>\`])`.
- New describe "import boundary: node: built-ins per tier (CAP-063, gf-arch26)":
  - T5.1 (crit 4). Given src/core/book/x.ts importing `node:sqlite`, `node:repl`, `node:cluster`, `node:wasi`, `node:diagnostics_channel` or `node:trace_events`, one per case, when checked, then each gives exactly one line. (6)
  - T5.2 (crit 5). Given `node:sqlite` in src/core/model/x.ts, src/core/context/x.ts and src/core/artifacts/x.ts, and `node:fs`, `node:fs/promises`, `node:path`, `node:child_process` or `node:process` in src/core/model/x.ts, one per case, when checked, then each gives exactly one line `<file>: import-boundary rule: <specifier>`. (8) Given src/cli/x.ts importing `node:sqlite`, then the result is `[]`. (1)
  - T5.3 (crit 6). Given src/core/book/x.ts importing each of the 7 tier (a) entries, and src/core/model/x.ts importing `node:crypto` and `node:util/types`, when checked, then each result is `[]`. (9) The existing real-run case covers "0 failures over git ls-files src" unedited.
- New describe "import boundary: plain specifier characters (CAP-063, CAP-052 QE N1, gf-arch30)". In the virtual source, write the TAB, LF and CR forms as two-character escapes. In the expected line, use the run-time character.
  - T5.4 (crit 8). Given src/core/model/x.ts with, one per case, `export { where } from "<specifier>";` for:
    - `../../cli/zzq_target.js?/../../core/model/zzq_decoy.js`;
    - the same specifier with `#` in place of `?`;
    - `../.\t./cli/x.js`, `../.\n./cli/x.js` and `../.\r./cli/x.js`;
    - `../../../node_modules/yaml/dist/index.js?/../../../../src/core/model/y.js`.

    When checked, then each gives exactly one line, holding the specifier as the checker reads it. (6) Given `import { h } from "../model/hash.js";` in src/core/model/x.ts, then the result is `[]`. (1)
  - T5.5 (crit 9). Given `import { createHash } from "node:crypto?x";` in src/core/book/x.ts and, as a second case, in src/core/model/x.ts, when checked, then each gives exactly `[\`<file>: import-boundary rule: node:crypto?x\`]`, with no second line. (2)
- Total: 33 cases.

T6. Test integrity and the full gate. No file change; the engineer records each result in the implementation note.
- Before any edit, on the base sha: capture the total test count and N = numPendingTests + numTodoTests from `npx vitest run --reporter=json --outputFile=<file>`. Both are `UNKNOWN - verify` until measured. N is expected to be 0.
- T6.1 (file set). Given the branch, when `git diff --name-status <base>...HEAD` runs, then it prints exactly `M eslint.config.js`, `M test/build/src-layout.test.ts` and `A test/lint/core-globals.test.ts`. So every other existing test file is byte-unchanged.
- T6.2 (declared edits only). Given the branch, when `git diff -U0 <base>...HEAD -- test/build/src-layout.test.ts` runs, then every hunk falls inside one of three places: the checker and the lines just above it (base l.21-58: the T3 constants and the `ok` expression); the T4 case (base l.272-284); or a `+`-only hunk after base l.362 (the T5 append). The T4 hunk removes only base l.278 and l.283.
- T6.3 (eslint.config.js adds only). Given the branch, when `git diff -U0 <base>...HEAD -- eslint.config.js` runs, then it shows no `-` line except at most the line Prettier rewraps at the end of `coreGlobals`, and its `+` lines are the three T1 entries.
- T6.4 (counts). Given the full gate, then the total test count equals the base count plus the new cases, the skip count N equals the base N, and no existing test title is gone. Check this by comparing the base JSON and the branch JSON test names: base names minus branch names is empty.
- Full gate (AGENTS.md command slots, Workflow 05 order). Every step must exit 0:
  1. `npm ci`
  2. `npm run lint`. If it runs out of heap with agent worktrees present, use `npx eslint . --ignore-pattern '.claude/'` and record that. Also run `npx prettier --check eslint.config.js test/build/src-layout.test.ts test/lint/core-globals.test.ts`.
  3. `npm run typecheck`. In the new test file, guard `result` as the precedent does (`result?.messages ?? []`); an unguarded index fails TS18048 (measured in my probe).
  4. `npm test`, which runs vitest with coverage; the 80% threshold must hold.
  5. `npm run build`
  6. `node scripts/check-licences.mjs`
  7. `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count <N>`, with N from the branch JSON. Any exit other than 0 is a human-only stop under test_integrity: block.
  8. Workflow 05 tail: `node tools/grugops/trace-render.js .` and `node tools/grugops/state-check.js .`.
- Acceptance/BDD and E2E stay `UNKNOWN - verify` (no runner yet).

## Declared-change commit message for T4 (for the engineer)
```
test(build): declared CAP-063 change: node:fs/promises moves to a src/core/book file in the criterion 18 case

Declared change under test_integrity: block (CAP-063 criterion 7; ADR-0002
rule 2, gf-arch27; Tech Lead plan cap-063-tl). The tier (b)/(c) node: list
(gf-arch26) refuses node:fs/promises in src/core/model, where lint already
refuses it. In "accepts the named subpaths, bare and relative specifiers"
(test/build/src-layout.test.ts l.272-284 at <base>), the line
`import e from "node:fs/promises";` moves from src/core/model/x.ts to
src/core/book/x.ts. The case still checks all 8 specifiers and expects [].
The title and the other 7 specifiers are unchanged, and no other existing
case changes.
```
Commit the T3 checker edit separately. Its body names it as the planned checker edit (ADR-0002 rule 2, gf-arch26 and gf-arch30) and says it changes no existing case.

## Merge order against the branches waiting to merge into main
Checked with `git diff --name-only main..<sha>` and `main...<sha>` over eslint.config.*, test/build/src-layout.test.ts, test/build and test/lint. A scratch scan ran `ts.preProcessFile` over every src/core file of each tree and applied the T3 rules (both character and tier lists).
- CAP-066 (94422e6) and CAP-065 (bded54e): already merged into local main (batch 6: f817566, 28face5). No overlap. The scan of main gives 0 failures.
- CAP-071 (81fe163): 1 file, test/cli/contract-qe-r2.test.ts. No overlap and no src/core change. Scan: 0 failures.
- CAP-015 (ab20f31): 20 files, including src/core/book/{read,versions,writer}.ts, src/core/positions/{diff,store,version}.ts and src/core/codes.ts. It touches none of the three CAP-063 files. Its `node:` specifiers are node:fs and node:path, plus node:crypto in src/core/book/read.ts; all are on the tier (a) list. src/core/positions is tier (a). Scan of its 25 src/core files: 0 failures. It uses no banned global.
- CAP-012 (68531b6): 19 files, including src/core/book/{approval,config,ledger,writer}.ts and src/core/codes.ts. It touches none of the three files. Scan of its 21 src/core files: 0 failures. It uses no banned global.
- All 26 local branch heads: 0 failures under the T3 rules. The only `node:` specifiers seen anywhere are node:fs, node:path, node:child_process, node:crypto and node:util/types.
- Security/NFR's interim grep (note 022d9228 section 2) gives 0 hits on main, 81fe163, ab20f31 and 68531b6.
- Conclusion: no conflict in any order, neither in text nor at run time. No waiting branch imports a built-in that the new lists refuse. CAP-063 can merge before or after any of them. As P1 with the N1 deadline, it merges as soon as it is accepted. Every src/core ticket reviewed before CAP-063 merges still needs the interim grep.
- Watch item: the real-run case re-checks every src/core file at each integration gate. After CAP-063 merges, any later branch that adds a `node:` built-in off its tier's list fails that gate. Examples are node:os, node:url and node:path/posix, which test/build/src-layout.test.ts itself imports; test files are not checked. Such a branch needs an ADR-0002 amendment line first.

## Security/NFR review: required
Yes: after QE, route the ticket In Review -> In Security/NFR (Workflow 04 step 13). The reasons:
- Security/NFR rated it MEDIUM.
- It is the carrier of the accepted MEDIUM risk N1, which Security/NFR owns.
- Its merge ends Security/NFR's interim grep control.
- It changes the NFR-08/NFR-01 tripwire.

Suggested checks for Security/NFR: re-run the N1 battery from note 022d9228 section 2 against the branch's `checkSrc`. The `?`, `#`, TAB, LF and CR forms must give one line each, and VT, FF, NUL, space and U+2028 are now refused too. Confirm that the interim grep retires on merge. Confirm `navigator` and the `crypto` global as built.

## Tech Lead plan
Level: mid. Adapter: `grugops-software-engineer-mid`. Sum 7 (F1 1, F2 0, F3 2, F4 1, F5 1, F6 2). Rules 5 and 7. Plan note: this note (context cap-063, subtask cap-063-tl).
Scope: T1 eslint.config.js (3 coreGlobals entries); T2 test/lint/core-globals.test.ts (new, 18 cases); T3 checkSrc (gf-arch30 first branch, per-tier node: lists); T4 the one declared change to the criterion 18 case; T5 33 appended checker cases; T6 the test-integrity proof and the full gate.
Dropped: a lint twin, decoding, new characters, EventSource, a crypto.webcrypto property ban, deny-list edits, extra built-ins, deriving the tiers from the config, exporting checkSrc, and moving the whole criterion 18 case.
Floor: adds bans and relaxes none; whole-specifier allow-lists, refused and never decoded; one failure line per specifier; the real run gives 0; no other existing case is edited.
Ticket body section not written: the caller's brief said to edit no ticket. The Orchestrator copies this section into CAP-063.md.
