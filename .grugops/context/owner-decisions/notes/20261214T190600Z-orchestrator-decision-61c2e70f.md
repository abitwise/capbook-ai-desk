---
id: 20261214T190600Z-orchestrator-decision-61c2e70f
kind: decision
by: orchestrator
at: 2026-12-14T19:06:00Z
verified_by: 
confidence: high
refs:
  - CAP-150
  - 1a696d9c
  - 0a78bc8b
  - 3cc07287
  - 03b48cc1
  - ae6bfbfd
  - 9ee91abd
supersedes: 
seal: sha256:a623a9bb8282180659530247e61ed742e04035b5624285fd56b22331b8dfc692
---

Owner answer from chat, 2026-12-14, verbatim: "keep 1 core, but let's do fixture cache and ighter per-ticket gate together".

1. **One core stays.** The rulings ae6bfbfd and 9ee91abd stand unchanged. This supersedes the 2-core choice in note 1a696d9c, which was put on hold in 0a78bc8b. AGENTS.md lines 83 and 93 do not change, and every gate script stays on `taskset -c 0` with `--maxWorkers=1`.
2. **CAP-150 goes ahead with brief options C and B together** (3cc07287):
   - **S3:** a shared fixture cache keyed by a hash. The Architect designs the cache key and where the cache lives first.
   - **T1/T2 tiers.** The per-ticket gate runs the light files plus the NFR-15 command and store heavy files. The 5 calibration files join only when trigger paths change. The batch gate, which runs once per note 46ae495b, stays the full run. The Architect designs the selector and the trigger-guard test first.
3. **Owner items still ahead.** The tier needs AGENTS.md text (the gate form, lines 93 and 96, and the "No filter in the gate run" rule). The owner signs that text before the tier is used. S4, the CAP-123 criteria 1 and 2 text, was not chosen, so it stays out until asked.
4. **Effect on the 1200 s target.** The target is met by the per-ticket gate, about 1120 to 1255 s before S3, and lower with a warm cache. A batch full run stays about 1540 s warm and about 1715 s cold.

Routing:
- cap150-arch (Architect): a design ADR for S3 and the tiers.
- cap150-cut (BA/PM): the child tickets.
