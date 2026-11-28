---
id: 20261127T214007Z-system-analyst-observation-17137526
kind: observation
by: system-analyst
at: 2026-11-27T21:40:07.270Z
verified_by: 
confidence: medium
refs:
  - FEAT-001
  - FEAT-005
  - req:NFR-04
  - req:NFR-10
  - ADR-0004
  - ADR-0006
  - ADR-0007
supersedes: 
seal: sha256:1e35c877c9f56d08f5d431e10f4bb751d13dea8e17ca82c716c24010729f6076
---

M0 behavior map, part 4: core write path, ledger, doctor, runs, exit codes (FEAT-001, FEAT-005). Structure follows ADR-0004, ADR-0006 and ADR-0007. The edge table is in FEAT-001.md under `## Behavior`.

WRITE PATH (guarded writer, ADR-0004): profile check -> lock -> validate the whole change set (fail: exit 2, 0 bytes changed, field named) -> write -> ONE ledger entry per command listing all files -> commit only the ledgered paths. Observable: +1 entry, +1 commit, `doctor` exit 0. Git failure -> files and ledger stay consistent, `doctor` shows UNCOMMITTED, the next write commits them, exit 1. Crash before the ledger append -> `doctor` shows the files; the owner reverts or adopts.

DOCTOR / ADOPT. Codes: CHAIN_BROKEN, FILE_MODIFIED, FILE_MISSING, FILE_UNTRACKED, OWNER_EDIT, UNCOMMITTED, INSTALL_DRIFT; exit 2 on any finding. An allowed hand edit of strategy.md also exits 2 until adopted, so tests expecting a clean doctor after one must adopt first.
Proposed, not in ADR-0004, UNKNOWN - verify (Architect): `ledger adopt` refuses position versions and imported files (invariant 2), and refuses a file that fails its schema.
Open: whether writes are blocked while an out-of-band edit is pending (SA-Q10); policy citations after a strategy.md edit (SA-Q11).

RUNS. `run start` -> manifest status open; packs, artifacts and verdicts are added; `run finish`; `run status` = finished + verified artifact. Harness and model are declared by the Desk Lead. A run left open, or a second run start: SA-Q19. In setup, `init` precedes `run start`.

EXIT CODES. ADR-0007 settles the M0 mapping: 0 ok; 1 I/O, git, lock, internal; 2 every validation failure, including doctor findings, refused import, verify fail, profile denial, pack over budget; 10 unused in M0. Still open: the code for a --book that is not a book; compute with no position version. An import with unmapped rows is exit 2, but whether it writes unknowns.yaml is BLOCKED (SA-Q1).
