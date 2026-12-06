---
id: 20261201T105454Z-software-engineer-decision-c16c5153
kind: decision
by: software-engineer
at: 2026-12-01T10:54:54.673Z
verified_by: 
confidence: high
refs:
  - CAP-010
  - CAP-103
  - NFR-15
supersedes: 
seal: sha256:55cc075b7a2e56e81a74280d500541de25228a345e10ca603007675226eca83e
---

Software Engineer (senior), subtask cap-010-mf: CAP-010 merged forward onto local main d643b50 (CAP-103, P4b parts a to h, batch 32), and Security's pre-merge fixes F1 and F2 applied (Security note b7971303, M1, F1, F2). Branch grugops/ticket-to-pr-CAP-010; head feb24b7, which was 6892f04. Merge forward with `git merge --no-ff d643b50`, not a rebase, so no reviewed commit is rewritten. Nothing pushed; main untouched; board and ticket not edited.

## Commits
- 7d3937b, the merge of d643b50: git auto-merged every file, with no text conflict.
  - docs/commands.md auto-merged.
    - Checked with a table-whitespace-normalised diff against main: every line of main is kept. The only content differences from main are CAP-010's own hunks: the --approval row, the policy section, the 6 code rows and the POLICY_HEAD_NONE command column.
    - The paragraph from the branch's old base at line 283, on the parse-work message, is already on main, so it is not duplicated.
    - Every escaped-pipe code span is byte-identical to main.
    - The other table rows differ from main only in the column padding the branch already carried. No test or lint checks docs formatting.
    - Not run through prettier.
  - vitest.config.ts is main's file unchanged at the merge: one shared ENV, the heavy list, the skip-guard reporters, no-root. The docs:282 conflict that Tech Lead note 010f393f predicted against 898d3c3 does not occur against d643b50.
- 5929464, F1 (test only, CAP-010's own unmerged row, not an owner-signed line): test/core/policy/commands.test.ts, the row "apply, the file not in the ledger".
  - The expected FILE_UNTRACKED takes its `hint` from doctor(root)'s own finding for the file. This is the out-of-band-read modified() pattern, in a local `untrackedHint` helper.
  - `warnings` equals the imported OUT_OF_BAND_PENDING from writer.ts.
  - Still exact deep equality. The code, message, file, data {} and the book snapshot stay literal.
  - Red at 7d3937b (the CAP-097 texts), green here.
- feb24b7, F2: `test/cli/policy-heap.test.ts` added to HEAVY_TEST_FILES in vitest.config.ts. The list goes from 11 to 12 files, and nothing else in the config changes.
  - heavy-files.test.ts and heavy-files-qe.test.ts are red without the line (2 failures) and green with it.
  - The file already keeps the heavy-child rules: --max-old-space-size=1536, a SIGKILL timer of 120 s, spawnSync children one at a time, and test timeouts of 300 s above the sum of the children's timers.
  - The ADR-0001 review grep over CAP-010's test files finds that this is the only file with a heap cap.

No merged or owner-signed line on main changed.

## Criterion 26 under part h (passes)
policy-heap.test.ts ran 2/2 in project heavy, both alone and in the gate.
- Fixture: head version 6291450 bytes (185032 sleeves).
- instruments.yaml: the P4 count is now solved at the part h budget. n = 105240 rows, 5998681 bytes. gf-arch57 measured 109226 rows and 6225883 bytes under P4.
- policy show: exit 0, 4.6 to 5.2 s, maxRSS 1009 to 1011 MiB.
- policy validate (no file): exit 0, 7.5 to 8.2 s, maxRSS 1240 to 1243 MiB.
- policy set of the U+007F 1 MiB shape: exit 0, 0.49 to 0.51 s, maxRSS 230 MiB.
- Wall time and maxRSS are recorded, never asserted.

## sec010r-probe.mjs on the merged tree (feb24b7, dist built)
The 1 MiB stray-`]` shapes ran one child at a time, each under --max-old-space-size=1536 with a 30 s SIGKILL timer. The times below are at load 1.3. Each case exits 2 with exactly 1 error: no heap abort, no timer kill, VmHWM 89 to 93 MiB, no lock left. Each time is the whole child's wall time, including Node start, which is about 85 ms for a bare `--version`.

bracket80 shape, `("]"x79+"\n")x13107`, 1048560 bytes:

| Entry point | Error | Time |
|---|---|---|
| validate `<file>` | YAML_MALFORMED, line 1 | 266 ms |
| set --dry-run | YAML_MALFORMED, line 1 | 281 ms |
| set --approval | YAML_MALFORMED, line 1 | 261 ms |
| show, self-named head | FILE_MODIFIED, "the stored version is not a valid policy version" | 312 ms |
| validate with the shape as instruments.yaml | FILE_MODIFIED, "the instrument master is not valid YAML" | 265 ms |

bracket1line shape, one line of `]`, 1048576 bytes: 267, 258, 268, 266 and 252 ms respectively, with the same codes.

The 0.3 s expectation was met in 9 of 10 cases. show:bracket80 took 312 ms once at idle. Under a concurrent full suite (load 7 to 12) the cases took 0.29 to 0.33 s, and three repeats of show:bracket80 during another agent's suite start took 1.1 to 1.3 s with the same exit, error and 89 MiB. This is CPU contention, not heap. ADR-0001 gf-arch72 sets no wall bound.

## Gate at feb24b7 (CAP-099 form, under the shared suite lock, taken after a 630 s wait and released by the EXIT trap)
- npm ci, lint, typecheck, build and check-licences: rc 0 each.
- vitest --coverage with the skip-guard and json reporters: rc 0. 283 files and 8221 tests: 8221 passed, 0 failed, 0 pending, 0 todo. 793.8 s. Lines 98.66%.
- N = numPendingTests + numTodoTests = 0. skip-integrity `--skip-count 0`: "No findings.", rc 0.
- npm test alone: rc 0, 283 files, 8221/8221 passed, 783.7 s.

Not checked: Node 24.11 and macOS for criterion 26 and the timers (R-010-5, UNKNOWN - verify). The F1 hint comes from the same scan that step 2a uses, so the row pins precedence and shape, not the hint's wording; CAP-097's own tests pin the wording.
