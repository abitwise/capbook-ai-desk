---
id: 20261130T185425Z-software-engineer-decision-f948ae41
kind: decision
by: software-engineer
at: 2026-11-30T18:54:25.352Z
verified_by: 
confidence: high
refs:
  - CAP-105
  - ADR-0011
supersedes: 
seal: sha256:40c08111590bcf87f022a3b30f971693dd79050ffca6f4d0d7b67dd7f227a5df
---

Software Engineer (mid) hand-off, CAP-105, subtask cap-105-dev, 2026-11-30. Branch `grugops/ticket-to-pr-CAP-105` from local main 898d3c3, head 7b0e5fc, two commits, built per Tech Lead note 010f393f (T1 red, T2 one fix commit, T3 gates). Texts from ADR-0011 gf-arch67 H1 and G2, byte for byte.

## Commits
- e45f4bb (T1, tests only): `T7` in test/helpers/cap097.ts; new test/cli/cap105-hints.test.ts (17 cases, local G2 literal); `T7` in the cap097-adopt-untracked destructure and its criterion 10 ASCII list.
- 7b0e5fc (T2, one commit): scan.ts `MODIFIED_STRATEGY_HINT` chosen by path first in `modifiedHint`, new `MODIFIED_ADOPT_HINT` value, docblock updated; docs/commands.md:136; E-1 to E-6.

## Red run (base 898d3c3 plus e45f4bb)
- cap105-hints alone: 17 cases, 10 failed, 7 passed.
- Full suite at e45f4bb: 6420 tests, 10 failed, 6410 passed, 0 skipped. All 10 failures are in cap105-hints; no existing test went red.
- Failing and why: c1 mode-000 hint (T4 where T7 is wanted); c2 FIFO and symlink-or-directory (T4 where T7); c3 mode-000 loop (fails at the first hint step, `T7`; the OWNER_EDIT, adopt and clean-doctor steps are guards behind it); modifiedHint(strategy.md); modifiedHint(config) (old value vs G2); the `T3 === G2` pin (red until E-3, by design); c5 and c6 (old config hint vs G2); c8 docs line.
- Guards that pass on the base: c4 table rows for instruments, unknowns, prices, positions and state (T4), c7 ASCII/no-path pins for T7 and G2, the criterion 10 `T7` entry, and the c5 `CONFIG_INVALID` file/line 3/no-hint assertions (they run before the red hint assertion).

## Green run (head 7b0e5fc)
- Full coverage run: 239 files, 6420 tests, 6420 passed, 0 failed, 0 skipped, 0 todo (N = numPendingTests + numTodoTests = 0). Skip registry check: exit 0, "No findings." `npm test` alone: first run 6419 passed, 1 failed (test/cli/doctor.test.ts install-list case, a 5000 ms TestTimeoutError while machine load average was about 20 from other agents' suites; the file alone passed 41 of 41); rerun on its own: exit 0, 239 files, 6420 of 6420 passed.
- `npm ci`, `npm run lint`, `npm run typecheck`, `npm run build`, `node scripts/check-licences.mjs`: each exit 0. uid 1000 (non-root).

## E-lines (value only, signed by name, owner note f620ae8d item 5)
- E-1 test/cli/cap097-hints.test.ts:162 (now :163, T7 added to the import block above): `hint: T4,` becomes `hint: T7,`.
- E-2 test/core/book/cap097-adopt-untracked.test.ts:270: `["strategy.md", T4],` becomes `["strategy.md", T7],`.
- E-3 test/helpers/cap097.ts:18: `T3` value becomes the G2 text. Prettier puts it on a second line (`export const T3 =` then the string), so the edit is lines 18-19; value only. The doc comment above it still says "(unchanged)" and was left alone (not an assertion line, not in the sign-off); stale, review item.
- E-4 test/cli/cap008-doctor-qe.test.ts:290: config hint literal, old `restore it from git, or record it with capdesk ledger adopt`, new the G2 text.
- E-5 test/cli/doctor.test.ts:815: same.
- E-6 test/cli/out-of-band-read.test.ts:116: same.
- Non-assertion import lines: `T7` in the cap097-hints import block; the cap097-adopt-untracked :41 destructure (prettier made it a multi-line destructure, 1 line becomes 12) plus the `["T7", T7]` criterion 10 entry (additive).
- No other existing line changed. I did NOT retitle cap097-hints.test.ts:149 ("... now a FIFO: T4, ...") and left the stale header comments of cap097-hints (line 2-3 name T3/T4 by path); stale text, review item for QE.

## Notes
- Guards for the PR: c4, c7, c8's docs structure, and the loop parts of c3 and c6 (they pass on the base apart from the hint step).
- docs/commands.md:136 is one line starting `` - `FILE_MODIFIED`, hint ``: G2 at `.capdesk/config.yaml` (with a note that adopt refuses an invalid config and doctor lists that fault beside it), T7 at `strategy.md` (once readable, doctor gives OWNER_EDIT and adopt takes the edit), T4 at every other path; the three messages kept; "a strategy.md that is not a regular file included" dropped. cap097-docs passes unedited.
- Count of fixed hints naming `capdesk ledger adopt` in scan.ts and writer.ts stays four (the cap097-adopt-untracked criterion 8 pin passes unedited). `ADOPT_ROWS` 12 rows.
- Mode-000 test restores the mode in `afterEach`; it runs as non-root.

Not checked: the built-CLI FIFO case ran only under the dist build produced by `npm run build` in this worktree; behaviour with CAP-104, CAP-010 or CAP-107 merged on top is as the Tech Lead's overlap check, not re-run here.
