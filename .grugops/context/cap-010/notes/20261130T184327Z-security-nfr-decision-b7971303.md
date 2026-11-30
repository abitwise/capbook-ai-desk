---
id: 20261130T184327Z-security-nfr-decision-b7971303
kind: decision
by: security-nfr
at: 2026-11-30T18:43:27.188Z
verified_by: 
confidence: high
refs:
  - CAP-010
  - CAP-094
  - CAP-103
  - ADR-0006
supersedes: 
seal: sha256:3ad6f8343e7e28d5bf47271172c71c479b7c80dc46b4ececc2a7005bbfeca73b
---

Security/NFR cap-010-sec3 on CAP-010, the rework round. Branch grugops/ticket-to-pr-CAP-010 at 6892f04, reviewed read-only. I read the ticket, the Tech Lead rework plan 9f44fe04, engineer notes 3d30e708, 368b0ceb and 248644d9, QE note 9174293d, CAP-094 Security note 4948babd (C3), ADR-0001 rows P4, P4b and "Heavy-child test harness" (gf-arch72), ADR-0006, and the CAP-103 and CAP-104 tickets. The probes ran in one detached scratch worktree (Node 26.12.1, Linux, yaml 2.9.1, load 3 to 16), which is now removed. I edited no board, ticket, ADR or branch, and moved no ref.

## Result: PASS_WITH_RISKS
CAP-010 may move to Ready for UAT. Its merge stays gated on CAP-103 (M1). Head 6892f04 has no code defect, and its own gate is green (5493/5493, Orchestrator). The two required fixes, F1 and F2, appear only when the branch is merged forward onto local main 898d3c3 and then onto CAP-103. Both are test or wiring lines, and both are due in that merge-forward commit, before the merge.

## Trial merge: 6892f04 into a scratch copy of local main 898d3c3
- `git merge-tree` and a real `--no-commit` merge on a detached scratch HEAD: **no text conflict**. The merge base is 3b1fe93. CAP-094's merged head in batch 27 is 8333e22, which is already in 6892f04.
- Built and typechecked: exit 0. eslint on src and the CAP-010 tests: exit 0.
- Light suite (242 files; the 7 heavy files of main and policy-heap left out): 6578 passed, **1 failed**. That failure is a semantic conflict with CAP-097, F1 below.
- policy-heap.test.ts (criterion 26) on the trial: 2/2 passed, 38 s.
- Then CAP-103 ce32f65 on top (Parts A and B, B-3 still pending): one text conflict, `vitest.config.ts`. It is CAP-103's own conflict with CAP-099's reporters and globalSetup, the same one CAP-103's note 461ddf4e records, not CAP-010's. Resolved in scratch by keeping both sides. Results:
  - CAP-010 light tests: 2 failed, F1 and F2;
  - policy-heap: 2/2 passed, 16.6 s. So criterion 26 holds under Part B too: the 6 MiB head shows, and the costliest 1 MiB input (raw U+007F id) is stored. T5a's P4 check does not refuse it.

## M1: merge after CAP-103, and nothing else (confirmed by measurement)
The 1 MiB stray-`]` shape, `("]"x79 + "\n") x 13107` at 1048560 bytes. Each case ran in one child at a time, under `--max-old-space-size=1536`, with a SIGKILL timer of 20 to 30 s and VmHWM polled. On the trial tree **without CAP-103**, every CAP-010 entry point aborts on heap. Each gives SIGABRT and "heap out of memory", with no JSON result, no timer kill and a VmHWM of about 1625 MiB:

| Entry point | Reader | Abort time |
|---|---|---|
| `policy validate <file>` | check.ts:178 | 10.6 s |
| `policy set <file> --dry-run` | check.ts:178 | 10.4 s |
| `policy set <file> --approval x` | check.ts:178, under the writer lock | 9.8 s |
| `policy show` on a self-named head | schema.ts:378 | 9.7 s |
| `policy validate <valid file>` with the shape as `instruments.yaml` | master.ts:92 | 10.1 s |

The book stays byte-unchanged in every case. The apply leaves `.capdesk/lock` behind. The next writer on the same host breaks it with LOCK_BROKEN, and `policy show` then reports POLICY_HEAD_NONE.

**With CAP-103 ce32f65 merged**, the same 5 cases each exit 2 with one refusal in 0.27 to 0.30 s at about 91 MiB:
- YAML_MALFORMED at line 1 for the input file;
- FILE_MODIFIED for the head and for the master.

The other 1 MiB inputs through the input reader all exit 2 with one error:

