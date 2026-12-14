---
id: 20261214T224930Z-tech-lead-decision-fa2b8330
kind: decision
by: tech-lead
at: 2026-12-14T22:49:30.240Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - CAP-145
  - CAP-026
  - CAP-030
  - CAP-033
  - CAP-050
  - S24-1
  - S24-2
  - SN145-3
  - R-024-2
  - R-024-3
  - ADR-0030
  - ADR-0013
  - ADR-0023
  - ADR-0007
  - NFR-10
  - NFR-14
  - NFR-15
  - D-25-7
  - 20261214T223940Z-orchestrator-decision-ff0325e1
  - 20261214T145124Z-security-nfr-observation-df462ad2
  - 39210dba
  - memory-bank/plans/tickets/CAP-025.md
supersedes: 
seal: sha256:14f50667876701dcfc8977961956879ad620ca158bb717071d593beb1a91ece5
---

# Tech Lead: CAP-025 scored and planned. Senior, sum 9 once D-25-7 is ruled; NOT dispatchable now (F2 = 2 on D-25-7, provisional sum 11)

Task cap025-tl (routing ff0325e1). Planned at local main 36f75b94; code = 39210dba (batch 48, CAP-145 merged). Read: CAP-025 criteria 1-23, ADR-0030 decisions 4-15, ADR-0013, ADR-0023, CAP-145 plan 88201b95 and Security df462ad2 (SN145-2, SN145-3), CAP-026, CAP-030 branch 130b89cd, CAP-144, CAP-158. No test or suite was run; the E-lines below come from reading the tests at 39210dba.

## Blocking question D-25-7 (Architect; BA/PM re-cuts one clause)
ADR-0030 decision 14 condition 2 and criterion 18 say `--reason ""` gives exactly 1 `FLAG_VALUE_INVALID`, message `the reason is empty`, hint `give a reason of 1 to 4096 bytes of text, or leave out --reason`. The CLI's stage 2 already refuses an empty value of every string flag (src/cli/main.ts:299-311; docs/commands.md Usage checks step 2; ADR-0007 gf-arch10): `FLAG_VALUE_INVALID`, `--reason needs a non-empty value`, `field: reason`, no hint. `checkFlags` runs in the same stage, so the case cannot give the criterion's single error without changing the shared usage-check contract. Question: for `--reason ""` and `--reason=`, which holds?
- (A, recommended) The existing stage-2 error alone. Decision 14 drops condition 2 (the empty case is already refused, as `--approval ""` is). Criterion 18's empty clause becomes: exactly 1 `FLAG_VALUE_INVALID`, `field: reason`, `--reason needs a non-empty value`, no hint. No change to src/cli/main.ts.
- (B) A per-command exemption in stage 2 so that `run abandon`'s own check answers. This needs a new CommandSpec field and a change to src/cli/main.ts and the docs usage rules.
Either answer keeps senior, sum 9. No owner item: `run abandon` is not shipped.

## Scores (on the plan below)
- F1 2: 17 files: 4 src, docs, 3 new test files, 1 heavy test file (append only), 8 existing test or fixture files (E-1 to E-8).
- F2 2 now (D-25-7). 0 once it is ruled: every file, change and G/W/T is named below.
- F3 2: data writes (the manifest), public interface (a new command and code), concurrency (the one-open-run rule and the group 2 reads under the book lock, SN145-3), test integrity (8 E-lines). NFR-10 and NFR-14.
- F4 1: a new mix of repo patterns: `readOpenRun` and `changeRun` (CAP-145, CAP-024), the `--harness` checkFlags, run-seams.test.ts's node:fs wrapper, run-heap.test.ts's 1536 MiB child, `recordHandEdit` and `testWrite` fixtures.
- F5 2: core unit, CLI through run(), a node:fs seam file, a heavy child, and fixtures.
- F6 2: the manifest schema is a shared contract (`ArtifactEntry.hash` binds CAP-033, CAP-031 and CAP-050), `run start`'s group order, and the code registry.
- Sum 11 now, 9 after D-25-7. Rules 2 (F2 = 2, not dispatchable), 6 (8-12 senior) and 7 (F3 = 2). Level senior: grugops-software-engineer-senior. Not SPLIT_REQUIRED: M; 8 of the 17 files are a few lines each.

