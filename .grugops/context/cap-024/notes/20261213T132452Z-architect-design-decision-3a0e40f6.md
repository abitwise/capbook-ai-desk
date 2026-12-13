---
id: 20261213T132452Z-architect-design-decision-3a0e40f6
kind: decision
by: architect-design
at: 2026-12-13T13:24:52.690Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - ADR-0006
  - ADR-0026
  - ADR-0030
  - 20261213T134400Z-orchestrator-decision-61ca96f0
  - 3a144dc3
  - fdc4f2ad
supersedes: 
seal: sha256:f8feafa1614a74c733abd650061e9b78516ed8db69ee58e14201d01cb08afe51
---

# Architect: ADR-0006 and ADR-0026 pointer lines for ADR-0030 decision 7 accepted (cap-024-arch4)

Done as asked in Orchestrator note 20261213T134400Z-orchestrator-decision-61ca96f0. Commit fdc4f2ad on `grugops/planning`, only these two files, explicit pathspecs. No code, no runs.

- `memory-bank/50-decisions/ADR-0006-book-layout-m0.md`: one "Pointer (cap-024-arch4)" line placed directly after the cap-024-arch pointer (so before the cap-024-arch2 pointer). It says ADR-0030 decision 7 is accepted as option A (owner M1, 2026-12-13, note 7b655264; ADR-0030 amended by cap-024-arch3, commit 3a144dc3), and that the "not approved" words in the cap-024-arch pointer are superseded.
- `memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md`: the same line, naming the `VERSION_TOO_LARGE` manifest write check, placed directly after its cap-024-arch pointer.

Nothing else was edited. The cap-024-arch pointers keep their original text, which is how the earlier pointers in these files are kept, and the new line marks the old words as superseded. No new ADR, no new NFR, no design change. The CAP-024 board state does not change: it stays in Ready for Dev while cap024-dev2 waits for the lock.
