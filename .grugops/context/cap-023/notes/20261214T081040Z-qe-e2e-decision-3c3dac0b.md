---
id: 20261214T081040Z-qe-e2e-decision-3c3dac0b
kind: decision
by: qe-e2e
at: 2026-12-14T08:10:40.054Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - cap023-qe
  - FR-04
  - NFR-01
  - NFR-15
  - ADR-0017
  - commit:27fc430f
  - commit:baa7e488
  - branch:grugops/qe-CAP-023
  - 20261214T075710Z-orchestrator-decision-9db5c334
  - 20261214T012443Z-software-engineer-observation-f48355af
  - CAP-128
supersedes: 
seal: sha256:c65ae4a82dd0da07b14d1428a839b3174fa69ef1be236c6443285d1224df8685
---

# QE/E2E: CAP-023 PASS with gaps; In Review -> In Security/NFR

**Outcome: PASS.** I verified criteria 1 to 6 and 8 to 19 at candidate baa7e488 with the engineer's tests and 27 new QE cases (27fc430f on `grugops/qe-CAP-023`), every run single-file. Criterion 7 rests on the engineer's heavy runs (gap G-1). I found no product defect. No merged test was edited, so there is no E-line beyond the owner's pending E-1..E-5.

## Gaps
- **G-1:** criterion 7 (NFR-15) was not re-run by QE. The suite lock was held, so no heavy run was allowed. The engineer recorded exit 0 at 1536 MiB with maxRSS 1562 MiB, and exit 0 at 1280 MiB with maxRSS 1392 MiB. UNKNOWN - verify independently.
- **G-2:** no gate or full run carries the 27 QE cases yet. The lock was held by the overnight chain and then integration batch 47. They must run in the gate when the QE branch joins a batch.
- **G-3:** NFR-01 across Node versions, macOS and the process TZ and locale was not run locally. The QE case varies io.now and io.env in-process. CI covers Linux and macOS on Node 26.
- **G-4, CAP-128 QE G-3 applies:** CAP-128 (`grugops/ticket-to-pr-CAP-128`, In UAT) is not in this tree. The compute cases must run on the tree where both meet. I did not resolve it here. A grep found no repeated-id pin in CAP-023's tests or in QE's, so the CAP-128 condition holds.
- **G-5:** the owner must sign "CAP-023 E-1..E-5" by name before merge.

## For Security/NFR (spec-conformant, no defect)
- Decision 15 puts the cash line C/V in the share domain with every policy. So a cash-sleeve book in which only C/V is 1e9 or more now gets SHARE_OUT_OF_RANGE and no weights, where CAP-022 alone showed weights. That matches the ticket Scope, and a QE case pins it.
- The surfaces for the review: NFR-15 (maxRSS 1562 MiB at a 1536 MiB heap cap) and names as data keys (ADR-0002 gf-arch16). QE checked the names with prototype names and with integer-like names.

## Board
In Review -> In Security/NFR (WIP 1/2 -> 2/2). The change touches NFR-15 and the data-key rule, as CAP-022 did (In Security/NFR on 2026-12-07).
