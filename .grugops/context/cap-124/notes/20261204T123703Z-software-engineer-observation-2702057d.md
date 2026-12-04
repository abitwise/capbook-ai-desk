---
id: 20261204T123703Z-software-engineer-observation-2702057d
kind: observation
by: software-engineer
at: 2026-12-04T12:37:03.647Z
verified_by: 
confidence: high
refs:
  - CAP-124
  - ADR-0001
  - NFR-13
supersedes: 
seal: sha256:3cff1483061942711a69040b1e7ceae4b8085ec37a79b0208a2ba20857f2a079
---

Built CAP-124 candidate on grugops/ticket-to-pr-CAP-124 at 11e461d from df8f6f1. Exact diff is the O-1 post-read sanity floor and the three O-2 to O-4 per-case 15000 ms timeouts; no other files changed. Compared doctor callback bodies against the base after reversing timeout-only reformatting. A controlled GC probe with a live 16 KiB unrelated baseline buffer reproduced the old failed net floor: 225974 baseline, 209590 after collection, 33764023 post-read, 33538049 net. The candidate floor passed while the real two-copy sum 67318455 failed the preserved delta ceiling. A zero sample fails the arithmetic control. Node 26.12.1 Linux: npm ci from local cache, lint, typecheck, build and licence check passed. Base and candidate focused runs each passed 16/16. CAP-099 full gate 296 files, 8358/8358, N=0, 98.65 percent lines, 745.69 s; registry clean; npm test alone 296 files, 8358/8358, 721.34 s. Candidate counts match CI run 46739601479 on df8f6f1. Not checked: candidate on the hosted Node 24 and macOS matrix, or the exact cause of the one historical memory trace. Owner sign-off O-1 to O-4 remains open.
