---
id: 20261213T181314Z-software-engineer-decision-a481cb42
kind: decision
by: software-engineer
at: 2026-12-13T18:13:14.946Z
verified_by: 
confidence: high
refs:
  - CAP-068
  - NFR-08
  - NFR-03
  - NFR-14
  - ADR-0011
  - ADR-0012
  - branch:grugops/ticket-to-pr-CAP-068
  - a4072b0b
  - 20261213T110133Z-tech-lead-decision-f8d0e42b
  - 20261213T173100Z-orchestrator-decision-bc88bcd2
  - docs/privacy.md
  - docs/commands.md
  - test/helpers/privacy.ts
  - test/docs/privacy.test.ts
  - test/cli/cap068-removal.test.ts
supersedes: 
seal: sha256:d61dc8fe5af2980d27b12caa7a30107d4ebd1962be738d44009e5c762d0a52d8
---

# Software Engineer cap068-dev: CAP-068 implemented on grugops/ticket-to-pr-CAP-068 at a4072b0b (5 files, no src/ change); build choices and deviations

Branch `grugops/ticket-to-pr-CAP-068`, one commit a4072b0b, cut from local main 3984dafd (worktree /tmp/capdesk-cap068, Node v26.14.0). Drift check: `git diff 76ea332c HEAD -- src` is empty, so src is still fbfede7a and the plan holds. Not pushed, not merged.

## Files (T1 to T5, as planned)
- `docs/privacy.md` (new): `# Privacy`, an intro line and exactly the four `##` headings of criterion 1. Statements per criteria 2 and 3; section 4 states the measured codes of runs (i) to (iii) for cases a and b, says in words that a write refuses until the file is back, that `ledger adopt` cannot record the deletion and that no capdesk command clears the finding. No recovery procedure, no legal claim, synthetic data only (`ACC-1`, `ETF-WORLD`).
- `docs/commands.md`: one intro line at line 5 linking `privacy.md`. No table or section change.
- `test/helpers/privacy.ts` (new, no tests): `REMOVAL` table, `REMOVAL_DETAIL`.
- `test/cli/cap068-removal.test.ts` (new): criterion 4, one `it` per case, 60_000 timeout, in-process `runIn`, git child with `timeout: 30_000, killSignal: SIGKILL`. Safety floor asserted before the rewrite: root under realpath(tmpdir()), not this repository, own `rev-parse --show-toplevel`, dropped path matches `^positions/[0-9]{4,}-[0-9a-f]{16}\.yaml$`. After `filter-branch`: `git rev-list HEAD -- <rel>` empty, file absent, ledger still lists it. No-change asserts (`state(root)` deep-equal) after import, adopt and diff.
- `test/docs/privacy.test.ts` (new): C1a, C1b, C2, C3 (IMMUTABLE parsed from writer.ts with a non-vacuous guard: at least 1 prefix and prefix count equals the `/^` line count), C4-doc.

## Measured values (criterion 4): all 8 cells equal the code-read seed
Both cases, runs (i) to (iii) exit 2: doctor `FILE_MISSING` + `UNCOMMITTED` (both at the dropped path); import `FILE_MISSING` + warning `OUT_OF_BAND_PENDING`; adopt `NOT_ADOPTABLE` ("a deletion cannot be adopted"). Run (iv) diff exit 2: `FILE_MISSING` error with field `parent` (a) / `positions` (b) and warning `OUT_OF_BAND_PENDING` with message `FILE_MISSING: a ledgered file is missing`. No difference from the plan's expectations, so none to report; `src/` is untouched. After import and adopt, files, ledger lines, HEAD and commit count are unchanged.

## Deviations from plan f8d0e42b (and why)
1. `git filter-branch` removes the dropped file from the working tree itself (probed in a scratch git repo, not capdesk), so the test asserts it is absent and does not delete it. The plan allowed a delete if filter-branch left it; it does not.
2. Run (ii) also asserts `errors[].file` equals the dropped path; doctor asserts the same for `FILE_MISSING` and `UNCOMMITTED`. Small extra asserts, same table.
3. Page and table do not record case (a) vs (b) separately for runs (i) to (iii) because the measured codes are identical; the page says so once. `REMOVAL` keeps both cases so a future split is a one-line change.

## Criterion 6 reading
T5 was run red first (5 of 5 failed: `docs/privacy.md` missing), then green after T1 and T2. T4 is a characterization run of shipped behaviour, as the owner accepted (bc88bcd2): it passed on the first measuring run, no planted wrong value.

Note kind: the tooling refuses an artifact-ref without a gate run id (no gate has run yet), so the branch, files and tests are recorded here as a decision, as cap-023 did.
