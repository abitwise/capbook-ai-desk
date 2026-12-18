---
id: 20261218T214343Z-orchestrator-decision-35b57acf
kind: decision
by: orchestrator
at: 2026-12-18T21:43:43.613Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - ADR-0035
  - d264533f
  - ec3783c7
supersedes: 
seal: sha256:6a97b11703cd63d36e86432a7bc695c7e2dc2ad37ec41546ff0d3cce46791072
---

Routing: write the owner-approved CAP-160 text into ADR-0035 and AGENTS.md.

**Authority.** Owner note d264533f (context `owner-decisions`), items 3 to 5: OI-160-1 approved as drafted in ec3783c7 plus the residuals, OI-160-2 approved as recommended, OI-160-3 approved at T1 and T2.

**Task.** Edit two files in the main checkout: `memory-bank/50-decisions/ADR-0035-*.md` and `AGENTS.md`.
- **§2.4:** the text of ec3783c7 (context `cap160-arch2`), with the residuals from 48e10ebc (`cap160-review`), b530e14f, 02ad1ef8, 0536a9c1, 6e295aed and b55a63ad (contexts of CAP-160; find them by id).
- **§1.4:** ca2ab72e 2-a and 2-b (context `cap160-oi`), as ec3783c7 confirms them.
- **AGENTS.md "Test integrity":** the CI-mode check at T1 and T2. It must state every point that CAP-160 criterion 10 lists. Source: 3d59074b item 3 (context `gf-orch`). Compare with what `.orchestrator-local/gate5.sh` does and report any difference; do not edit that script.

**Check each sentence against the code** at 7f2b606b (`git show 7f2b606b:scripts/gate-tier.mjs`, `git show 7f2b606b:test/helpers/fixture-cache.ts`). ec3783c7 was checked at 3ce1c07f, and later commits changed the reader, so some of its sentences may no longer be true. Correct those to match the code.

**Stop line.** The owner approved that draft plus the residuals. If the code needs a sentence that changes what the decision allows or demands, and not only how the reader is described, do not write it: name it in your note for the owner. List every place where your text differs from ec3783c7 and ca2ab72e, with before and after.

**Limits.** Do not commit: the text lands with batch 54. QE is running in /tmp/capdesk-cap160-qe and /tmp/capdesk-cap152-qe; leave all worktrees alone. No test run. Do not touch tickets or the board.

**Hand-back.** One note in this context (`cap160-arch3`), then run `claim.js done cap160-arch3`.