| Shape | Time | Peak (VmHWM) |
|---|---|---|
| One line of `]` | 0.26 s | 91 MiB |
| QE's quadratic one-line tag flow list (killed at 10 s at the base) | 1.16 s | 389 MiB |
| Alias flow list | 1.41 s | 544 MiB |
| Blank-line block scalar | 0.40 s | 275 MiB |
| Under-indented double-quoted scalar | 1.41 s | 337 MiB |
| `- [a` lines | 1.65 s | 468 MiB |
| `- !a a` lines | 1.01 s | 277 MiB |

Every other merge prerequisite is already on local main 898d3c3: CAP-075, 093, 094, 082, 066, 067, 012, 072, 057 and 009. These are not merge prerequisites:
- CAP-104: its deadline is M0 close, see R-010-3;
- CAP-084: T6 is conditional and done;
- CAP-105 and CAP-106: CAP-106 measured CAP-010's lint clean, and CAP-105 changes doctor hints only, which F1 makes CAP-010 independent of.

So CAP-010 merges after CAP-103 and waits for nothing else. Evidence due at the merge: if CAP-103's head moves after ce32f65, re-run the five-entry-point stray-`]` probe on the merged result. The probe script is scratchpad sec010r-probe.mjs. Each case must exit 2 with one error. CAP-103's own vitest.config.ts conflict with main is CAP-103's to resolve.

