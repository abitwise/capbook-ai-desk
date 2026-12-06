---
id: 20261129T201517Z-qe-e2e-observation-0beb91ac
kind: observation
by: qe-e2e
at: 2026-11-29T20:15:17.617Z
verified_by: 
confidence: high
refs:
  - CAP-008
supersedes: 
seal: sha256:a6afac1ba347d301f779a85cb304d8fd5487a65db8360f932c9e6d8a49244326
---

QE/E2E, subtask cap-008-qe, CAP-008 `doctor`. Branch `grugops/ticket-to-pr-CAP-008`. Reviewed head 2af47cd. New head 34d46ae: one test-only commit on top. Not pushed.

## Result: FAIL (BLOCKED_NEEDS_FIX, gap 1)
Each of criteria 1 to 30 has a test that passes, and every test was red before its code. But gap 1 is a false clean: doctor exits 0 while an untracked file is present. That breaks ADR-0004 gf-arch24 item 2 ("everywhere else ... FILE_UNTRACKED"; a directory whose contents cannot be read is FILE_UNTRACKED with its errno) and NFR-04 ("every out-of-band change is reported"). Gap 1 needs an engineer fix, or an explicit Orchestrator or owner acceptance of the risk. Gaps 2 to 8 do not block.

## Gaps
1. MEDIUM, product. If a directory can be read but not searched (mode 0644: readdir works, lstat of each child fails with EACCES), its contents are hidden.
   - Repro: a fresh book plus `notes/secret.txt`, then `chmod 0644 notes`. doctor gives exit 0 and `errors: []`.
   - With a ledgered `prices/2026-01-02.yaml` inside such a directory, the result is FILE_MISSING with no errno, and the directory itself is not reported.
   - Cause: walkBook (read.ts) drops an entry on any lstat error, and locate gives "missing" the same way. This is D3, and plan T1 specified it ("an lstat failure drops the entry"). It assumed a concurrent delete.
   - Fix direction: drop the entry only on ENOENT. Any other errno marks the parent with that errno, which gives the existing FILE_UNTRACKED "the directory cannot be listed (EACCES)" class at the directory.
   - No test was committed for this gap, because it would fail. CAP-009 step 2a shares the scan, so it has the same blind spot.
2. MEDIUM, routed to Security J7. A ledger made of LF bytes crashes doctor.
   - checkChain's splitLines makes one Uint8Array view per line before it checks line 1. So memory is about 90 times the ledger size, even though the check fails at line 1.
   - Measured on the dist bin, Node 26, default heap (4192 MB):
     - 10 MB ledger: exit 2, CHAIN_BROKEN line 1, 1.9 s, peak 1.47 GB.
     - 32 MB: exit 2, 8.2 s, peak 4.31 GB.
     - 48 MB: V8 "JavaScript heap out of memory", exit 134. There is no JSON, no `capdesk:` line and no INTERNAL_ERROR.
   - headFault splits HEAD's ledger (up to 64 MiB) the same way.
   - For comparison, no blow-up in other shapes:
     - a 10 MB torn tail: 0.16 s, 103 MB;
     - a 10 MB garbage line: 0.16 s, 113 MB;
     - a 10 MB JSON line: 0.14 s, 124 MB;
     - a valid ledger of 100,001 entries (36 MB): exit 2 (UNCOMMITTED a.txt, expected), 33 s, 274 MB. That is linear, about 0.33 ms per line.
   - ADR-0004 gf-arch32 accepts that the ledger has no bound, but not this amplification. Fix direction: walk the lines lazily and stop at the first failure.
3. LOW. A healthy book with a committed ledgered file over 64 MiB gives GIT_FAILED.
   - Repro: a 65 MiB `big.bin` written through applyChanges and committed. doctor gives exit 1, GIT_FAILED "git could not read the book's repository", on every run.
   - Cause: `cat-file blob` goes over gitRead's 64 MiB maxBuffer (ENOBUFS), which counts as failed. Plan B8 named this limit only for the ledger blob, and the writer has no size check.
   - Whether M0 can produce such a file is UNKNOWN - verify.
4. LOW. D4 departs from the ADR text. A readable repository whose HEAD does not resolve is treated as unborn.
   - Repro: book A with HEAD's commit object deleted, or with `refs/heads/<branch>` set to garbage. doctor gives exit 2 and 8 UNCOMMITTED, with no GIT_FAILED.
   - It also skips rule f.
   - ADR-0004 item 5 says "HEAD does not parse, or another git failure occurs" gives GIT_FAILED.
5. LOW, criterion against test. Criterion 22 says "each entry has exactly the keys code, message, file and hint, plus field on the config finding only". The config findings carry no `hint`, and the criterion 22 test pins `[code, field, file, message]` for them.
   - ADR-0007 makes `hint` optional, and ADR-0004 gf-arch32 passes config findings through "as the config check returns them".
   - BA/PM should reword the criterion, or the engineer should add a fixed hint.
6. LOW, wording (D2). With install.json ledgered, doctor opens it twice: the bounded parse read (at most 65537 bytes) and the streamed hash (no cap, by gf-arch32). So 131074 bytes are read in total.
   - That meets gf-arch35, which says the file is never held or parsed beyond 65537 bytes. It does not meet criterion 29's literal "at most 65537 bytes read from install.json".
   - The new QE test shows that with an install.json that is not ledgered, the total is at most 65537 bytes and there is 1 open.
   - BA/PM should word criterion 29 as being about the install check's read.
