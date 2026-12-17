---
id: 20261217T022207Z-software-engineer-decision-00c8437c
kind: decision
by: software-engineer
at: 2026-12-17T02:22:07.939Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - ADR-0030
  - S24-2
  - NFR-10
  - NFR-14
  - 20261214T224930Z-tech-lead-decision-fa2b8330
supersedes: 
seal: sha256:17a98349594bb4445232ab82b7262cc45638db4fac2350fee55e23503f828f3b
---

CAP-025 implemented on grugops/ticket-to-pr-CAP-025 at d939ee78 (base fdc9d3db), per plan fa2b8330 with D-25-7 option A (no empty-value branch in `run abandon`).
- One private `closeRun` carries both closing writers (finish, abandon): full tier, `readOpenRun(root, id, "id")` inside the locked builder (S24-2, SN145-3). `changeRun` takes the group 2 read as a last parameter; CAP-026's `context --run` writer can pass its own.
- Heads are the last `artifacts[]` entry of each kind except compliance-verdict (ADR-0023 rule 1); `supersedes` is not followed.
- `run start` lists `runs/` once itself, but the book reader's own path walk lists `runs/` and `runs/<id>` again to open the one manifest. Decision 12's "one listing" holds for listRuns, not for raw readdir calls.
- Deviations: an added fixture helper test/helpers/cap025.ts; a third gate run, one over the plan's budget, because criteria 12 and 13 first did not compare git HEAD.
Existing-test edits are E-1 to E-8 only, all in commit 24556757, for QE approval. No further edit was needed.
