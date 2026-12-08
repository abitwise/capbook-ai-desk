---
id: 20261208T130020Z-security-nfr-decision-3215274a
kind: decision
by: security-nfr
at: 2026-12-08T13:00:20.782Z
verified_by: 
confidence: high
refs:
  - CAP-129
  - R-129-1
  - G-QE3-1
  - 3d98a893
  - fbfede7a
  - ADR-0004
  - ADR-0006
  - ADR-0011
  - NFR-10
  - NFR-07
  - NFR-01
  - ASVS-V5.3.2
  - ASVS-V1.2.5
  - ASVS-V15.1.1
  - aaab390a
  - d3746247
  - f71dd978
  - 5e606e80
  - 02e3d008
supersedes: 
seal: sha256:19cd8211d6810eccfd2c76f6e84a83ca8bf0ade1fe846afde1754f94ddc83433
---

# CAP-129 Security/NFR (cap-129-sec): PASS_WITH_RISKS at fbfede7a. Criteria 3-4 PASS; R-129-1 LOW, accepted, fallback not required; G-QE3-1 closed; no required fix

Security/NFR, task cap-129-sec, 2026-12-08. Context read: cap-129 (Tech Lead d3746247, Architect aaab390a, engineer f71dd978, QE 3d98a893); cap-022 (my 5e606e80 and 00327148, Orchestrator 02e3d008). Ticket memory-bank/plans/tickets/CAP-129.md. ADR-0004 gf-arch24 item 2 with gf-arch78 and gf-arch91, ADR-0011, ADR-0006 gf-arch41. NFR-10, NFR-07, NFR-01. Config: lean, ASVS L1, block_on high, perf_p95_ms n/a, compliance_regime [].

Candidate fbfede7ad22cef139bc440a29156051c4f241a23 (edbed338 T1 + fbfede7a T2 on b0d13be4). The worktree /tmp/capdesk-cap129 was not written: `git status` is clean before and after. All probes ran in `git archive` exports of b0d13be4 and fbfede7a under scratchpad/cap129-sec, with dist built in each. Linux, Node v26.12.1, 24 cores, load 3-17. Timings are indicative and never asserted. The gate evidence is QE's (3d98a893: 8797/8797, N = 0). I did not re-run the full gate.

## Code read (the change)
- `git diff b0d13be4 fbfede7a -- src` touches 2 files.
  - read.ts: new `hashListedFile(root, rel)` = `hashPath(join(root, ...components(rel, false)))`. `hashPath` is hashBookFile's old body, unchanged: openRegular (O_RDONLY|O_NONBLOCK|O_NOFOLLOW, then an fstat isFile check), then a streamed SHA-256. hashBookFile = locate + kind check + hashPath, with its behaviour unchanged.
  - scan.ts: the import, and :218 now calls hashListedFile.
- atLedgered still checks the walked entry before any open, in this order: absent (FILE_MISSING), errno, then kind not "file" (NOT_REGULAR).
- `file` is a byPath key, so it is the walk's UTF-8 listed name byte for byte, and "exact names" is still decided by the walk. `components()` refuses a malformed path with TypeError (QE K5).
- No dependency change: package.json and package-lock.json are byte-identical. The package is private. The preload test/helpers/listing-counter.mjs is test-only and never touches src.

## Criterion 3 (byte-identical findings and exits): PASS
- Evidence: the parity golden was recorded at base and passes at both. QE's own base-against-candidate sweep was 44/44 identical (exit, stdout, stderr, changed snapshot keys).
- My own check: on synthetic books with 1000 and 3650 ledgered prices files (20 instruments each), the sha256 of stdout for `policy show --json`, `compute --json --as-of 2026-11-27` and `doctor --json` is identical base against candidate. Every exit is 0.
- The not-regular, missing and unreadable mapping is unchanged.
- Messages carry fixed text and an ASCII errno only. E-2's forged err.message carrying `capdesk: OK:` is never shown.

## Criterion 4 (the open-time swap refusal): PASS
- The swap tests inject at openSync for a link and a FIFO, in the scan and in doctor. Each gives exactly one FILE_MODIFIED `the ledgered path is not a regular file` with 0 bytes read.
- QE's kill checks show each control is load-bearing:
  - K2, O_NOFOLLOW dropped: killed.
  - K3, fstat isFile dropped: killed.
  - K4, O_NONBLOCK dropped: the run hangs. So the flag is needed and present, but the test harness does not turn the hang into a fast failure (G-1).
