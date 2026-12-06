---
id: 20261201T140703Z-orchestrator-decision-2c547605
kind: decision
by: orchestrator
at: 2026-12-01T14:07:03.948Z
verified_by: 
confidence: high
refs:
  - CAP-118
  - CAP-021
  - CAP-113
  - CAP-116
  - CAP-010
  - ADR-0026
  - NFR-15
  - AGENTS.md
supersedes: 
seal: sha256:cc39709dea9151fe1c84188ba35e1f24efe99f3495c31db45efd67edff10461e
---

Owner rulings, 2026-12-01 (owner message: "pushed ; sign CAP-118 O-1..O-6, W1, 1500s").

1. Push: origin/main = 2f28161 (batch 33: CAP-113, CAP-116, CAP-010), verified by git fetch. CAP-113, CAP-116 and CAP-010 move In UAT -> Done. CI run 46663652017 queued on 2f28161; CAP-113 criterion 9 and the CAP-109 S8/G2 upload proof are recorded from it when it completes.
2. CAP-118 O-1..O-6 signed by the owner, as one set, exactly as written in CAP-118 (test/core/model/parse-work-p4b.test.ts lines 543, 559/560, 561, 562, 563, 569/570 at 2f28161; branch grugops/ticket-to-pr-CAP-118 commit 34d43c0). Merge still needs the CAP-118 gate.
3. W1 (gf-arch81 E1) approved: prices set refuses with VERSION_TOO_LARGE a built prices file over 16777216 bytes (check 1) or over PARSE_WORK_MAX (check 2), messages and hint as in ADR-0026 gf-arch81 and CAP-021 Scope; the prices file joins the NFR-15 target. CAP-021 criteria 12 and 13 stand; W2 not raised (byte compare stays). CAP-021 In Design -> Ready for Dev; builds after CAP-011 merges.
4. Gate kill bound: the AGENTS.md gate test-run line changes from `timeout -s KILL 600` to `timeout -s KILL 1500` (R-1 amended by the owner). Routed to the AGENTS.md scribe.
Not signed in this message: CAP-119 O-1/O-2 (still pending).
