---
id: 20261127T214014Z-system-analyst-observation-fae98990
kind: observation
by: system-analyst
at: 2026-11-27T21:40:14.682Z
verified_by: 
confidence: high
refs:
  - FEAT-001
  - FEAT-003
  - req:FR-02
  - req:NFR-10
  - ADR-0006
  - ADR-0007
supersedes: 
seal: sha256:1eb501c1392190d009257545192302dade8bc54c8f2b2cfd8ee34bad387771af
---

BLOCKED (SA-Q1), returned to BA/PM, copy to Architect. A business rule contradicts the acceptance criteria, and the accepted ADRs repeat the contradiction. Tickets for the import path cannot reach Ready until it is resolved.

- FR-02 (design 14): imports are all-or-nothing, and "unmapped rows go to unknowns".
- FEAT-003 acceptance: given 1 unmappable row, no new version AND the row is listed in unknowns.yaml.
- ADR-0006: an unmappable row "refuses the whole import (exit 2) ... unmapped identifiers are recorded in unknowns.yaml".
- NFR-10: any validation failure leaves the book unchanged. FEAT-001 acceptance: a command that exits 2 changes no file in the book (byte compare). ADR-0007: exit 2 covers "refused import"; "the book is unchanged (NFR-10)".
- So one refused import cannot both write unknowns.yaml and leave the book byte-identical. The same applies to storing the raw file in imports/.

Options, for BA/PM to choose (the analyst does not decide):
(a) A refused import exits 2 and writes nothing. The unmapped identifiers appear in the dry-run result and the JSON errors (row and line). Queuing them in unknowns.yaml is a separate successful write, if the owner wants it.
(b) Exempt the unknowns queue from NFR-10's "unchanged": a refused import writes only unknowns.yaml, as its own ledger entry. This needs NFR-10, FEAT-001 acceptance and ADR-0007 reworded.
(c) Reword FEAT-003 acceptance to "the row is reported as unknown" (output only).
Design 8.1 already runs import as a dry run first, which fits (a) or (c).
