---
id: 20261130T104055Z-tech-lead-decision-9f44fe04
kind: decision
by: tech-lead
at: 2026-11-30T10:40:55.446Z
verified_by: 
confidence: high
refs:
  - CAP-010
  - CAP-094
  - CAP-093
  - CAP-082
  - CAP-009
  - CAP-097
  - CAP-084
  - 20261129T182034Z-tech-lead-decision-f5c64622
  - 20261129T194040Z-software-engineer-decision-063a3f62
  - 20261130T083024Z-tech-lead-decision-cce71516
  - 20261130T001704Z-tech-lead-decision-d987c83c
supersedes: 
seal: sha256:ea83bf7351cfdfedd00ad4c9b368be47ea19888c1f38a1fe7ca39dc6eeed8ff8
---

Tech Lead rework plan, CAP-010 (Workflow 04 step 2 re-plan), subtask cap-010-tl3, 2026-11-30. Adds to plan 20261129T182034Z-tech-lead-decision-f5c64622 (its T1-T9, floor and dropped list stand unless changed here) and to engineer note 20261129T194040Z-software-engineer-decision-063a3f62 (head dddab88). The block was a dependency wait set by the Orchestrator, not a failed attempt, so there is no failed-attempt note, no step 15 move and no `Move:` line. Same level as before.

Result: level SENIOR, adapter `grugops-software-engineer-senior`. Sum 10. Base: stack on CAP-094's branch once CAP-094 has passed QE, by merging forward (not rebasing). Start is blocked by CAP-094 QE and by the owner's sign-off on the 4 existing-test changes listed below.

## Ground measured (git objects only, no worktree, nothing run under node)
- Branch grugops/ticket-to-pr-CAP-010 = dddab88: 4 commits on a5ee32c, 29 files. It is 151 commits behind main 3c2a883 and 153 behind CAP-093 702e4d8. The merge-base with each is a5ee32c.
- grugops/ticket-to-pr-CAP-094 is still at 702e4d8 (no CAP-094 commit yet). 702e4d8 is built on ca872fe, so it lacks CAP-095 (3c2a883). `git merge-tree --write-tree 702e4d8 3c2a883` is clean (tree 5bada35).
- `git merge-tree --write-tree --name-only dddab88 702e4d8` gives tree 86e09ca with 8 conflicted files. Against 3c2a883 the same 8 files conflict (tree 9fdc98d). Auto-merged: src/core/book/versions.ts (CAP-010's `export const HINT_MISSING` lands cleanly next to CAP-082's Unlisted) and test/cli/stderr-lines.test.ts.
- dddab88 test files contain no skip, todo, only, fails, getuid or isRoot, so CAP-095's no-skip guard has nothing to flag in them. CAP-098's engineer measured that dddab88's src lints clean under CAP-096 and CAP-098.

## Base decision
**Stack on CAP-094.** Merge CAP-094's QE-passed head into grugops/ticket-to-pr-CAP-010. Then merge local main (3c2a883 or later, for CAP-095). The trial shows that merge is clean.
- Why CAP-094 and not main:
  - CAP-093 is a hard merge prerequisite (gf-plan61), and main lacks it.
  - CAP-094's P4 counter is needed for criterion 26's re-based fixture and for the P4 policy half (CAP-094 criterion 8). CAP-010 holds that half because CAP-010 is not on main (CAP-094 Scope; ADR-0026 gf-arch50; gf-arch57 (c)).
  - On main, CAP-010 would need a second merge-forward when CAP-093 and CAP-094 land. That round would touch yaml.ts, codes, docs and criterion 26 again.
  - Stacked, CAP-010 merges after CAP-094 by construction, so "the second to merge carries the policy half" is met with no extra round.
