---
id: 20261213T223705Z-orchestrator-decision-f6b3a44e
kind: decision
by: orchestrator
at: 2026-12-13T22:37:05Z
verified_by: 
confidence: high
refs:
  - CAP-141
  - cap141-arch
  - ADR-0011
  - 58533507
  - 037456fa
  - 4e367a7d
supersedes: 
seal: sha256:ac020bbca1a7d9b667f95a03837a65f5fa876326a5af51a9bfedc5fafdb72628
---

Routing cap141-arch -> grugops-architect-design. CAP-141 (Backlog, design first; BA note 58533507 in context cap-068) needs the Architect's choice of hint wording for `MISSING_HINT` (`src/core/book/scan.ts:55-56`) and the step 2a refusal hint (`src/core/book/writer.ts:287`), both from ADR-0011 gf-arch58.

Decide between (a) fixed text naming the limit, (b) a hint that depends on whether git history still holds the file, (c) a docs sentence only, with the exact text; and answer O-141-1 (do the other "restore from git" hints in scan.ts, adopt.ts, doctor.ts, versions.ts and the `git.autocommit: false` case join?) as a recommendation. Check consistency with docs/privacy.md (CAP-068, now on main) and the CAP-097 hint guard.

ADR-0011 is accepted: draft the amendment or pointer text in your note; apply it only if it is a pointer that changes no accepted decision; otherwise leave it for the owner's morning approval (owner delegation 4e367a7d keeps owner-approved text with the owner). Update CAP-141's design section/criteria with your choice, and say whether it now meets the Definition of Ready (it still waits for priority from the Tech Lead). Planning files only; no code, no runs, no `git stash`, no push, no main. Retry on index.lock. Note in context cap-141; `claim.js done cap141-arch`.
