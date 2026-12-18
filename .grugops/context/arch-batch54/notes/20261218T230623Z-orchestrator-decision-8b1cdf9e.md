---
id: 20261218T230623Z-orchestrator-decision-8b1cdf9e
kind: decision
by: orchestrator
at: 2026-12-18T23:06:23.151Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - CAP-041
  - ADR-0035
  - 923afe36
supersedes: 
seal: sha256:34252c37b3fd38400957b70f8cbe74cdf70dbaaf51a997756a90ace09fc419f6
---

Routing: bring the CAP-160 text in line with the final code, and apply the ADR text the owner approved.

**Authority.** Owner note 923afe36 (context `owner-decisions`), items 1, 3 and 5; d264533f items 2 to 5 and 7.

**Part 1, for batch 54.** In the main checkout, edit your uncommitted text in ADR-0035:
- §2.4: the passages that 533d7588 (`cap160-fix4`) and ddc9ff41 (`cap160-qe5`) name, for the new slash rule, the spread fix (db0b5af1, `cap160-fix5`) and the known silent forms. Check each sentence against the tip of `grugops/qe-CAP-160`.
- §1.4: the approved sentence. The cache also refuses a stored file or result that holds the checkout's path, and a result that holds the cache's own path.
Check that the uncommitted AGENTS.md text still holds.

**Part 2, separate files.** Apply the drafted text: ADR-0011 and ADR-0026 for D-041-1 option A (816fef2f, `cap041-arch2`); the ADR-0026, ADR-0036 and ADR-0004 pointer lines (20e4e3d3, `cap041-arch`; 650d0a12, `arch-followups`); the ADR-0026 clause for G1 and G2; D-31-1 option A in ADR-0033 decision 4, ADR-0003 step 4 and ADR-0010; ADR-0036 decision 3 accepted and the ADR-0010 `inbox` sentence (D-046-1 option A).

**Stop line.** Write nothing the owner did not approve. If the code or a draft needs more, name it in your note.

**Limits.** Do not commit, and do not touch code, tickets, the board or any worktree.

**Hand-back.** One note in this context (`arch-batch54`) that lists the files of part 1 and of part 2 separately, because they are committed at different times. Then run `claim.js done arch-batch54`.