## Dev tasks (TDD: each new test red at the base in a throwaway `git worktree add`, never git stash)
- T1 `src/core/run/manifest.ts`, the schema and the text (decisions 10 and 11).
  - Change: artifact entry gains required `hash`, `^sha256:[0-9a-f]{64}$`, after `supersedes`. `outcome_reasons` (strict `{artifact, verdict: FAIL|null, reasons: string[]}`, default `[]`) and `reason` (string or null, default `null`) go directly after `finished_at`. Two refines: `outcome_reasons` is non-empty exactly when status is `failed`, and `reason` is not null only when `abandoned`. `manifestText` writes both keys after `finished_at` and `hash` after `supersedes`. The self-check uses the same schema object, so S24-1 gains these fields with no new code.
  - G/W/T: a CAP-024-form manifest with no new keys reads as `[]` and `null` (c22); `failed` with `[]` and `finished` with a non-empty list are schema faults (c22); an entry with no `hash`, or with uppercase hex, is a schema fault, and lowercase reads (c23).
  - E-lines here: E-3, E-6, E-7, E-8, and E-5b.
- T2 the pure latest verdict and outcome (`src/core/run/commands.ts`, replacing the path-only `verifiedArtifact`).
  - `latestVerdict(m, a)` is the last `verdicts[]` entry with `artifact === a.path`, or with an item of kind `artifact` whose id after its last `@` equals `a.hash`.
  - Heads: the last `artifacts[]` entry of each kind other than `compliance-verdict`. Under ADR-0023 rule 1 this equals following `supersedes`; that is an assumption, and no criterion tells them apart.
  - Outcome: `finished` with `[]`, else `failed` with `{artifact, verdict, reasons}` per head without a PASS, in `artifacts[]` order. `verdict` is FAIL or null; reasons are copied unchanged, and are `[]` for null.
  - `run status` adds `outcome_reasons` and `reason` to `data`. `verified_artifact` is true when any entry's latest verdict is PASS, both halves.
  - G/W/T c4, c5, c6, c14, c21, c22, plus pure unit rows: FAIL then PASS; an items-hash match; a compliance-verdict head ignored; order.
- T3 `run finish`: S24-2 and the outcome.
  - `changeRun` takes the group 2 read as a parameter (default `readManifest`, so `addToRun` is unchanged).
  - `finishRun` passes `readOpenRun(root, id, "id")`, inside the applyChanges builder under the lock (SN145-3). Its change sets the outcome, `finished_at` now and `reason: null`. Full tier, unchanged.
  - G/W/T c4, c5 (with the seam: no open except the manifest), c6, c10 (finished, failed and abandoned give 1 `RUN_NOT_OPEN`, `field: id`, `data.run`, byte-identical, no ledger entry), c13 (finish half), c22. Plus E-4b.
