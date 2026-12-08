---
id: 20261208T073755Z-orchestrator-decision-0056898b
kind: decision
by: orchestrator
at: 2026-12-08T07:37:55.640Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - UAT-CAP-022
  - E-1
  - E-4
  - test/core/codes.test.ts
  - test/cli/book.test.ts
supersedes: 
seal: sha256:e7aab996233452d968ab1ef541ec06c76bc1fe56873272d665c675f549c68cc8
---

Owner sign-off by name, recorded verbatim by the Orchestrator on 2026-12-08: "approve - Olger", given in reply to the request for the owner's signature on the six CAP-022 existing-test lines.

Olger Oeselg signs E-1 and E-4 as listed in UAT-CAP-022 ("Before merge") at candidate 5636c17e (diff 66365c9e..5636c17e, 2 files changed, 24 insertions, 2 deletions):
- E-1 test/core/codes.test.ts: CAP022 list added at :134-135; :169 title change; :179 toHaveLength(77) to toHaveLength(78); `...CAP022,` added at :195; "WEIGHTS_UNAVAILABLE" added at :395.
- E-4 test/cli/book.test.ts: `["compute", true, false],` added at :188.
No assertion is removed or relaxed. This is not the UAT answer; the CAP-022 acceptance question is still open.
