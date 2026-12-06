---
id: 20261129T171420Z-security-nfr-decision-6a8f404e
kind: decision
by: security-nfr
at: 2026-11-29T17:14:20.650Z
verified_by: 
confidence: high
refs:
  - CAP-070
  - CAP-066
  - NFR-14
supersedes: 
seal: sha256:01861d1e47a3ba077d2e9bbdcc5b2543893e8ed195bf762ec5c0333fc63fc79f
---

Security/NFR short re-check of CAP-070 against R-066-2 (subtask cap-070-sec), 2026-11-29. Result: PASS_WITH_RISKS. No required fix. R-066-2 is closed for the config.yaml open. Three items go to the owner: one LOW and two INFO. The per-component residual stays on CAP-008/009 as already recorded. CAP-070 can move In Security/NFR -> Ready for UAT.

Reviewed: grugops/ticket-to-pr-CAP-070 at head 82c1d2b, which is a35af3c (the fix) plus one QE commit that only adds tests, on local main 28face5. The src diff is src/core/book/config.ts only (+26/-2). Sources: CAP-070.md (3 criteria, Scope, Out of scope); the Tech Lead plan e6862c54; the engineer note a1b934a7; the Orchestrator re-check a62192f9; QE PASS 194af5ae; CAP-066 Security note 7e1df2f6 section 5; ADR-0004 gf-arch24 item 2 "Opening a file". Config: lean, asvs_level L1, block_on high, compliance_regime empty.

## Probe (re-run of the R-066-2 swap)
I made a detached scratchpad worktree at 82c1d2b and ran npm ci and the build. I also built a base dist from 28face5:src/core/book/config.ts for comparison. Each case runs in its own child process with the real node:fs and no vitest mock. fs.lstatSync is wrapped so that it makes the real call and then swaps the path once, and syncBuiltinESMExports() runs before the built config.js is imported. The child has an 8 s SIGKILL timeout, and it counts fds through /proc/self/fd before and after the call. The book comes from initBook in a temp dir, and the fixtures are synthetic. Scripts: scratchpad sec70-probe.mjs and sec70-static.mjs (not committed). The worktree was removed afterwards. I also ran the 5 config test files (config-race, config-race-qe, config, config-bounds, config-bounds-qe): 82/82 passed. The full gate was already run by the Orchestrator (1886/1886) and QE (1897/1897), and I did not repeat it. Linux, Node 26.12.1.

Results, branch 82c1d2b vs base 28face5:
- Symlink to an outside file, absolute and relative. Branch: 1 problem `the config file is not a regular file`, the secret absent, 0 ms, fdLeak 0, the outside file unchanged. Base: `field: secret_from_outside_the_book`.
- Dangling symlink. Branch: not a regular file. Base: `missing`.
- Symlink to /dev/zero. Branch: not a regular file (ELOOP, so the file is never opened). Base: the size refusal.
- Symlink to an outside directory, and an in-book directory. Branch: not a regular file, fdLeak 0. Base: throws EISDIR.
- FIFO, and a symlink to a FIFO. Branch: not a regular file in 0 ms, fdLeak 0. Base: hung and killed at 8 s.
- Unix socket. Throws ENXIO on both, with fdLeak 0 and 0 bytes read (gap 1).
- Hard link to an outside file. The secret key comes out on both (gap 2).
- Another regular file. It is read on both (gap 2).
- Deleted after the lstat. `missing` on both. This confirms QE's ruling on the Orchestrator's probe.

## R-066-2: CLOSED (final component)
All three measured cases of R-066-2 are refused on the branch and fail on the base: the symlink to an outside file, the FIFO hang and the device behind a symlink. Each is refused with the existing CONFIG_INVALID problem and no line or field. 0 outside keys appear in any problem, every case returns in under 5 s (0 ms measured), and the fd is closed on every path. The code matches ADR-0004 gf-arch24 item 2: the open uses O_RDONLY|O_NONBLOCK|O_NOFOLLOW and is followed by fstat isFile before any read, inside the try/finally that closes the fd. The open has no write flag. O_NONBLOCK has no effect on reads of a regular file. The 65536-byte bound, the cut and the cap are unchanged.
- I confirm BA/PM's choice to reuse `the config file is not a regular file` for the ELOOP and fstat refusals. ADR-0004 says a swapped entry "is treated as not regular", and the message echoes nothing from the file.
- NFR-14 passes for config.yaml with the R-066-2 residual removed, apart from the per-component part below. The availability target is met: 0 hangs on a swapped FIFO, which the base fails.
- Residual, unchanged and not new: the per-component lstat. O_NOFOLLOW protects only the final component, so a swap of `.capdesk` itself for a symlink after the gate still resolves through it. This stays where the CAP-066 deadline and CAP-070 Out of scope put it: CAP-008/009, which must open config.yaml with lstat on each component when it moves the read onto readBookFile. K4 stands as recorded. The Orchestrator may mark R-066-2 closed once CAP-070 merges to main, with that residual noted on CAP-008/009.

