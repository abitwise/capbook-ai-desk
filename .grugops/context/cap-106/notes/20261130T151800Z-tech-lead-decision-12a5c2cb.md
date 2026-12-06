---
id: 20261130T151800Z-tech-lead-decision-12a5c2cb
kind: decision
by: tech-lead
at: 2026-11-30T15:18:00.948Z
verified_by: 
confidence: high
refs:
  - CAP-106
  - CAP-101
  - ADR-0002
  - NFR-01
supersedes: 
seal: sha256:ed665edaed0869dac99fc2865d7e524fd9e4eb3942a269258a5a67a731627246
---

Tech Lead plan for CAP-106 (subtask cap-106-tl, Workflow 04 step 2). Level MID, adapter `grugops-software-engineer-mid`. Sum 6 (F1 1, F2 0, F3 2, F4 0, F5 1, F6 2). Mapping rules 5 and 7 fired. Rules 1 and 2 do not: size S holds (3 files), and every selector, name and message is ratified verbatim in ADR-0002 (gf-arch68).

Sources read: AGENTS.md; the ticket; ADR-0002 lines marked (gf-arch68) via the Architect note 20261130T123241Z-architect-design-decision-552eb805 (context gf-arch68); BA/PM note 20261130T123832Z-ba-pm-decision-b4ca3c45 (context gf-plan71); owner decision 20261130T151250Z-orchestrator-decision-f620ae8d item 7; CAP-101 Tech Lead note 20261130T115351Z-tech-lead-decision-b43712f1 (the model); the Architect's scratch tools (arch68-tools: probe.mjs, scan.mjs, cand.final.config.js), re-measured, not trusted.

