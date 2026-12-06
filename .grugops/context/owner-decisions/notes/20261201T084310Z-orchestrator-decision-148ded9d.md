---
id: 20261201T084310Z-orchestrator-decision-148ded9d
kind: decision
by: orchestrator
at: 2026-12-01T08:43:10.324Z
verified_by: 
confidence: high
refs:
  - CAP-114
  - CAP-108
  - CAP-111
  - CAP-109
  - b5d2064
supersedes: 
seal: sha256:0ffdac6c75ea2e86eaea20cba15b7bc35f458e340911d7d2cd9318582f259a41
---

Owner rulings, 2026-12-01, verbatim reply: "pushed ; sign O-1, O-2, O-3 C1, O-4 45".

1. Pushed local main b5d2064 (integration batch 30: CAP-111, CAP-109). Verified origin/main = b5d2064. Batch 30 moves to Done.
2. CAP-114 owner items SIGNED by the owner, by name, as written in CAP-114 "Owner items" (gf-plan82, gf-plan83) and built on grugops/ticket-to-pr-CAP-114 b8c0a16:
   - O-1 (e53b145): test/core/book/read.test.ts lines 178 and 187, "B" -> "C".
   - O-2 (923adbc): test/core/book/read-walk.test.ts line 319 sub/.GIT/x -> sub2/.GIT/x; lines 327-329 -> 327-330 (sub, sub/.git, sub2, sub2/.GIT).
   - O-3 option C1 (d927ae1): test/cli/doctor.test.ts lines 920-943 split with it.each(lists), title + " (list %#)", { timeout: 10_000 }, assertion unchanged (+6 tests). C2 declined.
   - O-4 at 45 (b8c0a16): .github/workflows/ci.yml line 23 timeout-minutes 20 -> 45; test/ci/workflow.test.ts line 141 toBeLessThanOrEqual(30) -> (45). 30 declined.
   The alternative branch grugops/ticket-to-pr-CAP-114-alt (accd24f) is not merged and is deleted after the merge.