7. LOW, reading (D1). A changed listed file gives INSTALL_DRIFT plus FILE_UNTRACKED at the same path. That matches the Scope ("unchanged paths listed are ignored") and ADR-0004 item 2 ("An unchanged path is ignored"). ADR-0004's older doctor paragraph (line 53) still says every listed path is ignored.
   - Criterion 4's fixture uses an absent AGENTS.md ("the installed file is missing"), which the ADR does not name.
   - The Architect or BA/PM should confirm both readings. Criterion 21 holds either way.
8. INFO, message class only. An install.json or ledger swapped for a socket after the lstat gives "cannot be read (ENXIO)" instead of the "not a regular file" class.
   - The code is still right: INSTALL_DRIFT naming install.json, or CHAIN_BROKEN with no line.
   - readBookFile keeps ENXIO by plan, because a CAP-067 test pins it (Security pointer J5).

## Deviations D1 to D10
- D1: gap 7.
- D2: gap 6.
- D3: gap 1. It is not just a stub artefact: real file modes trigger it.
- D4: gap 4.
- D5 (the ledger is skipped as untracked) and D6 (`paths` counts write states): fine.
- D7: the hint words are pinned in docs/commands.md. The lock hint, the GIT_FAILED message and hint, the install bound message and `cannot be read (<ERRNO>)` are each present once.
- D8 (BOM kept): fine.
- D9: an empty or repeated approval item is accepted. That is consistent with buildApproval. INFO.
- D10: the snapshot also compares mtime, which is stronger than the criterion asks. Fine.

## Checks that held
- Red first, on a5ee32c src with the 8 new test files: 87 failed and 2 passed. The 2 that passed were the config-read ELOOP/ENOENT case and the size-bound case, as the engineer reported. chain, scan and git-read failed to load.
- The 4 declared CAP-070 edits match criterion 30's widened text:
  - config-race-qe.test.ts:223 (socket) expects REFUSED, with fds 0 and bytes 0.
  - config-race-qe.test.ts:249 (fstat) and :257 (read), and config-race.test.ts:176 (open), each expect CONFIG_INVALID `the config file cannot be read (EIO)`, with titles that no longer say "rethrown".
  - The fstat and read tests keep opens 1 and closes 1. The open test had no counts before and has none now.
  - codes.test.ts and book.test.ts match the plan. No other existing test file changed.
- Symlinks: at `.capdesk`, the ledger, install.json, config.yaml (CONFIG_INVALID not regular plus FILE_MODIFIED), a ledgered parent (`policy`) and an install-listed parent (`kit`). In each case no link target was opened, and no outside path appears in the output.
- FIFOs and sockets: install.json as a FIFO; an install-listed path as a FIFO; config, ledger and `.capdesk/lock` as sockets. Each returned within the timeout with the right code, and nothing was opened.
- Races (an lstat hook renames the entry right after the real lstat):
  - at a ledgered path, a FIFO, a symlink or a socket gives FILE_MODIFIED "not a regular file", reads 0 bytes, and closes every descriptor;
  - the ledger swapped for a FIFO gives CHAIN_BROKEN with no line;
  - the config swapped for a FIFO gives CONFIG_INVALID "not a regular file" plus FILE_MODIFIED;
  - install.json swapped for a symlink gives INSTALL_DRIFT, and no listed path is read.
  - Mutations confirm the race cases test something: removing O_NOFOLLOW, the fstat check or the ENXIO mapping each fails 1 or 2 of them.
- gf-arch37: a ledger line whose `at` holds a lone surrogate gives CHAIN_BROKEN line 3 on book B. A mutation that removes chain.ts's reviver fails this test. A lone surrogate in an install.json key, or in a value that is not a path, gives 1 INSTALL_DRIFT naming install.json, and AGENTS.md is not opened. sha256 never received a string that is not well-formed.
- R3: an EIO from the config open gives exit 2, CONFIG_INVALID `(EIO)` with no field or line, and FILE_MODIFIED `(EIO)`. Opens equal closes. A mode-000 config gives `(EACCES)` the same way.
- Leaks: markers in the config value, install.json keys and values, the link target's path and bytes, and a ledger line's text, plus the book's absolute path, appear in neither text nor JSON output. Every message matches the fixed or ASCII-errno pattern. A control character in a name is escaped (`a\x1b[31mred`).
- Speed: 300 ledgered paths take 1.2 s.

## Coverage
Functions are at 99.68%. The one uncovered function is `doctorCommand.text` (src/cli/commands.ts:138), the clean-run line. It does not matter: criterion 1's text-mode test asserts its exact output, but through the dist bin, where v8 does not measure coverage. One in-process clean `run(["doctor"])` would cover it.

## Test commit
34d46ae adds test/cli/cap008-doctor-qe.test.ts (16 cases, in process, vi.mock on node:fs and model/hash). No src file or existing test changed. The mode-000 case is skipIf(root).

## Gate (Node 26.12.1, Linux, not root, load average 21-26)
- `npm ci` 0, `npm run lint` 0, `npm run typecheck` 0, `npm run build` 0.
- `npx vitest run --coverage`:
  - Run 1: 2604 passed and 1 failed. The failure was a timeout at 5000 ms in test/cli/approval-qe.test.ts, "exactly 1048576 bytes of valid UTF-8 is accepted and stored verbatim" (CAP-012, unrelated). Re-run alone, it passed in 2.6 s. Coverage does not print on a failed run.
  - Run 2: 130 files, 2605/2605 passed, 0 skipped. Coverage printed: statements 98.03%, branches 93.93%, functions 99.68%, lines 98.65%. The lines threshold of 80% holds.
- No guard blocked a gate command. Some compound shell commands were refused by the worktree-isolation guard and were re-run as plain scripts. Nothing was worked around.
