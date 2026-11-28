---
id: 20261128T181856Z-ba-pm-observation-6771acb5
kind: observation
by: ba-pm
at: 2026-11-28T18:18:56.471Z
verified_by: 
confidence: medium
refs:
  - CAP-007
  - CAP-010
  - CAP-011
  - CAP-015
  - CAP-017
  - CAP-018
  - CAP-019
  - CAP-020
  - CAP-026
  - CAP-027
  - CAP-030
  - CAP-046
  - CAP-055
  - ADR-0002
  - ADR-0006
  - ADR-0007
  - 20261128T181850Z-ba-pm-decision-eac52057
supersedes: 
seal: sha256:f9e8cda4f42e769b90a01649daa078db69d306123c5e546e173a0c9b8be66c44
---

BA/PM, gf-plan10, observation: open items found while folding gf-arch18, gf-arch19 and the CAP-006 run-start advisory. None blocks analysis of any ticket.

UNKNOWN - verify, written into the tickets:
- Account-id format. BA/PM found no account-id pattern in ADR-0006, ADR-0014 or ADR-0026. Account ids come from argv (--account) and the CSV account column, so whether one may hold a pipe, U+202E or another set member is undecided. CAP-015 c7, CAP-017 c24, CAP-020 c19, CAP-030 c9 and CAP-046 c8 hedge with "if account ids accept them", as the Architect's D2 did. Owner: architect-design, if a pattern is wanted.
- Sleeve-id pattern (CAP-010 c14) and exposures.country key rule (CAP-011 c9). Neither is visible in ADR-0006, and both are hedged in the test notes.
- JSON row-error locator for CAP-019: line or a field path such as [3].quantity. Open for CAP-019 analysis (Architect, gf-arch18).
- Markdown renderer behaviour (CommonMark backslash, GFM pipe escape) is unverified (Architect, gf-arch18). Noted in CAP-026, CAP-027, CAP-030 and CAP-046.
- zsh quoting of the exact commands was not measured (CAP-017). The ADR-0016 macOS CI job can settle it.
- Whether verify accepts a status pack holding a line shaped like a pack section marker (CAP-027 c12). If not, the fixture is an artifact proposal with the same bytes.

For the Orchestrator and the owner:
- CAP-007 (Ready for Dev) was not in this brief and was not edited. gf-arch18 says YAML writers that merge before CAP-055 build against the rule, and the second to merge regenerates golden YAML. CAP-055 Dependencies now names CAP-007 for that. The CAP-007 Tech Lead plan may want the same line.
- CAP-055 sits in Backlog with Ready at its WIP limit of 8, and it now gates CAP-011 (Ready) as well as CAP-017 and M0 exit. It should be pulled as soon as CAP-006 merges.
- CAP-018's front matter said size S against a body recording M since gf-plan4. It is now M. No board change is needed, because the board carries no sizes.
- Tooling hazard reconfirmed: a typed backslash-u-4-hex is decoded in tool parameters. This pass wrote no escape by hand.
- A grep only catches decoded members of the set. It cannot catch a decoded printable character such as U+00E9 (Architect, gf-arch19). The remaining raw U+00E9 in CAP-055 c1 and CAP-017 c23 is intended. Whether other tickets were hit by a decoded printable escape is UNKNOWN - verify.
