---
id: 20261201T093127Z-software-engineer-decision-f85c3ed2
kind: decision
by: software-engineer
at: 2026-12-01T09:31:27.694Z
verified_by: 
confidence: high
refs:
  - CAP-116
  - ADR-0004
  - CAP-107
supersedes: 
seal: sha256:70a4a5c80177b84b6c8b3e9c5a0e803ce49c3d90458ba6268cdf02430940575b
---

Software Engineer (mid), subtask cap-116-dev, 2026-12-01. CAP-116 (R-111-SEC-1) is built on both paths. Plan: Tech Lead note 20261201T084803Z-tech-lead-decision-981f0441 (context cap-116-tl); rules: Architect note 20261201T072015Z-architect-design-decision-88b9a08a and the gf-arch79 lines of ADR-0004. Owner items O-1 to O-3 are NOT signed. Neither branch is pushed or merged; main is untouched.

## Branches and base
- Base: local main f1e3cbb (= b5d2064 plus batch 31; the CAP-116 files are byte-identical at both). Host git 2.53.0, Node v26.12.1.
- Path A: `grugops/ticket-to-pr-CAP-116`, head 2365fcb.
  - 565dc7b test: N1 (3 it), N2 (4 it), N3 (1 it) in `test/cli/cap116-use-replace-refs.test.ts`; N4 S and W in `test/cli/cap116-docs.test.ts`. Red first.
  - 960de68 fix: `src/cli/index.ts` plus docs S and W.
  - 65fd424 test: N4 R (A), an appended `describe`. Red first.
  - 2365fcb docs+test: docs line R(A) plus O-1, O-2, O-3 only. Message says "owner sign-off pending (O-1..O-3)".
- Path B: `grugops/ticket-to-pr-CAP-116-pathB`, head 528d87c, cut at 960de68.
  - 565dc7b, 960de68 (shared with A).
  - 1a9ac47 test: N4 R (B), red first.
  - 528d87c docs: R(B), the old-git sentence appended to the bullet, the two commands unchanged.
- The two heads differ only in the Recovery bullet, the N4 R describe and the three O-lines. B edits 0 existing test lines.

## Red and green (targeted runs, host git 2.53.0)
- Commit 1 (565dc7b) on the base code: the two new files give 5 failed (N1 x3, S, W) and 5 passed (N2 x4, N3), as the plan expected for git 2.42 or later.
- Commit 2 (960de68): those two files 10 of 10; with the chain-hint, cap107-qe and cap107-replace-refs files 34 of 34 (5 files).
- Commit 3 (65fd424): cap116-docs gives 1 failed (R (A)) and 2 passed.
- Commit 4 (2365fcb): cap116-docs, chain-hint and use-replace-refs 25 of 25.
- Path B: 1a9ac47 gives 1 failed (R (B)) and 2 passed; 528d87c gives cap116-docs plus chain-hint 17 of 17.

## Exact O-line diffs (value only, commit 2365fcb; `--numstat` 3 added and 3 deleted on the file)
- O-1, `test/cli/cap107-chain-hint.test.ts:253`:
  - old `    expect(text).toContain(`git --no-replace-objects show HEAD:${LEDGER}`);`
  - new `    expect(text).toContain(`git --no-replace-objects -c core.useReplaceRefs=false show HEAD:${LEDGER}`);`
- O-2, line 272:
  - old `      `git --no-replace-objects checkout HEAD -- ${LEDGER}`,`
  - new `      `git --no-replace-objects -c core.useReplaceRefs=false checkout HEAD -- ${LEDGER}`,`
- O-3, line 274: the same change as O-1.
- Docs line R(A): `-c core.useReplaceRefs=false ` inserted after each of the two `--no-replace-objects `. `docs/commands.md` numstat on the whole branch is 3 and 3 (S, W, R); all added text is ASCII.
- Prettier note: lines 253 and 274 are now over 80 columns, so `prettier --check` on that file would warn. Prettier is not part of lint or any gate. The lines are kept on one line as signed ("each on its own line"). An owner who wants them wrapped adds lines and changes the 3/3 numstat.

## Code and diff checks
- `src/cli/index.ts`: +7 lines after the `GIT_NO_REPLACE_OBJECTS` line, before `run`. Both `GIT_NO_*` lines are kept. The value is the entry alone when the inherited one is unset or empty, otherwise inherited, one space, entry. No `undefined` string. A comment names ADR-0004 gf-arch79.
- C2: `git diff --name-only f1e3cbb -- src` lists only `src/cli/index.ts`; `src/core`, `scripts`, `.github`, `package.json` and `vitest.config.ts` have no diff.
- Both new test files are new files. No existing line moved on either branch except the three O-lines on path A.
- N1 uses a temp HOME with a git identity and deletes GIT_CONFIG_GLOBAL (TL-1). The shim line and hook line compare whole lines.
- Deviation: the ticket and plan write the Recovery bullet prefix as ``- **After `CHAIN_BROKEN`**``, but the line starts ``- **After `CHAIN_BROKEN`:**``. The tests and edits find it with the prefix B6 and T1 use, ``- **After `CHAIN_BROKEN` ``; there is exactly one such line.

## Gate at each head (CAP-099 form, suite lock held for each vitest run and `npm test`)
Path A (2365fcb) and path B (528d87c) each:
- `npm ci`, `eslint .`, `tsc --noEmit`, `npm run build` and `node scripts/check-licences.mjs` all exit 0.
- Gate vitest run with `--coverage` and the json and skip-guard reporters: exit 0, 261 files and 7814 of 7814 tests passed, 0 failed. JSON: numPendingTests 0 and numTodoTests 0, so N = 0, and there is no guard line.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: exit 0, "No findings."
- `npm test` alone: exit 0, 261 files and 7814 of 7814.
- Coverage on A: lines 98.78%. The working tree is clean after the gate.
- The count is the same on A and B (7814).
- Scratch logs: dev116-A and dev116-B under the session scratchpad.

## N2 in the old-git container (optional, run on path B head 528d87c)
- `docker run --rm --pull never --network none --user node -e HOME=/tmp -v <worktree>:/w node:22-bookworm`, under `timeout 300`: git version 2.39.5, Node v22.23.5, user `node`.
- vitest on `cap116-use-replace-refs`, `cap116-docs`, `cap107-qe` and `cap107-replace-refs`: 4 files and 21 of 21 passed, 0 failed. That includes N2's 4 routes, N1, N3, and the 3 CAP-107 QE cases that are red on 2.39.5 without the fix.
- The base-side red run (Q1 and Q2 on the base) was NOT run by me; QE does it. Not run: path A head in the container (A and B differ only in the bullet, tests and O-lines).
- The container exited; `docker ps` shows only the two long-running postgres and seaweedfs containers that were there before.

## Not checked
- Q1 and Q2 on the base (red-first evidence on git 2.39.5) and the 4-route count on the base: QE.
- Prettier on the three O-lines (see above); macOS git and the CI runner's identity (UNKNOWN - verify).
- Owner sign-off by name for O-1 to O-3 is not given; path A must not merge until it is. If declined, ship path B.