- T4 `run abandon`.
  - Core: `abandonRun(root, asOf, ctx, id, reason | null, opts)` through the same `changeRun`, with `readOpenRun(…, "id")` in the builder. Its change: `status: abandoned`, `finished_at` now, and `reason`. Full tier, and `RunOptions.limits` for tests. `data` is `{run, status, finished_at}`.
  - CLI: `runAbandonCommand` in src/cli/commands.ts. Option `reason`, positionals 1..1, mutates, opensBook, no `--as-of`. Registered after `runFinishCommand`. Text is `run: <id>` and `status: abandoned`, as finish prints.
  - checkFlags (decision 14), the given value only: `isWellFormed` first, then more than 4096 UTF-8 bytes. Fixed messages and the hint. The empty case waits on D-25-7.
  - G/W/T c3, c9, c11 (RUN_NOT_FOUND; 0 opens or listings from a malformed id, at the seam; invalid YAML gives FILE_MODIFIED), c12 (test limits; exit 2 through a test CommandSpec in run()'s registry, as cap145-self-check does), c13 (abandon half), c16, c17, c18 (through run(); in a non-book directory, no NOT_A_BOOK).
  - S24-1 floor case: `abandonRun` called directly with a lone-surrogate reason gives 1 `INTERNAL_ERROR`, and the book is byte-identical.
  - c19 is heavy (below). E-2.
- T5 `RUN_OPEN` (decision 12), `src/core/run/commands.ts` `startRun` and `src/core/codes.ts`.
  - Inside the builder, after the config check and before `resolveDispatch`: `listRuns` once. Its fault is the sole error.
  - Take the last of `runIds`, if any. `readManifest` on it: open gives `RUN_OPEN` (no file, line or field; `a run is already open in this book`; hint `capdesk run abandon <id>`; `data {run, started_at}`, passed to `fail` as `changeRun` passes data). `RUN_NOT_FOUND` goes on. Any other fault is the sole error.
  - Keep only `{run, started_at}` and drop the parsed manifest before group 5 (NFR-15). Group 5 numbers from the same names, so there is one listing.
  - Register `RUN_OPEN: usage`.
  - G/W/T c1, c7, c8, c15, c20 (1 manifest read of 0002, net of the scan; a damaged 0001 under a finished 0002 gives exit 0 and 0003; a damaged 0002 gives FILE_MODIFIED; an injected `0003-x` listing gives RUN_OPEN 0002).
  - E-1, E-4c, E-4d, E-5a.
- T6 `docs/commands.md`.
  - `run start`: a new step for the RUN_OPEN group 2 and the listing before dispatch. Then the manifest keys, the finish outcome and RUN_NOT_OPEN, the `run status` data keys, and a new `run abandon <id> [--reason <r>]` section.
  - Codes: a `RUN_OPEN` row (after `RUN_NOT_OPEN`). Add `run abandon` to the RUN_NOT_FOUND and VERSION_TOO_LARGE cells. The RUN_NOT_OPEN cell becomes `run finish`, `run abandon` (plus the later callers).
  - Edit cells in place; do not re-pad other rows.
- T7 regression and runs.
  - Light single-file runs under `taskset -c 0`: the new files, every E-line file, and run-faults, run-seams, run-cap, cap024-qe-reserve, write-check, cap145-*, dispatch. Then typecheck and eslint.
  - Then the lock runs below.

New test files:
- test/core/run/cap025-outcome.test.ts: pure rows, the schema rows (c22, c23 at the core), and the S24-1 abandon case.
- test/cli/cap025-run.test.ts: c1, c3, c4, c6-c14, c16-c18, c21-c23. Damaged manifests are written with `recordHandEdit` or `testWrite`, so step 2a finds nothing pending.
- test/cli/cap025-seams.test.ts: c5, c11 seam, c15, c20. It uses its own node:fs wrapper modelled on run-seams.test.ts, plus a listing-injection hook.

Heavy: test/cli/run-heap.test.ts (on HEAVY_TEST_FILES) gets one appended describe for c19, and no existing line changes.
- The c19 manifest is exactly 15728640 bytes, padded as c20 pads, within the reserve parse work and ledgered.
- `run abandon` with 4096 x U+007F runs in a 1536 MiB child, and the read-back is `run status` in a child.
- No vitest.config.ts change.

## Expected E-lines (the owner signs "CAP-025 E-1..E-8"; line numbers at 39210dba)
- E-1 test/core/codes.test.ts: `const CAP025 = ["RUN_OPEN"]` after :139; :173 title adds "and the RUN_OPEN code"; :183 80 to 81; `...CAP025,` after :201.
- E-2 test/cli/book.test.ts: `["run abandon", true, true]` after :191; `"run abandon"` after :243.
- E-3 test/fixtures/run/0001-status.manifest.yaml: after :5, `"outcome_reasons":`, `  []` and `"reason": null`.
- E-4 test/cli/run.test.ts:
  - (a) :126-133, the status `data` gains `outcome_reasons: []` and `reason: null`;
  - (b) :138-139, the text-mode `run finish` of an already finished run (R-024-2's exit 0) becomes a text-mode finish of an open run in a second book;
  - (c) a `run finish 0001-status` before the second start at :151;
  - (d) the same before :422.
- E-5 test/cli/cap024-qe.test.ts: (a) :77-79, finish each run before the next start; (b) :336-341, the artifact gains `hash`.
- E-6 test/core/run/additions.test.ts :25-30: the artifact gains `hash`.
- E-7 test/core/run/manifest.test.ts :28-49: `base` gains `outcome_reasons: []` and `reason: null` (typecheck, and the :186-192 toEqual).
- E-8 test/core/run/cap145-qe.test.ts:
  - (a) :173, the `failed` rewrite also writes one outcome entry (the decision 10 refine would otherwise make it FILE_MODIFIED);
  - (b) :253-262, both artifact entries gain a valid `hash`, so each still tests the fault it names.

Checked and unaffected:
- the `past 9999` case (cap024-qe :83): 9999-status has no manifest, so it is skipped, and the test now encodes the decision 12 residual;
- run-faults :96 and run.test :399 (they finish first);
- run-seams c16 (one listing);
- run-cap, cap024-qe-reserve, write-check and run-heap c19 and c20 (sizes are computed from manifestText);
- cap145-open-run, cap145-self-check, layout-names-qe.

Before editing, the engineer confirms each E-line red at the base candidate and declares any further one as E-9 and on.

ADR-0030 UNKNOWNs answered:
- no CAP-024 test pins an unlistable runs/ together with DISPATCH_REQUIRED (the only DISPATCH_REQUIRED pins are run-faults :132 and run.test :208, neither unlistable);
- the codes.test.ts count moves 80 to 81 (E-1).

## Lock runs (suite lock, never waited on)
- Base, 1 run: run-heap.test.ts with `-t` on the new c19 describe, to see it red.
- Candidate, 2 runs: run-heap.test.ts alone first (c19, plus c19/c20 with no regression, NFR-15), then the T1 gate.
- At most one more gate after a red run. No npm test run (CAP-149).

## S24-1 and S24-2
- S24-1: met by CAP-145 (readerAccepts first in checkedWrite, 39210dba). `run abandon` writes through changeRun and checkedWrite, so it gets the self-check with no new code. The new keys and refines live in the one schema, so the self-check covers them. One floor test proves the abandon path.
- S24-2: `finishRun`'s group 2 becomes `readOpenRun(…, "id")` inside the locked builder. c10 covers finished, failed and abandoned runs, and E-4b removes the re-finish exit 0 pin. R-024-2 retires.
- SN145-3: both closing writers call the check in their builder. RUN_OPEN is also read under the lock.

## Collisions
- CAP-030 (In Development, grugops/ticket-to-pr-CAP-030 at 130b89cd):
  - src/cli/commands.ts: render specs and `...renderCommands` before runStartCommand; abandon goes after runFinishCommand, 2 unchanged lines away.
  - test/cli/book.test.ts: its E-1 adds 7 rows after :189; E-2 adds after :191.
  - docs/commands.md: its render section is inserted just above `run start` (:337); our edits start at :344. Its WEIGHTS_UNAVAILABLE row (:454) is next to our VERSION_TOO_LARGE row (:453), which is a textual conflict for the second to merge.
  - vitest.config.ts is CAP-030's only. No semantic overlap.
- CAP-026 (In Design, no branch): codes.test.ts count (the second to merge goes 81 to 82), the book.test.ts registry, the docs codes table, src/cli/commands.ts and src/core/run/commands.ts. CAP-026's `context --run` writer can reuse the `changeRun` group-2 reader parameter with `readOpenRun(…, "run")` (SN145-3).
- CAP-144 E-4 (run.test.ts :41-81) and CAP-158 E-1 (run.test.ts :399-414), E-6 (run-faults): timeouts only, disjoint hunks.
- CAP-033, CAP-031 and CAP-050 inherit the required `hash`.

## Dropped
- `run status` text lines for the reasons (no criterion; the kit quotes `--json`). BA/PM may cut a follow-up.
- The open-run check inside `addToRun`, left to its callers.
- Reading the stored artifact files, reading every manifest for RUN_OPEN, and abandon as a no-op (all rejected in ADR-0030).
- Following `supersedes` links for heads.
- A dry run for abandon, and a `--reason` on finish.
- An NFR-15 headroom measurement (R-024-3 and SN145-2 stay carried; decision 12 needs none).
- Widening `nextNumber`, and a new heavy file.

## Floor
- NFR-10: every refusal leaves the manifest bytes, the ledger and HEAD unchanged.
- NFR-14: fixed messages; RUN_OPEN's data comes from the book.
- The id form is checked before any path.
- S24-1 and S24-2.
- The group 2 reads happen under the lock.
- `run start` lists `runs/` once, and its parsed manifest is dropped before group 5.
- A damaged latest manifest is never skipped.
- Absent keys are read as `[]` and `null`.
- The existing run-heap cases are unedited and pass.
- No skip.
