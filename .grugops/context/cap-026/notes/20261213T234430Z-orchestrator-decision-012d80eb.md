---
id: 20261213T234430Z-orchestrator-decision-012d80eb
kind: decision
by: orchestrator
at: 2026-12-13T23:44:30Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - cap026-arch2
  - 54a834bc
  - ADR-0007
  - ADR-0030
  - 4e367a7d
supersedes: 
seal: sha256:45fa02d77218b15d11ff826532dc00021a948c4509ee843cda7353596f7ca5fc
---

Routing cap026-arch2 -> grugops-architect-design. CAP-026 is In Design (Tech Lead 54a834bc). Rule on D-26-2 (`capdesk show <record>`: argument form, what it returns for a section a stored pack omitted, read class, refusal codes, the exact `## Omitted` line; ADR-0007 names the command; `kit/roles/portfolio-analyst.md:29` already tells agents to call it), D-26-3 (`## Omitted` past its 1 KiB reserve vs the NFR-07 budget, criterion 5), D-26-4 (second `context --run` for the same role in one run: overwrite vs refuse vs revision; NFR-03), D-26-5 (front-matter `subject` shape when `--subject` repeats; CAP-027 and CAP-034 QE G10).

Also give your view on the Tech Lead's optional split (run half: RUN_NOT_OPEN, open-run check, S24-1, `--harness`) — recommend, BA/PM decides. Record rulings as new decisions or pointers (owner delegation 4e367a7d: no change to accepted decision text; draft those for the owner). Update CAP-026 criteria where a ruling fixes them and move it In Design -> Ready if every design question is answered (the Tech Lead re-scores). Planning files only; no code, no runs, no `git stash`, no push, no main; stage only your own files; retry on index.lock. Note in context cap-026; `claim.js done cap026-arch2`.
