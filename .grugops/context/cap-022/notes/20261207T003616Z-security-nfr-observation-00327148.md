---
id: 20261207T003616Z-security-nfr-observation-00327148
kind: observation
by: security-nfr
at: 2026-12-07T00:36:16.349Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - 5636c17e
  - R-022-1
  - R-022-2
  - G-QE3-1
  - ADR-0017
  - ADR-0011
  - NFR-15
  - NFR-10
  - NFR-04
  - NFR-14
  - NFR-07
  - NFR-01
  - ASVS-V5.2.1
  - ASVS-V5.2.2
  - ASVS-V5.3.2
  - ASVS-V1.2.5
  - ASVS-V2.3.1
  - ASVS-V11.4.1
  - ASVS-V15.1.1
  - ASVS-V15.2.1
  - 20261207T003611Z-security-nfr-decision-5e606e80
  - 20261207T002829Z-orchestrator-decision-9da4ba1b
  - 20261206T221537Z-orchestrator-decision-d21d5905
  - 20261129T100240Z-orchestrator-decision-ecadf64c
  - 20261207T002749Z-qe-e2e-observation-d13d5f69
supersedes: 
seal: sha256:ae74ea758707514d72c9dfb143e485db8b5743042ff87fcd751d35c03c8acfbc
---

Security/NFR, subtask cap-022-sec2, 2026-12-07 (UTC). Result and trace line of the R-022-2 delta for CAP-022 at candidate 5636c17e. Evidence and rulings: Security/NFR decision note 20261207T003611Z-security-nfr-decision-5e606e80.

## Trace
- Result: PASS_WITH_RISKS. There is no required fix and no finding, nothing is high, and nothing blocks under block_on: high. CAP-022 can go In Security/NFR -> Ready for UAT on Security/NFR grounds. Compliance is already settled by the owner (d21d5905: covered by CAP-068 C5).
- R-022-2: CLOSED by T1 52d272f7.
  - compute's own read lists prices/ exactly once at every size: whole-process counts N+2, against N+1 for the scan alone.
  - Core compute time is linear: 0.86, 2.63 and 5.22 s at 1000, 3650 and 7300 files, against 0.96, 5.2 and 14.1 s at c0900a97.
  - ADR-0017 d14 "once" is met as written, because it is scoped to compute's reads (docs/commands.md steps 1 to 5).
  - At the command (process) level, "once" is not literally true, because of the pre-existing out-of-band scan (G-QE3-1). d14 does not govern the scan.
- G-QE3-1: LOW (wall time and availability; no NFR target, perf_p95_ms n/a).
  - Not directly related to CAP-022. The scan (scan.ts:218 -> hashBookFile -> locate, read.ts:90/:288) is unchanged by the branch and exists on main. So it goes to a new ticket by BA/PM; CAP-022 does not return to In Development.
  - It hits every command that opens the book. The reads go through bookGate (main.ts:191-196): compute, policy show, positions diff, policy validate, instruments and the others. Every write runs it under the lock at step 2a (writer.ts:349-352): prices set, policy set, instruments set, positions import, ledger adopt. doctor runs it too, with its own per-path git spawns on top (INFO).
  - Measured scan share at 1000, 3650 and 7300 ledgered prices files: 0.24, 1.64 and 6.0 s (quadratic). compute at the CLI: 0.95, 3.98 and 10.9 s. doctor: 4.1, 17.6 and 43.8 s.
- New risk from the fix or the merge: none above INFO.
  - INFO 1: unlike versions.ts readCandidates, readLatestPrices does not check the listed lstat kind, so a device node at a date name would be opened (O_NONBLOCK) before fstat rejects it. Creating one needs root.
  - INFO 2: the existing ADR-0004 gf-arch24 residual (prices/ swapped for a link mid-read) now spans the whole read rather than each file.
- ASVS L1 delta: PASS on V5.2.1, V5.2.2, V5.3.2, V1.2.5, V2.3.1, V11.4.1, V15.1.1 and V15.2.1. Every other L1 item stands as in be801775.
- NFRs reviewed:
  - NFR-15: PASS (heavy child exit 0 at 5636c17e, QE b586cc8a).
  - NFR-10: PASS (byte-identical fail-closed, QE 1e64bf5f).
  - NFR-04: PASS (compute does not mutate; readonly is allowed).
  - NFR-14: PASS (schema-only parse, no write).
  - NFR-07: PASS (at the 3-year horizon the scan is about 0.3 s).
  - NFR-01: PASS on Linux. macOS and Node 24.11 are UNKNOWN - verify on CI.

## Accepted risks (each needs the owner's name)
- R-022-1 (LOW): already accepted by Olger Oeselg (d21d5905). Unchanged by the fix.
- G-QE3-1 (LOW, pre-existing, not CAP-022's): the Orchestrator may record it under the owner's standing delegation for LOW items (ecadf64c), naming Olger Oeselg as risk owner, with the new BA/PM ticket as the control. Deadline: none while perf_p95_ms is n/a. Revisit if a time target is set or a book passes about 3650 ledgered prices files.

## Hand-offs
- BA/PM: cut the new ticket for G-QE3-1. Scope: the scan hashes each ledgered entry from walkBook's one listing (the ADR-0006 gf-arch41 / readListedFile pattern), with messages, order and codes byte-identical and the listing count pinned, never the time. Optional items: doctor's per-path git spawns; the listed-kind check in readLatestPrices (INFO 1). Optional on CAP-022 itself: one clause in criterion 33 that it is about core compute (QE d13d5f69).
- Architect, optional and non-blocking: one clause in ADR-0017 d14 saying "once" is compute's reads and that the ADR-0011 scan before them is separate.
- Owner, for awareness and not a gate: the d21d5905 symptom ("compute time grows with the square of the number of prices files") is cut but not removed end to end. At 7300 files, CLI compute goes from about 17 s to 10.9 s, and the rest is the shared scan that every command pays. Priority is the owner's call through the new ticket.
- Merge-time checks for the human (not findings), unchanged:
  - the owner signs E-1 and E-4 by name;
  - the ADR-0016 CI matrix (macOS, Node 24.11) is green on the branch.
