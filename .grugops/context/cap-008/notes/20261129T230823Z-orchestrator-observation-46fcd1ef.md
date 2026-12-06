---
id: 20261129T230823Z-orchestrator-observation-46fcd1ef
kind: observation
by: orchestrator
at: 2026-11-29T23:08:23.271Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - main@9614e79
supersedes: 
seal: sha256:656c5432757ade030851b97a1c81a3a45a5ff7c37eaac3e8fb2b3871abf42ca7
---

Integration batch 12, 2026-11-29 (owner exception for local main; CAP-008 accepted under UAT option A, note 511a6494). Merged on top of 876970c: 9614e79 = CAP-008 at f4e745e, --no-ff, clean merge.
Full gate at 9614e79, run on its own: npm ci, lint, typecheck and build all ok. check-licences ok. skip-integrity: no findings.
vitest with coverage: 3002/3003. The one failure is test/core/book/config-bounds.test.ts "lists 200 faults then one count problem for 5000 unknown keys": TestTimeoutError at 5000 ms (6.7 s) under host load about 14, with three agents running. Re-run alone on the same tree: 22/22 passed in 1.4 s. The test is unchanged since main and CAP-008 does not touch config parsing, so this is a load timeout, not a product failure. Coverage: statements 98.09%, branches 94.32%, functions 100%, lines 98.71%.
Watch item: if the test times out again under load, cut an XS ticket to give it an explicit timeout (a declared test edit).
Not pushed: origin/main is 2269d62. The owner's next push closes CAP-076 and CAP-008. CAP-080 is now unblocked (CAP-008 is on local main).
