---
id: 20261206T192559Z-orchestrator-decision-e38bebcc
kind: decision
by: orchestrator
at: 2026-12-06T19:25:59.281Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - 20261206T121602Z-security-nfr-observation-c1743028
  - 20261206T122019Z-compliance-officer-observation-aa257dc4
  - 20261206T115325Z-qe-e2e-observation-1c71e88b
supersedes: 
seal: sha256:f8472e0ebc11d9e8ecbfb1aad01008ba70282fde41de52efd5eca6eb1ceb3544
---

Owner Olger replied "1. CAP-022 - a - fix ; 2. CAP-017 - accept risks ; 3. no ; 4. fix G-1". This note records items 2, 3 and 4.

(2) Accepted risks, with Olger Oeselg as risk owner:
- R-017-1 (LOW): the caller's --account value in the CASH_NEGATIVE message, under the conditions in Security/NFR note c1743028.
- R-017-2 (LOW): ADR-0014 residual A5. Outside a run, the apply is not bound to the file the dry run read. Re-rate before any unattended or scheduled apply outside a run.
- The compliance item in note aa257dc4: once CAP-029 and CAP-050 land, a stored pack or run record may hold an import's dry-run result, including the file name and path. It is accepted as low and advisory, on condition CC-017-1: BA/PM adds a line to CAP-029 before its Tech Lead plan.

(3) Branch protection on main: the owner declines. main stays unprotected, and review before merge stays by owner practice. Host-protection exit 1 is accepted, not a finding.

(4) QE gap G-1 is fixed in CAP-017: retry_command and map_command must round-trip an --account, --source or file name that starts with `-`. QE proposed printing `--account=<v>`, `--source=<v>` and `--` before the file.

The fix round:
- The Architect first records the exact-command form in ADR-0007 (task cap-017-arch2) and rules G-2 in the same pass (a repeated instrument id in a hand-edited instruments.yaml; dry run only). That way one engineer round covers both.
- The senior engineer then implements the round on grugops/ticket-to-pr-CAP-017 from 182f3d4.
- BA/PM folds G-1 and G-3 (criterion 22 wording) into the criteria. The ticket is at 64.8 KB of its 65.5 KB budget.

CAP-017 moves In Security/NFR -> In Development. QE and a Security/NFR delta check run on the new candidate.