## Required fixes (due in the merge-forward commit, before the merge)
- **F1 LOW (test only; it turns the gate red, so the merge cannot happen without it).** The row "apply, the file not in the ledger: step 2a refuses it with FILE_UNTRACKED..." is in test/core/policy/commands.test.ts:116-145, added in f1fadf5. It pins two literals: the scan's FILE_UNTRACKED hint and the OUT_OF_BAND_PENDING hint. CAP-097, now on 898d3c3, changed both, so the row fails after merging local main. This was measured: received hint "the core manages this location and ledger adopt cannot record a new file here: move it out of the book, then run the command again". The fix: derive `errors` from `doctor(root)`'s finding with the out-of-band-read `modified()` pattern, and `warnings` from the imported OUT_OF_BAND_PENDING. That is the T3 rule of plan 9f44fe04. The assertion stays exact deep-equality, nothing is loosened, and the code, file, message and data stay pinned. The row was never on main, so this is a Tech Lead move, not an owner-signed line (the same ground as the Orchestrator's ruling (b)). Owner: Software Engineer, at the merge-forward.
- **F2 LOW (wiring; it turns the gate red after CAP-103).** test/cli/policy-heap.test.ts spawns children with `--max-old-space-size=1536`. CAP-103's guard, test/build/heavy-files.test.ts, fails until that file is on `HEAVY_TEST_FILES`, measured on the trial. ADR-0001 gf-arch72 rule (1) already says "CAP-010's `policy-heap` joins when it lands". So yes, T5d's file goes on the heavy list. CAP-010 merges second, so its merge-forward adds the one line. It is project wiring, not an assertion (gf-arch72 ruling), and it needs no owner sign-off. Record the file, test and skip counts before and after. It is the only CAP-010 file with a heap cap of 1536 MiB or more; the trial grep checked every added or changed test file. Owner: Software Engineer, at the merge-forward.

## T5d's 120 s kill timer
Consistent with ADR-0001 gf-arch72 rule (4): 120 s is exactly the rule's value.
- Test 1 runs 2 children, so 240 s of timers plus the fixture build, against a declared 300 s. Test 2 runs 1 child against a declared 300 s. Both test timeouts are above their children's timers plus the parent's work.
- maxRSS and wall time are recorded, never asserted.
- A heap abort is still caught: it comes as SIGABRT within seconds, and `record` turns any non-zero child exit into a failed exit assertion.
- QE's loaded figure was show 14.3 s. My trial runs were 16.6 s and 38 s for the whole file.
- Not measured: Node 24.11 and macOS (R-010-5).

## Policy set through the guarded writer
- Order, read in writer.ts `onLocked`:
  - notABook, profile, lock;
  - step 2a, the scan, which refuses any blocking finding with OUT_OF_BAND_PENDING;
  - config;
  - group 4, the approval, which always runs for `policy set`, because the handler always passes `ctx.approval`, even with no input (R-a);
  - then `plan()` under the lock.
- The lock is released in `finally`, including on the self-read INTERNAL_ERROR throw.
- The approval item id is the SHA-256 of the change set's `policy.yaml`, so it is bound to the written bytes, including on a head move back to a stored id.
- NO_CHANGE writes nothing, and the approval text is recorded nowhere. buildApproval runs only in writeBuilt.
- Paths written: `policy.yaml`, `.capdesk/state.yaml` and `policy/<NNNN>-<id16>.yaml`. NNNN comes from nextNumber, and an unlistable `policy/` refuses (T2, S80-1). id16 is hex. No caller-controlled path segment, so NFR-14 holds.
- **A2-apply ruling: honest. I agree with QE.** The assertion is byte-identical. Ledgering the broken file with recordHandEdit models the real way to reach A2 on an apply: the ledger is an unkeyed hash chain, so anyone with write access can append a chained entry. The engineer's A2-guard mutant fails both A2 rows. The step-2a row pins the precedence, subject to F1.
- Readonly: `policy set --dry-run` is allowed, and the apply is PROFILE_DENIED. QE pinned this (G2).
- Out-of-band edits during a command (a process that does not take the lock):
  - a master changed after step 2a affects only that run's validation;
  - a changed same-id16 file is refused by A2 (fail closed);
  - the next command's scan flags either one.
  See R-010-2.

## Quoting and ANSI in stderr (T6), and NFR-14 leakage: PASS
- Every parseBook reason is fixed text. The P4 messages are fixed ASCII, with no count or file text.
- An unknown key in `field` is cut to 64 code points (schema.ts cutKey).
- `read.errno` comes from a fixed set.
- I spot-checked a `<file>` name holding ESC[31m, LF plus `capdesk: OK`, and U+202E in text mode. It reaches stderr only as `\x1b`, `\x0a` and `\u{202e}`, with no raw control byte.
- SLEEVE_IN_USE pairs use quoteValue (the gf-arch51 quoted form). QE checked it injective on 50000 pairs, and cap010-qe3.test.ts pins the hostile cases. They pass on the trial merge.
- There is no new egress, no `node:` import or host global in src/core/policy or src/core/instruments, and no yaml import outside yaml.ts. All three readers go through parseBook only.

## Risks (ratings and owners)
- **R-010-1 MEDIUM (availability)**: at local main 898d3c3, a 1 MiB policy input, a stored head or a master aborts the command on heap with no JSON result (measured above). The book is unchanged; the apply leaves a stale lock that the next writer breaks. This is R-094-2 made concrete. Mitigation: M1, the merge gate on CAP-103, which fixes all 5 entry points as measured. Owners:
  - the Orchestrator holds the merge order;
  - the owner holds the rating (CAP-094 C4).
  Not accepted for a merge before CAP-103.
- **R-010-2 LOW**: a non-locking process can change the master or a same-id16 candidate between step 2a and plan(). The outcome is a wrong validation verdict for that run, or an A2 refusal. It never writes unrecorded bytes. This is the accepted ADR-0011 pattern. Owner: Architect.
- **R-010-3 LOW**: the commit-after-rename gap, CAP-104, not on main. A policy set's commit can hold bytes the ledger does not record. The ledger entry and approval item stay bound to the written bytes, and doctor detects the difference. Owner: Tech Lead of CAP-104, deadline M0 close. Not a CAP-010 merge prerequisite.
- **R-010-4 LOW**: parse CPU at 1 MiB is unbounded by any NFR (G2). With CAP-103 the worst measured case is 1.65 s. Owner: Architect.
- **R-010-5 UNKNOWN - verify**: criterion 26 and the 120 s timer on Node 24.11 and macOS. Owner: whoever runs the CI matrix on the merge.
- **INFO**: a SLEEVE_IN_USE sleeve value from `instruments.yaml` has no length bound, so the output size follows the master, which P4 bounds. The value is escaped. Owner: the Tech Lead of CAP-011 (master writer). No action now.

## NFRs reviewed
NFR-10 (stable codes, the book unchanged on every refusal), NFR-14 (pass), NFR-15 (criterion 26 holds at 898d3c3 and with CAP-103; G1 at 1 MiB closes only with CAP-103, M1), NFR-01 (cap order, QE). Compliance Officer: not needed. `compliance_regime` is empty, the policy holds allocation targets only (no holdings, accounts or amounts), and there is no new egress.

## ASVS L1 checklist (relevant items)
- V1.5.1, restrictive parser: pass, with fixed options, no tags, aliases or merge keys, and P4.
- V2.2.1 and V2.2.2, validation in the trusted layer: pass, with zod strict and unknown keys refused at every level.
- V2.4.1 (L2), resource exhaustion: partial at 898d3c3; closed for 1 MiB inputs by CAP-103 (M1).
- Output encoding and injection in text output: pass.
- Gated write, approval and readonly: pass.
- Errors: fixed messages, and failure modes each leave a stable code.
- HTTP, session, cookie and database items: not applicable.

## Safety
- Every command ran under `timeout 300`, with node at `--max-old-space-size=4096`.
- Every parse ran in one child at a time, under 1536 MiB with a SIGKILL timer.
- No Node.toString() was called.
- No background process was started.
- The scratch worktree and the book directories are removed.
