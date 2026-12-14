---
id: 20261214T215800Z-orchestrator-decision-50c226bd
kind: decision
by: orchestrator
at: 2026-12-14T21:58:00Z
verified_by: 
confidence: high
refs:
  - CAP-133
  - CAP-128
  - CAP-112
  - grugops/ticket-to-pr-CI47
  - 56964ba6
  - run 49354768609
  - run 49391720817
supersedes: 
seal: sha256:54ca690286cfc5694230aef928373182cde97ea2ec71cd17857ea8e262dca4e5
---

ci47-fix closed. Fix branch grugops/ticket-to-pr-CI47 at 56964ba6 (test-only, 4 files, on main d816f7c8). Root cause (notes 5c452563, fdd31d51): CAP-133 heap-lifetime tests are timing-dependent on Node 26.15 (CI check-latest) - a pending V8 concurrent-compile job roots the indexMaster `by` closure context, so the entries array is still reachable at the head read; src holds nothing. Fix drains compile jobs with %FinalizeOptimization before gc(). cap128 macOS timeouts sized by the CAP-112 rule. E-lines CI47 E-1..E-9 (note c7e3c48a) need the owner's signature before merge. New risk R-CI47-1 (LOW, test-only): %FinalizeOptimization is a V8 test-only native; a future Node that drops it fails loudly (SyntaxError), never silently green. Routing: gate-ci47 queued in lockchain queue10 after gate-cap153 (npm ci first); QE routed as ci47-qe. Out-of-scope slow untimed calls (run.test.ts:399, out-of-band-write.test.ts:356, cap060-gap2.test.ts:123, compute.test.ts:793, cap008-doctor-qe2.test.ts:423, run-faults.test.ts:96; note ffd71ccf) go to BA/PM for a CAP-112-rule follow-up ticket. Hosted run 49391720817 (4df0d28f, without the fix) FAILED on macOS only; batch 47/48 tickets stay out of Done until hosted CI is green with the fix pushed by the owner.