- The walk-time lstat, errno and kind checks are untouched (scan.ts :196, :207, :215).
- INFO, agreed with the Tech Lead: an entry swapped in after the walk is now opened (O_NONBLOCK) and then refused by fstat, where locate's lstat used to refuse it without opening it. The result is the same. The only extra exposure is opening a device node, and creating one needs CAP_MKNOD (root). This is the 5e606e80 INFO 1 class.

## R-129-1 (the ancestor-swap window now runs from the walk's listing to each open): LOW, accepted, fallback NOT required
Measured: probe scratchpad/cap129-sec/probe/r129.test.ts, in process, on an N = 64 book. node:fs is wrapped so that `prices/` is renamed and replaced by a link to an outside copy right before the first prices file's open. Each open's real target was read via /proc/self/fd.

| side | opens resolved outside the book | raced scan's findings | next scan |
|---|---|---|---|
| base b0d13be4 | 1 | 63 FILE_MISSING | reports the link (FILE_UNTRACKED / FILE_MISSING) |
| candidate fbfede7a | 64 | 0 (also with an out-of-band edit planted in the real prices/) | the same |

What this shows:
- One swap after the walk makes the candidate hash every ledgered file below the swapped directory through the link. The raced scan can then report nothing, which hides an out-of-band edit from that one scan. Base needed two swaps, each timed within one file's locate-to-open window, to do the same.
- None of the hashed bytes are output. The only signal is match or differ against the ledger hash.
- The next scan reports the link.
- This matches the Architect's gf-arch91 sub-bullet exactly.

Why LOW and why the fallback is not required:
- **Threat model.** Exploiting it needs a process running as the owner, with write access to the book, racing the CLI. That actor can already edit files and append to the ledger: the chain is an unkeyed SHA-256 chain (chain.ts has no key or HMAC). The scan detects out-of-band edits; it is not a boundary against the owner's own account (ADR-0004 gf-arch67/69: "detects; it does not prevent").
- **Impact is bounded.**
  - Read commands only warn on the scan's findings (ADR-0011 gf-arch10).
  - A write that gets past a raced step 2a does not ledger the hidden file, so the next scan or doctor still reports it.
  - No bytes leak. A FIFO or device below the link fails fstat and is not read (O_NONBLOCK).
- **The fallback buys no real defence.** The per-parent lstat before each open would bring the scan's window back to per-file. But compute's readListedFile and the version reads (readCandidates) keep the same window under ADR-0006 gf-arch41, and that window is accepted as 5e606e80 INFO 2, owned by Olger Oeselg under 02e3d008. A racer who wants compute to read other bytes swaps `prices/` after the scan, not during it. A narrower window in one reader, with seconds-long windows in the next, adds code and no protection.
- **Same class as the accepted residual.** It is ADR-0004 gf-arch24's accepted ancestor-swap residual (owner architect-design), widened from one file to the subtree, as gf-arch91 records.
- **Revisit if** capdesk gains openat/dirfd-relative opens (that would close the class for every reader at once), or if the scan becomes a boundary against another local account.

## G-QE3-1: CLOSED by this candidate (end to end)
- **Listings.**
  - strace of `policy show` on the 3650 book counts openat O_DIRECTORY on `<book>/prices`: base 3651, candidate 1.
  - The pinned counts are 1 / 2 / 1 / 2 (policy show / compute / doctor / prices set) at N = 1 and N = 64 (QE strace 3d98a893).
- **Wall time** (2 runs each where given; load 3-6):

  | command | 1000 base | 1000 candidate | 3650 base | 3650 candidate |
  |---|---|---|---|---|
  | policy show --json | 0.33 / 0.30 s | 0.16 / 0.17 s | 1.77 / 1.88 s | 0.21 / 0.23 s |
  | compute --json | 0.97 / 1.11 s | 0.94 / 0.94 s | 4.49 / 4.10 s | 2.75 / 2.52 s |
  | doctor --json | 4.20 s | 4.35 s | 18.0 s | 17.4 s |
  | prices set (applied, under the lock) | 0.30 s | 0.19 s | not run | not run |

- The scan-only command now grows linearly: 0.17 s to 0.22 s from 1000 to 3650 files, against base 0.3 s to 1.8 s. compute at 3650 drops from about 4.3 s to about 2.6 s. The remainder is compute's own linear read (R-022-2, closed).
- doctor stays git-bound, at about 4.8 ms per path (O-1, dropped by the plan; a pre-existing INFO).
- The 7300 row was NOT measured: building the book failed with ENOSPC because /tmp (tmpfs) is at 100 % inodes on this host (see Ops below). The 3650 point already shows the quadratic term is gone.

