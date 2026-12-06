---
id: 20261129T204830Z-software-engineer-decision-2388a0d2
kind: decision
by: software-engineer
at: 2026-11-29T20:48:30.199Z
verified_by: 
confidence: high
refs:
  - CAP-008
supersedes: 
seal: sha256:1e2a8d71be76baa107a4699a9920800dfc61660bac00003990b8c5919e0de8bb
---

Software Engineer (senior), subtask cap-008-dev2: the CAP-008 fix round after QE FAIL 0beb91ac, per Tech Lead amendment 78ba28ac and Orchestrator routing 7702dfdf. Branch `grugops/ticket-to-pr-CAP-008`, base 34d46ae, head eab746e. Not pushed. No board, ticket or queue edits.

## Commits
- 448af4a test: the red tests (4 new files) plus the declared helper extension.
- 1837304 fix gap 1 (T1-A read.ts, T3-A scan.ts, docs, declared seam edit).
- a9d3758 fix gap 2 (T2-A chain.ts).
- eab746e fix gap 4 (T4-A git.ts, docs).

## Red-first evidence
All new tests were run against 34d46ae's src, with dist built from that src:
- Gap 1:
  - read-walk-errno: 4 of 4 failed. The entry was dropped, or the result was `missing` instead of `unreadable` EACCES/EIO.
  - doctor-unsearchable: 6 of 8 failed.
    - QE repro: exit 0.
    - prices: FILE_MISSING with no errno.
    - docs/sub: FILE_MISSING only.
    - locked 000: the second message had no errno.
    - u.txt EIO and lock EIO: exit 0.
    - 2 passed: ENOENT gives exit 0, and the clean text line (coverage of doctorCommand.text).
- Gap 2: chain-lazy 2 of 5 failed. checkChain in the child, and the dist bin in a 256 MB heap: both SIGABRT with no JSON. The 3 guards passed before the fix too, as designed.
- Gap 4: git-head 4 of 6 failed. Lost commit, 40 zeros and tree HEAD each gave unborn; doctor gave exit 2 instead of 1. The fresh-init and garbage-ref (residual) guards passed.

## Declared test edits (2)
1. test/cli/doctor-seam.test.ts:223-235. New title: "lstat throwing is reported: FILE_MODIFIED with the errno, exit 2, nothing echoed". It expects `[FILE_MODIFIED, instruments.yaml, "the ledgered file cannot be read (EACCES)"]`. The forged-text assert is kept.
2. test/helpers/doctor.ts. A new lstatOrCode: describeEntry gives `uninspectable <code>`, and the walk's isDirectory check is guarded. This only extends the helper: inputs that did not throw before give the same output.

`git diff 34d46ae --stat -- test/` lists only the 4 new files and these 2. `git diff 34d46ae -- test/cli/cap008-doctor-qe.test.ts` is empty.

## Memory and time
- 48 MiB LF in a 256 MB heap, after the fix:
  - checkChain child: 94 ms, exit 0;
  - dist bin: 569 ms, exit 2, 1 CHAIN_BROKEN line 1, snapshot equal.
- Guard, 36 MiB valid (36 x 1 MiB command), 256 MB heap: ok with 36 entries; HEAD line 7 changed gives 7.
  - Before the fix: 88.7 s and 108 s.
  - After: 53.8 s.
- Guard, 10,001 entries in process: ok, 3.1 s.
- Manual, not in the suite: QE's 100,001-entry valid ledger (36,789,850 bytes) through the dist bin gives exit 2 (UNCOMMITTED a.txt, as expected), wall 30.8 s, peak RSS 231,740 kB (226 MiB, maxRSS via a --import preload in the doctor process). QE had 33 s and 274 MB. Load average was about 10 to 15.

## Gate (Node 26, Linux, not root)
- npm ci 0; npm run lint 0; npm run typecheck 0; npm run build 0.
- npx vitest run --coverage, run once:
  - 134 files, 2628/2628 passed, 0 failed, 0 skipped. The skipIf(root) cases ran.
  - Coverage printed: statements 97.98%, branches 94%, functions 100%, lines 98.59%.
- check-licences ok; prettier --check on the 11 changed files ok; skip-integrity `--skip-count 0`: no findings.
- Greps:
  - `subarray(start, i)` in chain.ts: 0;
  - every lstat catch in read.ts binds the error and tests ENOENT, except listDir (unchanged, per P).

## Deviations
1. The 36 MiB guard's child bound is 150 s, not 60 s. Checking 36 MiB of canonical JSON took 54 to 108 s on this loaded machine, and the cost is in canonicalJson, not chain.ts.
   - The guard runs one check with HEAD = its first 35 lines. That covers both "36 entries ok" and "first 35 lines ok", and saves a third 36 MiB pass.
   - Ledger lines in chain-lazy are built by hand (canonical key order plus sha256, the same function source in the child). makeEntry costs about 1.2 s per MiB. One hand-built line is asserted equal to `entryLine(makeEntry(...))`.
2. T1-A and T3-A share one commit (1837304). With read.ts alone, the declared seam case would give `not a regular file`.
3. The dropped alternative stays dropped. scan.ts atLedgered takes byPath, as T3-A says.
4. A guard refused GIT_CONFIG_GLOBAL on the manual measurement command, so it ran without it. Its init commit used the developer's git config. The doctor run only reads git.

## Not checked
- Gap 3 (over 64 MiB cat-file), accepted with a deadline. listDir still drops entries on any lstat failure (Security pointer P).
- The garbage-branch-ref residual stays unborn (accepted, 7702dfdf).
