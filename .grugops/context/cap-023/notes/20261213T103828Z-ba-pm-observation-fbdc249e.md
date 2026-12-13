---
id: 20261213T103828Z-ba-pm-observation-fbdc249e
kind: observation
by: ba-pm
at: 2026-12-13T10:38:28.458Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - ADR-0017
  - EPIC-001
  - FEAT-004
  - 20261213T103354Z-architect-design-observation-1fc8e340
supersedes: 
seal: sha256:043363d37fdb14fb60b06f77767d3581c6f60d2ffd75b4504afea49748ca2872
---

# BA/PM: decision 15 test touch points re-read at local main 0970f127; three breach pins the ADR list misses

Code and tests read only. No tests run, no code changed.

- `test/core/compute/figures.test.ts` holds FIVE `toEqual` pins on a four-field breach entry, not the two ADR-0017 Consequences (cap-023-arch) and observation 1fc8e340 name: lines 356 (`drift_rel`), 375 (`drift_abs`), and also 685 (`cash_excess`), 763 (`drift_abs`) and 789 (`cap_at_market`). Each gains `sector: null, country: null` under decision 15 (a). Its `limits` pin is at line 582.
- `test/cli/compute.test.ts`: `KEYS` at line 73 (used at 677 and 688), `cash_excess` entry at 228, `data.limits` pin at 496, text `limits:` pin at 509 (unchanged). Line 197 filters breaches by `type` and is not affected.
- `test/cli/compute-golden.test.ts`: four breach pins at 102, 162, 183 and 195, as the Architect listed.
- Not affected: `test/cli/compute-heap.test.ts`, `test/cli/book.test.ts`, `test/cli/cap129-command-listings.test.ts`, `test/kit/role-files.test.ts` pin no breach entry, `limits` or `data` key set.
- Total: 13 pins plus the three golden JSON files and `example.golden.txt`, plus `docs/commands.md`. Recorded in CAP-023 Dependencies as E-1 to E-5 for the owner's sign-off by name before merge.
- Policy limits in the test helpers and fixtures are 0..1 numbers (`test/fixtures/policy/valid.yaml` has `sector_max: 0.25`), consistent with decision 15 (b): the three new `limits` fields are never `null` under policy schema 1.
