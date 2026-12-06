---
id: 20261129T182951Z-orchestrator-decision-cdc8c0ca
kind: decision
by: orchestrator
at: 2026-11-29T18:29:51.362Z
verified_by: 
confidence: high
refs:
  - CAP-067
  - ADR-0006
supersedes: 
seal: sha256:325dd0245c118ddea224b0ed4bde0bc04a2757af848638bce5480f71a74dca77
---

CAP-067 criterion 6 round, routing, 2026-11-29. BA/PM gf-plan44 (note 89f7f3a4) added criterion 6, the Architect's wording verbatim. BA/PM flags that the Tech Lead plan does not yet name (a) how readVersion opens an already-listed file without listing the directory again, or (b) the counting seam.
Orchestrator ruling (a Tech Lead-level move under the owner's delegation, to avoid an extra planning round on a size S change): the senior engineer picks both, inside these fixed constraints from ADR-0006 gf-arch41:
- one listing of `<kind>/` per readVersion;
- each candidate opened by its listed name with the same flags (O_RDONLY|O_NONBLOCK|O_NOFOLLOW), the fstat isFile check and the 16 MiB bound;
- an optional lstat of the directory before each open;
- no change to readBookFile's existing callers' behaviour;
- counting by a spy on readdirSync/openSync, copying the cap067-qe.test.ts approach, never wall time.
The engineer documents both choices in the dev note, and the delta QE and the Security delta check them. CAP-015 tests are never edited. If a CAP-067 QE test that mocks node:fs must change, that change is declared and named.
Engineer subtask cap-067-dev3 (senior), on top of 9389ded.
