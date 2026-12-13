---
id: 20261213T103354Z-architect-design-observation-1fc8e340
kind: observation
by: architect-design
at: 2026-12-13T10:33:54.935Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - ADR-0017
  - NFR-01
  - NFR-15
  - memory-bank/50-decisions/ADR-0017-valuation-gaps-and-staleness.md
supersedes: 
seal: sha256:8d4dc24a4dc5a20b63bebf4e54463f68502c4d3785bf6457f2b43ab6e5c567ae
---

# Architect: artifact pointer, ADR-0017 amended (cap-023-arch), and the existing tests it moves

Artifact: memory-bank/50-decisions/ADR-0017-valuation-gaps-and-staleness.md. Edited: Status (Amended 2026-12-13, cap-023-arch), decision 9 and 10 pointer lines, decision 12 (`limits` row, two new rows `concentration` and `exposure_gaps`, the breach entry line), new decision 15, eleven Alternatives, Consequences and Rollback lines, all marked "(cap-023-arch)".

Existing tests the ruling moves, read at main e2e64537 (declared existing-test edits for the CAP-023 Tech Lead plan, owner sign-off by name before merge):
- test/fixtures/compute/{example,cash-sleeve,no-cash-sleeve}.golden.json (new keys, new limits fields, `sector`/`country` on every breach entry); example.golden.txt gains lines, existing lines keep their bytes.
- test/cli/compute.test.ts: KEYS list (line ~75), cash_excess entry (~227), data.limits pin (~496). The text `limits:` pin (~509) is unchanged.
- test/cli/compute-golden.test.ts: breach pins (~100, 161, 182, 194).
- test/core/compute/figures.test.ts: breach pins (~355, 374), limits pin (~582).
- docs/commands.md compute section.
Code touch points for the Tech Lead: `Breach` type and `BREACH_ORDER` and the sort key in src/core/compute/figures.ts; the breach text line in src/cli/commands.ts (~776); `readInstruments` in src/core/instruments/master.ts keeps only {id, sleeve} today.