## QE gap 1: socket swap gives ENXIO, rethrown as INTERNAL_ERROR. LOW. Acceptable as it is for CAP-070, mapped by CAP-008.
- What I measured: open(2) on a socket fails with ENXIO on Linux before any fd exists. There is no read, no hang, no fd and no outside byte. The CLI gives INTERNAL_ERROR, exit 1, with the errno message and the stack. The message names only the owner's own book path. The outcome fails closed, and the only harm is a misleading error class: a bug report instead of a CONFIG_INVALID refusal. Reaching it needs a socket created inside .capdesk during the run, which takes the same local write access as R-066-2. A git pull cannot create a socket, and a socket that is already there at lstat time gets `not a regular file`.
- It matches the ticket's letter: other errnos are rethrown. ADR-0004's wording that a swapped entry "is treated as not regular" does cover it in spirit, though.
- Ruling: no CAP-070 fix. Home: CAP-008. When CAP-008 moves the config read onto readBookFile, that open should map ENXIO (Linux) and EOPNOTSUPP (macOS, per open(2); not run here, UNKNOWN - verify) to "not regular", as ADR-0004 gives it for every book read. When CAP-008 does that, it changes the QE test that pins the rethrow (config-race-qe.test.ts, around line 224). Deadline: the CAP-008 config-read move or the M0 release, whichever comes first. That is the same deadline as the residual above, so no new ticket is needed.
- Proposed risk owner: the owner (Olger Oeselg). LOW, so the Orchestrator may apply the delegation.

## QE gap 2: a swap to another regular file or a hard link passes fstat (no dev/ino compare). INFO. No deadline, no home needed.
- Measured: a hard link to an outside file gives `field: secret_from_outside_the_book` when it is swapped in after the lstat. sec70-static.mjs shows that a hard link already in place, with no race at all, gives the same result (nlink 2). So a dev/ino compare between the lstat and the fstat would not close this. It would catch only a regular-file swap inside the race window, and anyone who can make that swap can simply write the content into config.yaml. A hard link is a regular file to both lstat and fstat.
- The precondition is write access to .capdesk, which is the owner's account or a compromised one. git never checks out a hard link. fs.protected_hardlinks is 1 on this host, so another user cannot link a file they cannot read and write. What leaks is bounded by CAP-066: only key names appear, cut to 64 code points, at most 200 of them, values are never echoed, and the output goes to the owner's own stderr. A dev/ino compare would add a control that the risk does not warrant, so I recommend no change. An nlink > 1 refusal is the only control that would catch a hard link. It is not recommended now. CAP-008/009 may weigh it while they do the per-component work, but that is optional, not a condition.
- Accept as INFO. Risk owner: the owner (Olger Oeselg), under the delegation.

## QE gap 3: macOS. INFO. Not a blocker.
- The product behaviour is POSIX on both CI legs. macOS open(2) fails with ELOOP for O_NOFOLLOW on a final-component symlink, and O_RDONLY|O_NONBLOCK on a FIFO with no writer returns at once. ledger.ts already uses O_NOFOLLOW on both legs. The QE socket test accepts ENXIO or EOPNOTSUPP. syncBuiltinESMExports is not platform code. All of this is UNKNOWN - verify until the macOS legs run.
- Home: the first CI run on a pushed main that holds CAP-070 (the owner pushes). If a macOS leg fails on either race test, CAP-070 reopens. Deadline: before the M0 release, the same as R-066-2's.
- Accept as INFO. Risk owner: the owner (Olger Oeselg), under the delegation.

## Anything new
- No new exposure. loadConfig has the same signature, the same callers (bookGate main.ts:183 and writer.ts:235), and the same path built from a constant under the CLI root. It adds no export, message or error code.
- Windows (INFO, already noted by the Tech Lead): there fs.constants.O_NOFOLLOW and O_NONBLOCK are undefined and OR to 0, so the fix silently drops to a plain O_RDONLY, and fstat still refuses a non-regular file. Windows is not in the matrix. If a Windows leg is ever added, it needs its own review of this open. No action now.
- Nothing at MEDIUM or above, and nothing reaches block_on high.

## Required fixes
None.

## Risks for the owner (the Orchestrator applies the delegation, all below MEDIUM)
- QE gap 1, LOW: a socket swapped in after the lstat gives INTERNAL_ERROR instead of `not a regular file`. It fails closed. Home: CAP-008, which maps ENXIO/EOPNOTSUPP when it moves the read. Deadline: the CAP-008 config-read move or M0.
- QE gap 2, INFO: a regular-file or hard-link swap is read. A dev/ino compare would not close it, so no control is recommended. No deadline.
- QE gap 3, INFO: macOS is unverified until CI runs. Home: the first CI run on a pushed main with CAP-070. Deadline: M0.
- Carried, not new: the R-066-2 per-component lstat residual, LOW, which stays on CAP-008/009 under the existing CAP-066 deadline.

## NFRs and checklist
- NFR-14 passes for config.yaml: link refused at lstat and at open, non-regular refused at lstat and at fstat, oversized refused, 0 outside keys after a swap. Availability: 0 hangs on a swapped FIFO, under 5 s.
- ASVS L1 V5.2.1 (file size, CAP-066 bound unchanged) passes. V5.3.2 (path from a constant under the CLI root) passes and is unchanged. compliance_regime is empty, and config.yaml holds no personal or financial data, so there is no Compliance Officer hand-off.

## Next
The Orchestrator records gap 1 (LOW), gap 2 (INFO) and gap 3 (INFO) under the owner's delegation, with the homes and deadlines above. It adds the ENXIO/EOPNOTSUPP mapping next to the per-component lstat as a condition on CAP-008, and moves CAP-070 In Security/NFR -> Ready for UAT. R-066-2 is marked closed when CAP-070 merges to main. I edited no board, ticket, queue or code, and committed nothing.
