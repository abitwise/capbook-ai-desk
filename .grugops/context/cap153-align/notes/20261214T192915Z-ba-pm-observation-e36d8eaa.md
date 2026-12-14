---
id: 20261214T192915Z-ba-pm-observation-e36d8eaa
kind: observation
by: ba-pm
at: 2026-12-14T19:29:15.638Z
verified_by: 
confidence: high
refs:
  - CAP-150
  - CAP-153
  - CAP-154
  - CAP-155
  - CAP-156
  - CAP-157
  - EPIC-001
  - ADR-0035
  - NFR-15
  - ADR-0001
  - c75ee075
  - 61c2e70f
supersedes: 
seal: sha256:5d996fcf8616feba46885e8f206c5c7a608d25a6eb5f228e2ab9c13fef38384a
---

BA/PM cap153-align: the CAP-150 children now follow the ADR-0035 §4 breakdown (ADR Proposed, Architect note c75ee075). Planning files only; no code was touched.

Pieces and tickets:
- P1 = CAP-154 (Ready, unchanged column). Only its ADR-alignment lines were edited. The Tech Lead plan section (99e544dd, note 41d78475) is untouched.
- P2 = CAP-153, re-scoped (Backlog). It covers only the helper test/helpers/fixture-cache.ts and the guard test/build/fixture-cache.test.ts. It has no consumers and 0 E-lines. Size L to M; level senior. Base is current main, with no dependency on CAP-151, CAP-152 or CAP-154. It keeps the guard criteria: a key-input change misses (all 9 KEY_INPUTS of §1.3), a corrupt entry is a miss, a symlink or a leak throws. It adds the restore, atomic-store, store-failed/off, size-bound and contract-guard criteria, and QE mutants. It meets the DoR and stays in Backlog only because Ready is 8/8.
- P3 = CAP-155, new (Backlog). Builders for compute-heap, run-heap, positions-diff-heap and prices-heap. 4 E-lines. After CAP-152 and CAP-153. Size L (provisional); about 33 s warm (03b48cc1).
- P4 = CAP-156, new (Backlog). parse-work-write, parse-work-write-p4b and instruments-heap, plus a minimal-master builder. Up to 3 E-lines, since a file whose bytes differ is not edited. After CAP-152, CAP-153 and CAP-155. Size M.
- P5 = CAP-157, new (Backlog). The positions-import-heap books. 1 E-line. After CAP-152, CAP-153 and owner item OI-2. Size M; about 165 s warm. It fails the DoR: the missing input is the owner's OI-2 answer. A "no" withdraws the ticket.
- P6 = the Orchestrator's gate procedure. No ticket. It follows CAP-154 and OI-1.

Each of CAP-155 to CAP-157 carries:
- its E-line count and dependencies;
- per-file timing, alone on one core under the suite lock: base, cold (new empty CAPDESK_FIXTURE_CACHE_DIR) and warm. The warm time must beat base; the cold time is recorded only; a total warm saving below half the estimate goes back to the Tech Lead;
- the two-cold-run determinism check of §1.7 item 4;
- sha256 equality with the base bytes;
- QE mutants on a warm cache, with a "miss" logged for the affected fixtures.

CAP-150:
- The children table is aligned.
- Criterion 1 (T1 at most 1200 s, warm) is held on the parent, measured once CAP-151 to CAP-156 have merged, plus CAP-157 if OI-2 is yes. T1 cold is recorded; T2 is always cold and recorded (about 1770 to 1790 s).
- OI-1 (the ADR-0035 §3 AGENTS.md text, to sign before the first T1 gate) and OI-2 (the CAP-123 criteria 1 and 2 reading) are recorded as open owner questions.
- The parent closes when CAP-151 to CAP-156 are Done, CAP-157 is Done or withdrawn, and P6 is in place.

CAP-154, aligned with the ADR without contradicting it:
- Triggers are computed per file at HEAD (import closure plus fixed paths), not from a hand list. Criteria 2, 3 and 10 now carry the pinned minimum closures, the fail-closed forms and the version.ts mutant.
- T2 always runs on a new, empty cache directory. T1 may run warm. OQ-154-2 and OQ-154-3 are answered by the ADR.
- Criterion 1 now records the first T1 run against 1200 s with the trigger state named (§4 P1). The ticket no longer waits in review for the cache tickets.
- The gate text is CAP-150 OI-1, signed before the first T1 gate. AGENTS.md is not in the ticket's diff.
- vitest.config.ts is 1 E-line.
- Open for the Tech Lead: the plan line "Criteria 1, 4 and 10 are measured later ... on a tree with CAP-151 to CAP-153" predates this alignment.
