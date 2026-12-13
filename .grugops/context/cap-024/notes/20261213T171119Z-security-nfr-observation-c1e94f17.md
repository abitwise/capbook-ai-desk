---
id: 20261213T171119Z-security-nfr-observation-c1e94f17
kind: observation
by: security-nfr
at: 2026-12-13T17:11:19.185Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - EPIC-001
  - FEAT-005
  - FR-05
  - NFR-03
  - NFR-04
  - NFR-10
  - NFR-14
  - NFR-15
  - ADR-0030
  - ADR-0001
  - ADR-0006
  - CAP-025
  - CAP-026
  - cd26d704
  - 39b243cc
  - 20261213T171113Z-security-nfr-observation-24c726ec
  - 20261213T170319Z-qe-e2e-decision-bdf74e61
  - 20261213T165136Z-tech-lead-decision-f3937f49
  - memory-bank/plans/tickets/CAP-024.md
supersedes: 
seal: sha256:8cc3b0fb59ebf771b84dc1b5854f475314eb803322b31137900bd290cd098f72
---

# Security/NFR: CAP-024 result PASS_WITH_RISKS at cd26d704 (QE 39b243cc). NFR-10 PASS, NFR-14 PASS, NFR-15 PASS, ADR-0030 d7 PASS. No required fix. 3 LOW accepted risks (cap024-sec)

Config: `asvs_level` L1, `block_on` high, `compliance_regime` []. Evidence: the probe note from this task (P1 to P7), plus the engineer notes 6d1abcfa and bcaffbe9, QE 23e7edf1, d0a78425, 7f421c75 and bdf74e61, and the Tech Lead ruling f3937f49. The ticket's `## Scope` and `## NFRs touched` are authoritative.

## NFRs reviewed
- **NFR-10: PASS.** Every refusal in criteria 4, 14 to 18 and 20 to 23 is the sole error, exit 2, with the book byte-identical, by test (snapshot covers files, HEAD and commits). QE adds near-miss ids, readonly and step-2a-first cases. Probe P7 shows 4 hostile ids leaving HEAD and the ledger unchanged. Each writer goes through `applyChanges`, and the write check is its last step.
- **NFR-14: PASS.** The id form is checked before any path is built (QE seam: 0 opens; P4, P7). `--workflow` is an allowlist at step 1 (criterion 17). A symlinked `runs` is neither read through nor written (P5). The guarded writer refuses `../../x` even from a library caller (P3). Messages are fixed text plus at most an errno or a limit constant. `data.run` echoes the given id by design (ADR-0030 d5), and it is escaped in text and JSON (P6). Manifest text goes through `stringifyBook`, with no raw member of the escape set (criterion 11).
- **NFR-15: PASS on its stated target and verification.** The c19 `run start` child exited 0, never 134, under `--max-old-space-size=1536` in 3 of 3 runs with the densest shapes (builder asserts). maxRSS was 1449, 1610 and 1444 MiB: RSS, recorded and not asserted, and outside the target. The c20 near-limit `addToRun`, `run finish` and `run status` children reached 650 to 793 MiB, which answers the ticket's "peak heap near 16777216 bytes `UNKNOWN - verify`" line. Old-space headroom was not measured: `UNKNOWN - verify` (my measurement was lock-blocked). See R-024-3.
- **NFR-03, NFR-04: PASS** (by test, not re-run). There is 1 ledger entry per write, carrying `run` (d9). Readonly gives `PROFILE_DENIED` for `run start` and `run finish`, and `run status` reads (criterion 10, QE).
- **ADR-0030 decision 7: PASS.** The tiers, order, messages and the no-write-on-refusal rule are as specified (code read). Criteria 20 to 24 and the QE reserve test cover them, and a QE mutation turned the reserve test red. The check bounds size only. Shape and well-formedness are R-024-1.

## ASVS L1 (filtered; each pass cited)
- V1.2.3 output encoding (JSON and text): pass, P6.
- V1.2.5 and V1.3.2 (OS command, eval): N/A, nothing added.
- V2.1.1 validation rules documented: pass, the `docs/commands.md` run section.
- V2.2.1 positive validation: pass for `--workflow`, `--dispatch` and `<id>` (allowlist and anchored regex). `--harness` is record-only free text, escaped on write; its well-formedness gap is R-024-1.
- V2.2.2 validation at the trusted layer: the id form is enforced in the core (`readManifest`). `workflow` and the addition entries are enforced only at the CLI, or not at all (library-only reach; R-024-1).
- V2.3.1 step order: open to finished holds. Re-finish rewrites `finished_at` (R-024-2).
- V5.2.1 size: pass (16 MiB bound plus P4 on read; tiers on write).
- V5.3.2 paths from untrusted data: pass, P3, P5, P7 and criterion 17.
- V8.2.1 and V8.3.1 function-level access: pass, readonly denied in the core dispatcher (`mutates: true`).
- V15.1.1 and V15.2.1: no dependency change.
- V3, V4, V6, V7, V9 to V14 and V16 at L1: N/A (local CLI, no HTTP, auth, session, token or crypto change).

## Accepted risks (each LOW; none is high, so none blocks under block_on: high)
- **R-024-1, LOW: the run-manifest writer can write a manifest its own reader refuses.** This is the CAP-072 principle that ADR-0030 d7 cites. Three ways: a lone-surrogate `--harness` (QE gap 1, P1); an addition entry outside the schema (QE gap 2, P3b); a library `startRun` with a `workflow` outside the list (P3). Reach today is none through the shipped CLI on Linux (P2). macOS is `UNKNOWN - verify`. There is no library export, and `addToRun` has no caller. Impact: that run cannot be finished or read, and the hint ("restore from git") does not help. Recovery is a git reset of the run's commit. There is no data loss, and other writes still work in CAP-024. The impact grows under CAP-025, where one stuck open run blocks every `run start`. Not an ASVS L1 failure on a decision input, so no default-high; rated on reach and impact, as CAP-072 F-1 and cap-012-sec2 gap 4 were. **Risk owner: Olger Oeselg (owner); the Orchestrator may record it under the standing low-item delegation (ecadf64c).** **Fix owner: the Tech Lead of whichever of CAP-025 and CAP-026 merges first** (condition S24-1, decision note).
- **R-024-2, LOW: `run finish` on a finished run exits 0 and rewrites `finished_at`** (QE gap 3). Both writes are ledgered and committed, so history is kept. In CAP-024 only `open` and `finished` exist. **Risk owner: Olger Oeselg. Fix owner: CAP-025's Tech Lead** (condition S24-2).
- **R-024-3, LOW: NFR-15 old-space headroom of the c19 child is unmeasured.** It is covered by the existing owner approval of the gf-arch44 P3 band. `run start` parses a subset of `compute`'s files with the same drop points. CAP-022 Security recorded compute's headroom of 17 to 25% and RSS up to 1632 MiB as inside that approval, and this child's RSS (1444 to 1610) sits within it. No new name is needed. **Owner: Tech Lead (NFR-15 owner).** Trigger: hosted CI records each child's maxRSS per leg. Any exit 134, or a kill at the 240 s timer, is an ADR-0001 rule (6) stop for the Architect.
