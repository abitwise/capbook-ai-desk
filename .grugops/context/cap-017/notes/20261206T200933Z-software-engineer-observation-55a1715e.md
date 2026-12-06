---
id: 20261206T200933Z-software-engineer-observation-55a1715e
kind: observation
by: software-engineer
at: 2026-12-06T20:09:33.941Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - 20261206T193411Z-architect-design-decision-0be47742
  - 20261206T193427Z-architect-design-observation-36cee3a4
supersedes: 
seal: sha256:7f2238b136870b22b0a2c1f95fdddf9d172ba687e650da6d3b0aa2090e6afceb
---

Software Engineer (senior), subtask cap-017-r2. Deviations and work left.

- Deviation: the Architect asked for OUT_OF_BAND_PENDING on the core and the CLI AMBIGUOUS_ID cases. The core (`importPositions`) does not raise that warning, because it comes from the CLI's out-of-band scan. So only the CLI G-2 cases assert it, and the core case asserts the rest. Nothing about the behaviour changes.
- docs/commands.md was already not prettier-clean at 182f3d4. I did not reformat it, to keep the diff small.
- For BA/PM: the criteria fold should match the built form, `'--account=<v>'` quoted (`=` is not in the bare set). For example: `capdesk positions import import.csv '--account=A' '--as-of=2026-11-27' --dry-run`.

Not checked: zsh and shells other than dash for the round-trip (UNKNOWN - verify). The CAP-022 branch was not touched or rebased against. The Architect's open question, whether other master readers pick the first entry for a repeated id, was not looked at.