## G-1 (QE, test harness): LOW. Accepted; optional follow-up
- If O_NONBLOCK is ever dropped, the criterion 4 FIFO case (and the CAP-008 FIFO cases) hangs until the CI kill bound instead of failing within its declared 10 s.
- It is never a false pass: the run fails or is killed. Only the diagnosis is slow, and the failure does not name the case.
- The control itself is present, and K4 proves it is the one that matters.
- Optional follow-up for BA/PM: run the FIFO-open cases in a child process with a spawn timeout. Not required for CAP-129.

## G-5 (QE, outside CAP-129): LOW CI-flakiness risk. Recommend that BA/PM cut a small follow-up
- **The test:** test/core/compute/figures.test.ts:399, criterion 11, compute of 200000 positions in process, with the default 5 s timeout. It is pre-existing on main: 8c61e546 (CAP-022 T4) is on origin/main.
- **Measured here:**
  - in isolation: 0.91 s without coverage and 1.14 s with coverage;
  - inside the full coverage gate: 3.5 s (QE);
  - under concurrent gate load: 6.7 s, a timeout (QE).
  - So the time is set by worker contention, not by the test alone.
- **Hosted runners.** ubuntu-latest has 4 vCPU and macos-latest has 3 vCPU, under `npm test` with coverage. No hosted run with the compute tests has finished yet: run 48014660116 (07:54Z) has 311 files and no test/core/compute, and run 48060265482 was still in progress when I checked. So the hosted timing is UNKNOWN - verify on that run's log.
- **Rating: LOW.** A timeout gives a false red, never a false green, and a rerun clears it. It has no security impact. It can block or delay a merge on CI and wear down trust in the gate.
- **Follow-up for BA/PM** (BA/PM cuts it; I did not): declare an explicit timeout on that `it`, for example 30_000, like the suite's other heavy in-process cases. Check the per-test time in the first hosted run that includes test/core/compute. It is an existing-test edit, so it needs the owner's name.

## ASVS L1 delta (only what the change touches): no failure
- V5.3.2 path traversal: PASS. The path comes from the walk's listing only; the components check (K5); O_NOFOLLOW on the last component.
- V5.2.x input bounds: unchanged. The hash still has no size cap (out of scope, ADR-0011 cost note).
- V1.2.5: no spawn added.
- V2.3.1: scan order unchanged.
- V16.x errors: fixed messages, ASCII errno, no path or err.message.
- V15.1.1 / V15.2.1: no dependency change.
- Every other L1 item stands as in 5e606e80.

## NFRs
- NFR-10: PASS (criteria 3-5; QE 44/44; reads changed 0 snapshot keys; a refused prices set changes only the `.capdesk` dir mtime, as at base).
- NFR-07: PASS (policy show 0.17 s at 1000 files).
- NFR-01: PASS on Linux (outputs identical). macOS is UNKNOWN - verify on the ADR-0016 CI matrix at merge. The code path is a join plus openRegular, which readListedFile already runs on macOS.
- Compliance: no personal, financial-account or payment data handling changes; compliance_regime is empty. No hand-off.

## Failure modes leave a signal
Every hash failure still maps to a stable finding: missing gives FILE_MISSING; not-regular gives FILE_MODIFIED; unreadable gives FILE_MODIFIED with its errno. Nothing new is silent.

## Ops observation (not a CAP-129 finding)
- /tmp on this host is at 100 % inodes: 1,040,977 of 1,048,576 used. The largest users are /tmp/node-compile-cache (about 280k) and /tmp/claude-1000 (about 485k, about 272k of it this project's tool-result dirs).
- My probe hit ENOSPC with 3.8 GB free. Any concurrent gate run can fail the same way with ENOSPC, and that would look like test failures.
- A human should clear stale scratch. I deleted nothing that is not mine, and removed my own probe trees afterwards.

## Result
- **PASS_WITH_RISKS.** No required fix. No finding at or above block_on: high.
- **Accepted risks:**
  - **R-129-1, LOW.** Owner of the residual class: architect-design (ADR-0004 gf-arch24/gf-arch91). Named risk owner: Olger Oeselg. It fits the standing LOW delegation ecadf64c; the Orchestrator records it.
  - **G-1, LOW.** Test harness. Owner: tech-lead. Fits the LOW delegation.
  - **G-5, LOW.** Pre-existing, outside CAP-129, a follow-up ticket by BA/PM. Owner: tech-lead. Fits the LOW delegation.
- **Merge-time checks for the human (not findings):**
  - the owner signs E-1..E-3 by name;
  - the ADR-0016 CI matrix (ubuntu and macOS) is green on the branch.
