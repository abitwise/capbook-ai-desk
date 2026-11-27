---
id: 20261127T214014Z-system-analyst-decision-12583052
kind: decision
by: system-analyst
at: 2026-11-27T21:40:14.734Z
verified_by: 
confidence: medium
refs:
  - FEAT-003
  - EPIC-001
  - req:FR-02
  - ADR-0006
supersedes: 
seal: sha256:eae74a02fa20147cfde2144ed0ad610227678341662bcfa49697ae0e6d926bf0
---

JSON import and the M0 exit (gf-product open item 2), behavior reading.

Resolved for the exit: JSON import is NOT inside the M0 exit criterion. Design 17 names "positions (manual and CSV)" for M0. The exit (setup to a verified status pack on the example book, 3 runs) does not depend on the import format; a CSV export, or manual adds, carry it. JSON behaves the same as CSV: the same mapping contract, all-or-nothing, unknowns, saved mappings, account scope. Only the parser differs, so it adds no new flows to map.

Not resolved, and left to BA/PM sequencing (no owner decision needed): FR-02 still requires JSON by the first public release, and no later epic holds it. If it stays in FEAT-003 it is an EPIC-001 ticket off the exit path. Otherwise it moves to a later epic before EPIC-008. Either way, the importer interface (FEAT-003 scope) should take JSON as a second implementation of one mapping contract, so both formats share one set of acceptance cases.
