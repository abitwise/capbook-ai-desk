---
id: 20261213T171119Z-security-nfr-decision-fc850568
kind: decision
by: security-nfr
at: 2026-12-13T17:11:19.230Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - CAP-025
  - CAP-026
  - CAP-068
  - CAP-072
  - NFR-10
  - NFR-15
  - ADR-0030
  - 20261213T170500Z-orchestrator-decision-dd5b827b
  - 20261213T171113Z-security-nfr-observation-24c726ec
  - 20261213T170313Z-qe-e2e-claim-7f421c75
  - 20261213T170319Z-qe-e2e-decision-bdf74e61
  - memory-bank/plans/tickets/CAP-024.md
  - memory-bank/plans/board.md
supersedes: 
seal: sha256:8e9f020b4ea6980c05e0c3b24bf7c83544c6862d4c8d24e3ddfe44d2722ba7c4
---

# Security/NFR: CAP-024 rulings. Gap 1 accepted (not fixed now) under condition S24-1. Gaps 2 and 3 become CAP-025/CAP-026 merge conditions. No NFR-15 measurement before merge. In Security/NFR to Ready for UAT (cap024-sec)

Ask: Orchestrator 20261213T170500Z-orchestrator-decision-dd5b827b. Result and risks are in this task's result observation, and probes in its evidence observation. **Result: PASS_WITH_RISKS. No required fix.**

## 1. QE gap 1 (lone-surrogate `--harness`): accepted risk now, not a required fix in CAP-024
- Why not now: P2 shows a real Linux argv cannot carry the surrogate (it decodes to U+FFFD and round-trips). There is no library export. In CAP-024 a stuck run blocks only itself. Fixing it now would cost an engineer round, a QE delta and a Security re-check for zero reachable cases.
- Why it cannot wait past CAP-025 or CAP-026: CAP-025's one-open-run rule turns one stuck run into a block on every `run start`, and CAP-026 gives `addToRun` real callers (gap 2). That matches the CAP-072 M4 reasoning: the ticket that widens the impact carries the fix.
- **Condition S24-1 (binds whichever of CAP-025 and CAP-026 merges first; fix owner: that ticket's Tech Lead; the Orchestrator enforces at dispatch):**
  - The manifest writer must not write a manifest its own reader would refuse. Check before the first byte, in the shared `checkedWrite` path. At least: the built manifest passes the reader's strict schema, `run` matches `RUN_ID`, and every string is well-formed (`isWellFormed`).
  - A full self-parse of the built text is also acceptable (the `storeScopedVersion` pattern), but it adds a parse peak on a manifest near 16 MiB, so the Tech Lead weighs it against NFR-15.
  - One check closes gap 1, gap 2 and the library `workflow` case (P3). A refusal writes nothing (NFR-10).
  - For a usage-level answer, `run start` step 1 also refuses a `--harness` that is not well-formed: `FLAG_VALUE_INVALID`, `field: harness`, a fixed message with no argv text. Precedent: `--approval`, `the approval holds an unpaired surrogate`.
  - Tests: a lone surrogate in `--harness` through `run()`, and an out-of-schema addition. Each leaves the book byte-identical, and the next `run status` still reads.

## 2. QE gap 2 (`addToRun` writes an entry outside the schema)
LOW and latent in CAP-024 (no caller). Covered by S24-1. CAP-026's own callers may still validate their inputs for better error messages. The writer-side check is the floor.

## 3. QE gap 3 (`run finish` on a finished run exits 0 and rewrites `finished_at`)
LOW in CAP-024.

**Condition S24-2** (binds CAP-025; fix owner: CAP-025's Tech Lead; uses CAP-026's `RUN_NOT_OPEN` and the shared open-run check):
- `run finish` refuses a run whose status is not `open` with `RUN_NOT_OPEN`, the book unchanged.
- It is tested on a finished, a failed and an abandoned run.
- Why: CAP-025 adds `run abandon` and the `failed` outcome. Without this check, `run finish` would turn an abandoned run into `finished` or `failed`. That is an ASVS V2.3.1 (L1) step-order failure, high by default, and it would block CAP-025 at its gate.
- Neither CAP-025 nor CAP-026 states this today.

**For the BA/PM:** fold S24-1 and S24-2 into the CAP-025 and CAP-026 Board notes at their next Ready check.

## 4. NFR-15: no measurement required before merge (R-024-3, owner Tech Lead)
- The target is "completes under 1536 MiB", verified by exit code, with maxRSS recorded and not asserted. It held 3 of 3 times.
- RSS above 1536 is not a heap breach: it includes new space, code space and external buffers.
- The drop points are as planned (code read).
- The band is within the owner-approved gf-arch44 P3 range that CAP-022 Security applied to `compute`, which reads a superset of these files.
- Optional and non-blocking, the Tech Lead's call: one `--trace-gc` run of the c19 child when the suite lock is free (for example in the integration batch) would put a number on old-space headroom. My attempt was lock-blocked.

## 5. Compliance Officer hand-off (role stop rule: financial data)
- `run start` reads the owner's policy, positions and prices.
- It stores only version ids, a sha256 selection id, the harness string and timestamps in a ledgered manifest in the private book.
- It adds no new data category, recipient, network call or telemetry.
- Recommended route, as in the CAP-022 precedent (Orchestrator d21d5905): the Orchestrator records that CAP-015 Compliance C5, placed in CAP-068, covers it, or routes a short Compliance check. I do not settle it here.
- The ticket moves on Security/NFR grounds, as in CAP-022.

## 6. Board
- CAP-024 moves In Security/NFR to Ready for UAT on `grugops/planning` (ticket and board only, explicit pathspecs). The board was re-read first: Ready for UAT goes from 1/4 to 2/4.
- Before merge, still open and not mine:
  - the owner's name on E-1..E-3, and on R-024-1 and R-024-2 (or the Orchestrator records them under delegation);
  - the integration batch's gate runs (QE gap 6: full suite, coverage at 39b243cc, heavy file);
  - hosted CI per-child wall times and maxRSS;
  - the compliance route above;
  - the CAP-136 merge-order condition (1606978b).
- Nothing merged, pushed or deployed.
