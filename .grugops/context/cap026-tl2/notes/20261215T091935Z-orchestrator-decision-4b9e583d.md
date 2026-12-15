---
id: 20261215T091935Z-orchestrator-decision-4b9e583d
kind: decision
by: orchestrator
at: 2026-12-15T09:19:35Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - a6305e8f
supersedes: 
seal: sha256:024de4e040158b7e85eed9e778b3186a47aaeb589ebc07dbcca00929d361a746
---

Owner signature recorded, verbatim: "CAP-026 E-1..E-5 signed – Olger" (2026-12-15).

The edits to existing tests E-1..E-5 listed in Tech Lead note a6305e8f are all signed, including the optional E-5 (the layout-names pack name). The five edits are:
- codes.test.ts: the CAP026 list and the count 80 to 81;
- book.test.ts: FORM_FLAGS and the context/show rows;
- out-of-band-write.test.ts: FORM_FLAGS;
- out-of-band-read.test.ts: a positionals parameter on read();
- layout-names.test.ts: LISTED.

The line numbers are at main 0206dfcb; the engineer re-checks them against the dispatch base.

CAP-026 (senior, sum 11) can be dispatched when a Ready for Dev slot frees. Preferred base: after CAP-030 merges, for mdInline/mdFence (T3).