- Why after QE: QE fixes the exported API that CAP-010 imports: `parseWork(text, budget = PARSE_WORK_MAX): number`, `PARSE_WORK_MAX`, `PARSE_WORK_REASON` (plan cce71516). Security/NFR review of CAP-094 is better but not required. If Security reworks CAP-094 afterwards, merge its new head forward. Do not rebase.
- **Fallback.** If CAP-094 stops for the Architect (for example a calibration abort on a CI leg), stack on CAP-093 702e4d8 plus main and drop T5. The CAP-010 criterion 26 rule (gf-plan61) then hands the policy half and the fixture re-base to CAP-094's later round, and criterion 26 stays as first written (the 16 MiB master).
- **Merge-forward, not rebase.** dddab88 is 4 commits and the branch is unpushed, so either is allowed.
  - A rebase would resolve the same 8 conflicts up to 4 times.
  - It would also replay 1546343's parseBookNoAliases only to delete it.
  - And it would rewrite the SHAs that note 063a3f62 cites as red-first evidence.
  - Merging forward is the house pattern (CAP-075 c345074 and 1340926, CAP-009 9f2b21b).
- Merge order: CAP-093, then CAP-094, then CAP-010. CAP-075, CAP-082 and CAP-009 are already on main.

## Expected conflicts (dddab88 against 702e4d8; resolution)
1. `src/core/model/yaml.ts`, 1 hunk. Take the base side whole. CAP-075's parseBook already refuses aliases ("YAML aliases (*name) are not allowed", with a line), so parseBookNoAliases goes. CAP-094 adds its P4 block here too. Still take the base side.
2. `src/core/codes.ts`, 1 hunk. Keep the base's CAP-008, CAP-062 and CAP-009 entries, plus CAP-010's 6 codes. **Drop CAP-010's `VERSION_TOO_LARGE`**: CAP-074 already registered it (codes.ts:77 on the base). A duplicate key would fail typecheck.
3. `src/cli/main.ts`, 3 hunks: lines 176-185, 195-206 and 458-469 of the conflicted tree.
   - Keep CAP-009's bookGate return `{errors?, warnings}` and the `diagnoses` early return.
   - Add `flags` and evaluate `const mutates = typeof spec.mutates === "function" ? spec.mutates(flags) : spec.mutates` once.
   - Use that value for both the profile check (base line 183) and the read-side scan (base line 188).
   - So `policy set --dry-run` takes the read branch: scan warnings, no PROFILE_DENIED. The apply goes to the writer's step 2a.
   - At the call site (base line 462), pass `flags`.
4. `src/cli/commands.ts`, imports plus spec blocks.
   - Keep both import sets: doctor, DIFF_COMMAND/diffPositions, adoptPaths, plus CHECK_ERRORS_MAX and the policy commands.
   - Keep both groups of specs.
   - Widen `mutates` at base line 51 to the predicate type.
   - The registry order decides the expected lists in book.test.ts.
5. `docs/commands.md`, 3 hunks.
   - The flags table: the `--approval` row names the gated commands, now `ledger adopt` and `policy set` without `--dry-run`.
   - The command sections: keep both.
   - The codes table: no second `VERSION_TOO_LARGE` row (codes.test.ts "lists no code twice"). The FILE_MODIFIED, FILE_MISSING and POLICY_HEAD_NONE command columns widen.
   - cap009-qe.test.ts:327 slices the `ledger adopt` section up to the next `### `, so place the policy section as its own `###` section.
6. `test/cli/book.test.ts`, 2 hunks. See A1 and A2 below.
7. `test/core/codes.test.ts`, 5 hunks. See A3.
8. `test/helpers/ledger-replay.ts`, 1 hunk. See A4.