## Base: stacked on CAP-101 5f200fe
- Branch `grugops/ticket-to-pr-CAP-106` from `grugops/ticket-to-pr-CAP-101` head 5f200fe (Orchestrator's instruction; CAP-101 is in Ready for UAT and merges to local main first). This replaces the ticket's "branch from local main after CAP-101 merges"; the tree of every file this ticket touches is the same either way.
- Diff base for criteria 9, 10 and 11: 5f200fe. Once CAP-101 is on local main unchanged, local main is an equal base.
- If CAP-101 is amended in UAT, rebase onto the new head and re-run T1 red, T2 green and the type-aware `npx eslint src eslint.config.js` (ADR-0002 Consequences, gf-arch68).
- PR order: CAP-106 merges after CAP-101, never before.

## Measured (2026-11-30, Node v26.12.1, ESLint 10.16.0, typescript-eslint 8.74.0)
Detached worktree of 5f200fe at scratchpad/tl106 with this checkout's node_modules symlinked; every step under `timeout 300` and `--max-old-space-size=4096`; the worktree is removed; nothing was written to the repository except this note. Evidence in scratchpad/tl106-tools/: core-final-batch.test.ts (draft, Prettier-clean, never committed), red.json, green.json, all1.json, all2.json, tl106-measured.diff, cand.config.js.
- Draft test file: the 632 ticket cases with every text byte-exact from the ticket (52 refused, 27 controls), the CAP-101 harness (real config, virtual path under the repo root, `tseslint.configs.disableTypeChecked`, a no-fatal assertion first), each refused case asserting the exact list `[{ rule, message }]` with the full M-R1, M-LOC(name), M-66, M-TZ(name) or M-ND text.
- **Red, 5f200fe config, through vitest: 364 fail, 268 pass, of 632; 0 skipped, 0 todo.** C1 R1 0/105, C2 R2 plain 0/56, C3 R2 wrapped 0/21, C4 R3 names 0/154, C5 R3 new Date 0/28; C6 src/cli 52/52; C7 controls 216/216. Every one of the 364 failures is `expected [] to deeply equal [ { …(2) } ]`, i.e. 0 policy messages and no fatal message. Matches criterion 8.
- Candidate config: the Architect's cand.final.config.js, byte-identical (sha256 639f2881d117c3a3…) to what I applied; `prettier --check` clean. `git diff --numstat 5f200fe` +41 -1 in four hunks: `@@ -87,0 +88,2` (two locale names after toLocaleTimeString, no reflow because the array is already one name per line), `@@ -111,0 +114,25` (comment line plus the 18-name array as the last coreProperties entry), `@@ -184 +211` (the gf-arch66 selector; the only removed line), `@@ -187,0 +215,13` (comment line plus R1, then the new Date entry as the last coreSyntax entry). The gf-arch66 selector, both new selectors and the three new messages each `grep -F` exactly once against the ticket Scope text. Matches criterion 10.
- Draft file with the candidate: **632 of 632 pass**.
- `vitest run test/lint test/build` with the candidate plus the draft file: 3937 tests, 3930 pass, 7 fail; the 7 are exactly `core-type-wrapped-keys.test.ts` C5 `"export const s = \"i\".toLocaleUpperCase();"` at the seven core places (its src/cli case passes). After removing that one line (line 116 at 5f200fe): **3929 of 3929 pass, 0 skipped, 0 todo** (3937 - 8). No other existing test moves.
- Type-aware `npx eslint src eslint.config.js test/lint/core-final-batch.test.ts test/lint/core-type-wrapped-keys.test.ts` with the candidate at 5f200fe: exit 0. `tsc --noEmit -p tsconfig.json` with the draft file: exit 0.
- Type-aware `npx eslint src eslint.config.js` with the candidate on the src of CAP-104 cc76770 (In Security/NFR; new since the Architect's run; 35 files, 31 in src/core) and CAP-010 dddab88 (34, 30): exit 0 each. The Architect's 8333e22, 56bcada and 171d76b results stand; the blob scan below covers them.
- Blob harness (scan.mjs, re-run): all distinct `.ts/.mts/.cts` src blobs on 119 local refs, 120 blobs (97 in src/core), 5f200fe config vs candidate: 0 changed policy counts, 0 gf-arch68 or toLocale(Lower|Upper)Case reports, 0 fatal.
- In-flight branches since their merge-base with 5f200fe: none of 8333e22, 56bcada, dddab88, cc76770 touches eslint.config.js, test/lint or tsconfig.json; 171d76b (CAP-099) changes only vitest.config.ts (skip guard), and the new file uses no skip, todo or runIf. The R3 grep finds hits only in src/cli on each head; CAP-010's moving rework head 5553af3 likewise (src/cli/index.ts, src/cli/main.ts only).

## Wrapper verification (BA/PM `UNKNOWN - verify`): no change
Every one of the 52 refused texts and 27 controls was measured verbatim as the ticket writes it. No wrapper changes; no form changes. The four texts that differ from the Architect's probe wording all measured as required: R2 text 7 `export const { toLocaleLowerCase } = "İ";` (one M-LOC), R3 text 21 `... return getDay; };` (one M-TZ getDay), control 25 `export const [x] = [1 as number];` and control 27 `export const n = Math.floor(1.5);` (0 in eight places).

## Existing-assertion change: exactly the signed one
- test/lint/core-type-wrapped-keys.test.ts line 116 at 5f200fe: `'export const s = "i".toLocaleUpperCase();',` leaves `controls`; C5 drops 8 cases (7 core places and src/cli). Owner signed it by name (f620ae8d item 7).
- No further existing-test change is foreseen: the measured suite above shows none.

## Factors
- F1 = 1. Three files: eslint.config.js, one new test/lint file, one line removed from test/lint/core-type-wrapped-keys.test.ts.
- F2 = 0. Selectors, names, messages and insertion points verbatim (ADR-0002 gf-arch68); 52 + 27 texts byte-exact and measured; paths, rule ids, full messages, exact counts and the one-line existing diff named; red and green probed.
- F3 = 2. Tags: security (NFR-01 lint tripwire; closes CAP-101 QE G1, G2, G3 toTimeString part and Security/NFR R1 to R3), test integrity (one existing assertion removed, owner-signed; red-first file is the only guard of these routes; intended refusals pinned), config.
- F4 = 0. Same shape as CAP-101 (test/lint/core-type-wrapped-keys.test.ts harness; coreSyntax and coreProperties entries added the same way).
- F5 = 1. New tests in one layer (lint), table-driven, virtual paths, no fixture files.
- F6 = 2. eslint.config.js is a shared contract: `npm run lint`, every test/lint file builds `new ESLint` on the real config, and every in-flight branch merges against it; coreSyntax reaches all three src/core tiers, coreProperties all of src/core.

## Scope (every place the change reaches)
- eslint.config.js, exactly the four hunks above. Tier (a) gets R1 and new Date via `[...coreSyntax, ...processSyntax]`, tier (b) via the default `syntax = coreSyntax`, tier (c) via `modelSyntax`; coreProperties applies to all of src/core. src/cli and everything outside src/core are untouched.
- New file test/lint/core-final-batch.test.ts (the ticket's suggested name).
- test/lint/core-type-wrapped-keys.test.ts: one line removed (above).
- Callers: none in src. Unchanged: all of src, every other test, every other coreSyntax and coreProperties entry and message, processSyntax, coreGlobals, import lists, tier layout, ADRs, docs.

## Dropped options (nobody asked)
- Pinning the A1-class forms (wrapped time-zone key `d["getHours" as const]()`, reflection, aliasing, stringification, local-time parsing) or the R1 double report on `process`.
- Banning getMilliseconds, setMilliseconds, getTime, valueOf, toISOString, toJSON, toUTCString or any getUTC/setUTC method; banning the Date global; a custom rule.
- Adding the R3 names to the gf-arch66 regex (would make its locale message wrong).
- The rule 6 locales (CAP-022). Places beyond the ticket's eight. Asserting non-policy rules. A shared harness module, a second config loaded in the test, or splitting the cases over files.

## Never-cut floor
- Every case first asserts 0 fatal messages.
- Every refused case asserts the exact list of one `{ rule, message }` with the full text; for M-LOC and M-TZ the name is the one the text names.
- Intended refusals (R1 texts 12, 13; R2 text 6) stay in their tables with the same matcher and say "intended refusal" in the case name; no skip, todo or weaker matcher.
- Controls give 0 policy messages on both configs (the red run proves the old one).
- Empty src diff; the only existing-test change is the signed line; 0 skipped, 0 todo; skip-integrity `--skip-count 0`.

## Dev tasks (red first)
T1 (red, commit 1, test only). New test/lint/core-final-batch.test.ts. Harness copied from test/lint/core-type-wrapped-keys.test.ts at 5f200fe (root, `new ESLint({ cwd: root, overrideConfig: tseslint.configs.disableTypeChecked })`, `lint()` with the fatal check, `reports()` filtered to the four policy rules, `core`, `eight`). Constants MR1, MLOC(name), M66, MTZ(name), MND with the criterion texts. Texts byte-exact from the ticket (a reference draft is scratchpad/tl106-tools/core-final-batch.test.ts; copy texts from the ticket, not from memory).
- C1: Given each of the 15 R1 texts at each of the seven core places, when linted, then `reports` equals `[{ rule: "no-restricted-syntax", message: MR1 }]` (105; texts 12, 13 named "intended refusal").
- C2: Given each of the 8 R2 plain texts at each core place, then `[{ rule: "no-restricted-properties", message: MLOC(<name in text>) }]` (56; text 6 "intended refusal").
- C3: Given each of the 3 R2 wrapped texts at each core place, then `[{ rule: "no-restricted-syntax", message: M66 }]` (21).
- C4: Given each of the 22 R3 name texts at each core place, then `[{ rule: "no-restricted-properties", message: MTZ(<name in text>) }]` (154).
- C5: Given each of the 4 new Date texts at each core place, then `[{ rule: "no-restricted-syntax", message: MND }]` (28).
- C6: Given each of the 52 texts at src/cli/x.ts, then `[]` (52).
- C7: Given each of the 27 controls at each of the eight places, then `[]` (216).
- Red run: `npx vitest run test/lint/core-final-batch.test.ts` on the 5f200fe config must give 364 failed, 268 passed of 632, each failure `expected [] to deeply equal [...]`. Record the counts in the engineer note.

T2 (green, commit 2). eslint.config.js: the four hunks verbatim from the ticket Scope (two names after "toLocaleTimeString"; 18-name array with the M-TZ message and the optional comment as the last coreProperties entry; both gf-arch66 alternations gain `|toLocaleLowerCase|toLocaleUpperCase`; R1 entry with optional comment then the new Date entry after the gf-arch66 entry, last in coreSyntax). Same commit: remove line 116 `'export const s = "i".toLocaleUpperCase();',` from `controls` in test/lint/core-type-wrapped-keys.test.ts.
- Given T2, when `npx vitest run test/lint/core-final-batch.test.ts`, then 632 of 632 pass.
- Given T2, when `npx vitest run test/lint test/build`, then 3929 of 3929 pass at the 5f200fe base (0 skipped, 0 todo).
- Given `git diff 5f200fe -- eslint.config.js`, then +41 -1 (indicative) and the only removed line is the gf-arch66 selector line.
- Given `git diff 5f200fe -- test/lint/core-type-wrapped-keys.test.ts`, then exactly one removed line, nothing added.

T3 (gates). `npm run lint` (in a checkout with agent worktrees: `npx eslint . --ignore-pattern '.claude/'`), `npm run typecheck`, `npm run build`, `npm test` each exit 0; vitest 0 skipped and 0 todo; `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` exits 0; `git diff 5f200fe -- src` empty; `git diff --name-only 5f200fe` is exactly the three files. Bound probes per AGENTS.md (timeout 300, --max-old-space-size=4096).

T4 (engineer note). Red and green counts; the criterion 9 declaration (file, line 116, old text, new text = removed, why the claim holds: the text is now refused on purpose and C2 text 2 plus C6 keep both halves), citing owner sign-off f620ae8d item 7; the base 5f200fe.

## Risks
- CAP-101 amended or re-cut in UAT: rebase, re-run T1 red, T2 green, the type-aware `eslint src` on the in-flight heads. LOW.
- Base drift: stacked on 5f200fe while the ticket text says local main after CAP-101 merges; the PR must land after CAP-101, and criteria 9 to 11 use 5f200fe (or the merged main, equal for these files). LOW.
- In-flight src heads gaining a local-time Date method or a wrapped destructuring key in src/core before merge (CAP-010 rework head moving, 5553af3 now; CAP-104 cc76770): measured clean today; the type-aware `eslint src` re-run at merge catches it. LOW.
- CAP-099 merging its vitest skip guard first: no effect (no skip, todo or runIf in the new file). INFO.
- Not checked: Node 24.11.0 floor and macOS (`UNKNOWN - verify`; the CI matrix covers both; the rules read syntax only).
