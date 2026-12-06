---
id: 20261130T010428Z-orchestrator-decision-405efcac
kind: decision
by: orchestrator
at: 2026-11-30T01:04:28.664Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - CAP-087
  - ADR-0011
supersedes: 
seal: sha256:4e61c62aac9aebb41b3d24b6ed5532e85c2dfe910cd2d9d49e54f10a1c2f4d75
---

Routing after gf-arch53 (Architect note c94095d0), 2026-11-30. The ADR-0011 and ADR-0026 lines marked gf-arch53 are accepted, all within the rules:
- A1: the class faults reuse existing codes; only PRICE_CONFLICT is added. The added CURRENCY_MISMATCH check only refuses more; Security confirms it at review.
- A2: the price-file read bound is VERSION_FILE_MAX_BYTES (16777216), checked at plan time.
- A3: the gf-arch52 M0-exit condition holds for the prices half only. The mappings interim refusal may ship in M0 (no M0 command touches imports/mappings/; the mappings ticket merges no later than CAP-018). No owner milestone question.
- Line B (CAP-087): NOT_A_BOOK stays. Non-absence errnos give `cannot check for a book (<ERRNO>): <dir>` with a fixed hint. This refines gf-arch26 within ADR-0007's "messages may improve".
Routed to BA/PM gf-plan58:
- split CAP-086 into the prices half (M0 exit path; add it to the CAP-042/043 exit lists) and a new mappings ticket (after CAP-018, merges no later than it);
- write CAP-087's criteria 1-3 (DoR then met);
- the PRICE_CONFLICT hint naming `prices set --correct` (CAP-045 is off the M0 exit list; the same in CAP-021): recommend dropping the clause for M0 rather than widening M0;
- CAP-021 names no code for an unknown instrument or a zero or negative value.