Semantic breaks with no text conflict (the gate catches each one):
- src/core/policy/check.ts:11,178 and schema.ts:17,378 import parseBookNoAliases. Switch both to parseBook (typecheck error).
- src/core/policy/commands.ts:180 interpolates `nextNumber`, which now returns `string | Unlisted` (CAP-082). tsc accepts it. Lint restrict-template-expressions flags it. At runtime it would name a file `policy/[object Object]-<id16>.yaml`. See T2.
- readVersion now refuses an unlistable `policy/` with FILE_MODIFIED `file: policy` (CAP-082 readCandidates). That refusal reaches plan()'s `stored` branch before nextNumber.
- check.test.ts:190-193 (CAP-010's own test, a duplicate-key row): the reason text is unchanged under CAP-093's pass. Check its `line` value.
- The yaml-alias.test.ts rows that pin "a surrogate inside an anchored node is reported at the anchor" (deviation 1 of 063a3f62) do not hold under the base's pass order: surrogate pass, then alias pass. The base's CAP-075 tests own that order now.
- Generic registry tests pick up the policy commands with no edit, and must pass unedited:
  - out-of-band-read.test.ts:49 and 192-216: policy validate and policy show join READS; policy set does not, because a function is truthy;
  - out-of-band-write.test.ts:552-580: policy set joins "every registered writer runs step 2a". Step 2a runs before group 4 and the build, so `policy set x --approval ok` gets OWNER_EDIT, as the test expects;
  - book.test.ts:165-197 (NOT_A_BOOK and readonly loops).
  - If one fails, the fix is in src. Never edit the test without the owner.
- When CAP-094's commits exist, expect at most a docs/commands.md hunk (its "Version write cap" sentence). `UNKNOWN - verify` at T0.

## Existing-assertion changes on the base that need the owner's sign-off (by name; earlier declarations do not cover them)
Line numbers are at 702e4d8, where they match main. Re-check them at T0 on CAP-094's head.
- **A1** `test/cli/book.test.ts:153-161`, the test "registers init as mutating and not opening a book".
  - Change: the map evaluates a predicate `mutates` (`typeof s.mutates === "function" ? [s.mutates({}), s.mutates({"dry-run": true})] : s.mutates`).
  - The expected list gains `["policy validate", true, false]`, `["policy show", true, false]` and `["policy set", true, [true, false]]` at their registry positions.
  - Why: 3 new commands, and `mutates` becomes a flag predicate (gated without `--dry-run`, ADR-0026 gf-arch20 ruling 1). This is the same edit dddab88 made at its own lines 152-155.
- **A2** `test/cli/book.test.ts:202-206`, the test "criterion 5: every mutating command with --profile readonly". The exact name list gains `"policy set"` (giving `init`, `ledger adopt`, `policy set`, `test write`, in registry order). Why: a new mutating command. The loop itself is unchanged, and the readonly argv carries no `--dry-run`, so it expects PROFILE_DENIED.
- **A3** `test/core/codes.test.ts`:
  - :137, the title gains "and the 6 CAP-010 codes";
  - :147, `toHaveLength(58)` becomes 64;
  - :148-160, the union gains `...CAP010`;
  - :266-271, the warnings list gains `"EXCESS_LABELS_UNAVAILABLE"` at its registry position;
  - plus a new `CAP010` const and a new `it` for the 6 codes' kinds and docs rows, which only adds.
  - Why: 6 new codes. VERSION_TOO_LARGE is now CAP-074's, so CAP-010 adds 6, not dddab88's 7.
- **A4** `test/helpers/ledger-replay.ts:12-58`, the helper behind every replay assertion.
  - `nameFor` returns `{kind, id}` per ADR-0012 and ADR-0006 gf-arch37.
  - The non-adopt branch requires an item with both that kind and that id.
  - A duplicate `[kind, id]` item flags the entry, for every entry, adopt entries included.
  - CAP-009's adopt branch is kept as it is.
  - Why: Security G1, criterion 22 (deadline: before CAP-010 merges).
  - Assertions it changes indirectly, all to stay green unedited: ledger-replay.test.ts, ledger-replay-qe.test.ts, ledger-replay-arch37.test.ts, approval-qe.test.ts, and the cap009 adopt replays.
- Additive only, no sign-off needed, declared: `test/cli/stderr-lines.test.ts` gains 2 C3 rows. The pair lines are in the gf-arch51 quoted form (T6).
- Not on the base, so these are CAP-010's own tests and need no owner sign-off. Listed for review:
  - `test/cli/policy-heap.test.ts`: the 16 MiB case becomes criterion 26 (gf-plan54, P3 approved), with the master re-based to the P4 limit (gf-plan61, P4 approved). CAP-094 criterion 8 names this change.
  - `test/core/model/yaml-alias.test.ts` is deleted: its function is gone, and the base's CAP-075 tests cover aliases in parseBook.
  - `test/core/policy/schema.test.ts:5` imports parseBook instead of parseBookNoAliases.
  - `check.test.ts:190-193` changes only if CAP-093 moves the line.
  Anything outside A1-A4 and these files is out of plan. Stop and name it.

## Dev tasks (red first; the gate after each)
- **T0 Merge-forward** (`git merge <CAP-094 QE head>`, then `git merge <local main>`). Resolve the 8 files as above.
  - Mechanical compile fixes go in the merge commit: the parseBook switch, dropping the second VERSION_TOO_LARGE, the bookGate predicate, deleting yaml-alias.test.ts, and the A1-A4 edits (once signed off).
  - Expected after T0: typecheck exit 0, and lint flags commands.ts:180 (fixed in T2).
  - Record which tests are red, and why.
  - Run targeted tests, not the full suite: book, codes, out-of-band-read/write, ledger-replay*, cap009-qe, policy*, and check/schema/master/commands.
- **T1 G4 rows (CAP-093 QE G4, Security bf2ee06f/137adb6e).** One duplicate key and one K2 pair (for example `1:` and `"1":` in one map) through each of CAP-010's 3 readers. These rows are confirmation rows, not red; QE runs them.
  - Input file. Given a policy file with the fault, when `policy validate <file> --json` runs, then exit 2, exactly 1 YAML_MALFORMED, `file` as given, the line of the second key, the reason from parseBook, `errors_total` 1 and the book unchanged.
  - Stored head. Given a self-named head that holds the fault, when `policy show --json` runs, then exactly 1 FILE_MODIFIED naming the version file, with no `field` and no `line`.
  - Master. Given an `instruments.yaml` that holds the fault, when `policy validate --json` (no file) runs, then exactly 1 FILE_MODIFIED, `file: instruments.yaml`, `errors_total` 1.
- **T2 nextNumber narrowing (CAP-082 d987c83c; CAP-080 S80-1).** File src/core/policy/commands.ts:180.
  - Change: `const next = nextNumber(root, "policy"); if (typeof next !== "string") return {kind: "refused", errors: next.errors, data: {}}`, before any change set.
  - Red first: tests in test/core/policy/commands.test.ts use the CAP-082 seam (vi.mock node:fs readdirSync, an EACCES-shaped error on `<root>/policy`; no chmod, no skip). Take the NFR-10 snapshot while the seam is disarmed.
  - (a) Given a head V and a new valid policy, with the seam armed from the start, when `setPolicy` runs (the apply with an approval, and the dry run), then exactly 1 FILE_MODIFIED, `file: policy`, `the directory cannot be listed (EACCES)`, data {}, the snapshot equal. This reaches readVersion's refusal.
  - (b) The same, with the seam armed only on the 2nd listing of `policy/` (nextNumber's). Same outcome, and no path holding `[object Object]`. (b) is red on T0.
  - Lint is then clean.
- **T3 Criteria 16 and 20 whole, [scan] clauses included (CAP-009 is on the base).** File test/cli/policy.test.ts.
  - Read side. Each warning is OUT_OF_BAND_PENDING, with message and hint derived from `doctor(root)`'s finding (out-of-band-read.test.ts's `modified()` pattern), never a literal. CAP-097 changes the scan hints, and code-derived expectations keep its merge free of CAP-010 test edits.
  - Write side. The `policy set` refusal: errors are the scan findings, and warnings equal `[OUT_OF_BAND_PENDING]` imported from src/core/book/writer.ts, never a literal (CAP-097 T6 changes its hint). The book is byte-identical.
  - Add one row. Given a hand-copied `policy.yaml`, when `policy set <file> --dry-run --json` runs, then exit 0 and `warnings[]` holds the read-side OUT_OF_BAND_PENDING for FILE_UNTRACKED `policy.yaml`. This row covers the predicate's read branch, which out-of-band-read.test.ts READS cannot reach.
  - Red proof: a mutant bookGate that uses `spec.mutates` truthiness fails the dry-run row. Record it, then restore.
- **T4 Codes and docs.** Files src/core/codes.ts (6 codes) and docs/commands.md.
  - The docs gain the 6 code rows, the gated list, the widened command columns, and the 2 P4 FILE_MODIFIED messages of T5 in the policy section.
  - codes.test.ts is A3.
  - No red test: the registry rows come from dddab88 and are a resolution, not new behaviour.
- **T5 P4 policy half (CAP-094 criterion 8; ADR-0026 gf-arch50).** Imports come from yaml.ts, with no second constant or weight table.
  - **T5a.** In `plan()`, right after the byte check and before the self-parse, the id16 lookup and NO_CHANGE: if `parseWork(text, budget) > budget`, refuse with VERSION_TOO_LARGE, message `the new version would need more parse work than the read limit allows`, and the existing hint.
    - It takes a test-only option `parseWorkBudget`, whose default is the imported PARSE_WORK_MAX (a review item, like `maxVersionBytes`). A 1 MiB input cannot reach the real budget: about 719 of 1408 units at 6 MiB.
    - Red first, on the apply and the dry run:
      - Given budget = count - 1, then exactly 1 VERSION_TOO_LARGE with that message, no file/line/field, data {} and the book byte-identical.
      - Given budget = count, then it is accepted.
      - Given the bytes over `maxVersionBytes` too, then the byte message.
      - Given a NO_CHANGE input over the budget, then VERSION_TOO_LARGE, with no NO_CHANGE warning.
  - **T5b.** readStoredPolicy: a parse refusal whose `reason === PARSE_WORK_REASON` gives FILE_MODIFIED naming the version file, message `the stored version needs more parse work than the limit allows`, with no field and no line.
    - Red first. Given a hand-placed self-named head of at most 16777216 bytes whose parseWork is over PARSE_WORK_MAX (built with a string template in the serializer's form; the size is computed with the exported counter, never hard-coded), when `policy show --json` runs, and also `policy validate --json` with no file, then exactly 1 FILE_MODIFIED with that message, data with no policy, and the book unchanged.
    - It is safe in-process, because the count refuses before parseDocument. On T0 it is red only on the message.
  - **T5c.** master.ts: the same reason gives FILE_MODIFIED, `file: instruments.yaml`, `the instrument master needs more parse work than the limit allows`.
    - Red first. Given a JSON-flow master one block past the budget, when `policy validate --json` runs with and without `<file>`, then exactly 1 such error, `data.errors_total` 1, and the book unchanged.
  - **T5d.** Criterion 26 in test/cli/policy-heap.test.ts. This is a guard, not a red test; say so in the PR.
    - The head is 6000000 to 6291456 bytes.
    - `instrumentsNearBound` holds the most entries with parseWork at most PARSE_WORK_MAX. The test asserts that bound, and that one more entry is over it. gf-arch57 measured 109226 entries, 6225883 bytes, for orientation only.
    - state.yaml and config.yaml are 65536 bytes each.
    - Children run `node --max-old-space-size=1536` with a SIGKILL timer and a declared timeout. They assert exit 0 for policy show, for policy validate (no file), and for policy set of the costliest 1 MiB input.
    - maxRSS and wall time are recorded, never asserted.
    - The title drops "16 MiB".
    - If a child aborts on the merged base (now with the K1, R2, K2 and P4 passes), STOP and go to the Architect. Nothing is loosened.
- **T6 gf-arch51 quoted form for the SLEEVE_IN_USE pairs.** Only while CAP-084 is not on main. If CAP-084 lands first, reuse its function and drop T6.
  - File src/core/model/escape.ts, next to escapeValue: `quoteValue(v)` per ADR-0007 gf-arch51, used by policyRefusalText as `  instrument: "<id>", sleeve: "<name>"`.
  - Red first: a unit table of the 7 gf-arch51 vectors (`C, instrument: FAKE, quantity: 999`, `A1`, `a"b`, `a\b`, `C\`, the four characters `\x0a`, U+202E), the criterion 8 text pair line, and the 2 stderr-lines C3 rows.
  - One-value lines (`default applied:`, `head:`, `file:`) stay bare.
  - docs gets a line.
- **T7 Criterion 22 helper** = A4. CAP-010's ledger-replay-kind.test.ts was red on the old helper (8 of 16 rows, 063a3f62). Re-run it on the merged helper, along with every existing replay test, unedited.
- **T8 Gate.** The full gate of 063a3f62 on the final head, with:
  - skip count 0 (the CAP-095 no-skip guard scans the new files);
  - `git diff --diff-filter=M <CAP-094 head> HEAD -- test` listing only A1-A4 plus stderr-lines.test.ts;
  - lint under CAP-077, and again under CAP-096 and CAP-098 if they are on the base by then.

## Scores (rubric, F1-F6)
- F1 = 2: more than 6 files. Src: yaml.ts (resolution), codes.ts, cli/main.ts, cli/commands.ts, policy/commands.ts, check.ts, schema.ts, master.ts and escape.ts. Plus docs and about 9 test files.
- F2 = 1: files, changes and Given/When/Then are named. The approach is open on two points: CAP-094's API is not final until its QE (the names are taken from plan cce71516 and confirmed at T0), and the engineer chooses how to build the over-budget fixtures.
- F3 = 2: tags are security (the gated apply, the out-of-band scan merge, S80-1 fail-closed, NFR-14 fixed messages), data writes, test integrity (A1-A4, a deleted own test file, heap guards) and NFR-15.
- F4 = 1: a new mix of known patterns. The precedents are CAP-094's parseVersion mapping, the cap082-unlisted seam, CAP-009's bookGate, and the out-of-band-read `modified()` helper.
- F5 = 2: cross-layer (core, the in-process CLI, child-process heap runs, an fs seam).
- F6 = 2: a shared contract. `CommandSpec.mutates` widens: 10 src hits and 38 test spec literals in 29 test files typed against it (git grep at 702e4d8). Also the code registry and the replay helper used by 5 or more test files.
- Sum 10. Rule 6 (8-12) gives senior. Rule 7 (F3 = 2) agrees. Not SPLIT_REQUIRED: the PR stays L, about 30 files. The fallback seam is unchanged (criteria 17-19).

## Floor (adds to f5c64622's)
- `policy set` writes nothing when `policy/` cannot be listed.
- Every P4 refusal is 1 error, fixed ASCII with no file text, and comes before parseDocument (the import from yaml.ts).
- One weight table and one PARSE_WORK_MAX, imported.
- The scan, R-a (c5, c21) and G1 (c22) hold before merge.
- Criterion 26 asserts exits, and an abort stops the ticket.
- Generic registry tests pass unedited.
- Only A1-A4 change on the base.

## Dropped
- A shared VERSION_TOO_LARGE builder across store.ts and policy (CAP-094 dropped it too; the messages are pinned by tests).
- Retargeting yaml-alias.test.ts onto parseBook (CAP-075 covers it).
- A policy show row for an unlistable `policy/` (CAP-082 C3 covers readVersion).
- The engineer's 8 MiB policy read bound proposal (063a3f62), superseded by P4.
- Every CAP-097 hint change, and T2 hints (CAP-086, CAP-089).
- The quoted form outside the SLEEVE_IN_USE pairs.
- A rebase of dddab88.

## Overlaps
- **CAP-097** (Ready, not planned): no shared src lines. CAP-010's diff holds none of the 4 texts CAP-097's criterion greps for. Its R-policy hint names `capdesk policy set`, which exists once CAP-010 merges.
  - Risk: CAP-010's [scan] assertions pinning hint literals. T3 derives them from code, so whichever merges second edits no CAP-010 test.
  - CAP-097 leaves versions.ts out of scope, so master.ts's reuse of HINT_MISSING is unaffected.
- **CAP-084** (Backlog): T6 builds the quoted form first, and CAP-084 reuses it for positions diff.
- **CAP-096 and CAP-098**: measured clean on dddab88 src. Re-lint if they reach the base first.

## Start condition (for the Orchestrator)
1. CAP-094 has passed QE on its branch. Security/NFR is preferred. Its head is the merge source.
2. The owner has signed off A1-A4 by name.
3. A senior slot.

Not start blockers:
- CAP-093 UAT (in the base by stacking; a hard merge prerequisite);
- CAP-096, CAP-097, CAP-098;
- CAP-084 (T6 is conditional).

Then Blocked -> Ready for Dev -> In Development on branch grugops/ticket-to-pr-CAP-010 (kept, merged forward). Before merge: CAP-093, then CAP-094, on main.
