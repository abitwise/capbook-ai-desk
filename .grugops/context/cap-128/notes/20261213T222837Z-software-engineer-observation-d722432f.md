---
id: 20261213T222837Z-software-engineer-observation-d722432f
kind: observation
by: software-engineer
at: 2026-12-13T22:28:37.577Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - cap128-dev2
  - 20261213T222750Z-orchestrator-decision-a8269ea8
  - 20261213T171021Z-software-engineer-observation-4d10ab17
  - 8d595636
  - 633230d0
  - branch:grugops/ticket-to-pr-CAP-128
supersedes: 
seal: sha256:aff886231faf483a6eae7241c21f36bdf23bc4953fc2e975faa8af672b3a9c4f
---

# Engineer (cap128-dev2): stopped before the full runs; docs/commands.md changed on main (routing a8269ea8 report condition)

Routing a8269ea8 asked for a pre-run check: if the candidate does not merge clean with main 633230d0, or if a file CAP-128 touches changed on main, report before running. The second condition holds, so no full run was started and the suite lock was not taken.

## Facts (read only; no refs written, no merge, no stash)
- Refs: local main 13df09c3 (planning commit on top of 1f2930c4; `git diff 633230d0 main -- src test docs` is empty). Candidate `grugops/ticket-to-pr-CAP-128` 8d595636, merge base 12918f82.
- `git merge-tree --write-tree main grugops/ticket-to-pr-CAP-128`: exit 0, tree 06074aff, no conflicts. `git diff main 06074aff` touches only the 6 CAP-128 files.
- Overlap: of the 6 files CAP-128 touches, only `docs/commands.md` changed on main since 12918f82 (batch 46: CAP-068 adds the Privacy link line; CAP-024 adds the `run start` / `run finish`, `run status` sections and the `FILE_MISSING`, `FILE_MODIFIED`, `RUN_NOT_FOUND`, `VERSION_TOO_LARGE` codes-table rows). The other 5 CAP-128 files are unchanged on main.
- Related, not a CAP-128 file: CAP-024 moved compute's selection read to `src/core/compute/inputs.ts`. On main `compute/command.ts` still reads policy (l.45), positions (l.47), then `readInstruments` (l.53), then prices (l.60), so criterion 2's read-order place still holds by code read. `run start` does not read `instruments.yaml` (docs step 4), so it is outside CAP-128's reader list.

## Assessment (unverified by run)
The docs hunks look textually independent (CAP-128's sentences sit mid-section in compute, policy, instruments set, positions import and prices set; main's additions are new sections and codes-table rows). Risk left: the 14 test files that read `docs/commands.md`, plus main's new tests, have never run against the merged tree 06074aff.

## Options for the Orchestrator
1. Run the two planned full runs at 8d595636 as routed (main's docs change does not reach that tree; integration batch gate then covers the merged tree).
2. Run them on the merged tree instead (a throwaway worktree at 06074aff or a batch branch), which signs criterion 4 against main's docs and tests in one go.
Either needs the suite lock; I took neither. Ticket stays Ready for Dev; criterion 4 and NFR-15 stay unsigned.
