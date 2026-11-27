---
id: 20261127T225745Z-architect-design-decision-b7118784
kind: decision
by: architect-design
at: 2026-11-27T22:57:45.137Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - ADR-0021
  - ADR-0012
  - ADR-0024
  - ADR-0008
  - ADR-0026
  - CAP-006
  - CAP-033
  - CAP-051
  - CAP-027
  - CAP-009
  - NFR-07
  - memory-bank/30-architecture.md
supersedes: 
seal: sha256:e963939c4b30567b093b831f08d9f176d71fb3abdfa71b23e6af76d9a6f7c95c
---

CAP-006 Tech Lead open items, the CAP-033 code, the adopt consistency and the Compliance budget. ADR-0007, ADR-0021, ADR-0012, ADR-0024 and ADR-0008 amended; edits marked "(gf-arch8)".

1. USAGE CODES RATIFIED, no renames (ADR-0007): COMMAND_UNKNOWN 2, FLAG_UNKNOWN 2, FLAG_VALUE_INVALID 2, ARGUMENT_UNEXPECTED 2, ARGUMENT_MISSING 2, AS_OF_INVALID 2, PROFILE_INVALID 2, INTERNAL_ERROR 1. They follow the existing <NOUN>_<STATE> pattern. CAP-006 seeds them as planned.

2. --as-of MISUSE reuses FLAG_NOT_APPLICABLE, field as-of. Rule written into ADR-0007:
- FLAG_UNKNOWN = a flag this command's option set does not define at all (strict parse), e.g. `ledger adopt --run R`.
- FLAG_NOT_APPLICABLE = a defined or global flag used where it has no meaning.
- APPROVAL_NOT_APPLICABLE stays as it is.

3. CONTRACT MODULES: src/core/codes.ts and src/core/result.ts at the root of src/core, as planned.
- Leaf modules: they import nothing from src/core except each other.
- src/core/** lint tier.
- Exported from src/index.ts when the library first exports a command.
- Not src/core/model (maths), not src/cli (the library returns results without the CLI).
- memory-bank/30-architecture.md gains the bullet.

4. `artifact submit --dry-run` ON AN UNGATED KIND (status-pack, compliance-verdict): FLAG_NOT_APPLICABLE, field dry-run, hint "this kind is not gated; submit it without --dry-run". No new code. Answers the CAP-033 UNKNOWN - verify.

5. RUN_FLAG_REQUIRED AND `ledger adopt`: adopt is EXEMPT (ADR-0024 decision 4 confirmed). It takes no --run, is never refused RUN_FLAG_REQUIRED or VERDICT_REQUIRED, and records run: null. The rule 5 sentence in ADR-0021 and the gf-arch4 bullet in ADR-0012 now state the exception inline, and ADR-0024's status points to both, so no ADR reads otherwise. CAP-051's open question is answered (BA/PM may drop it from the ticket).

6. COMPLIANCE BUDGET: 24 KiB is likely too small; raised to 32 KiB (ADR-0008 table and reasoning; ADR-0021 rule 3 follow-up closed).
- Setup gate 1 puts five required proposals before Compliance at once: instruments, policy, strategy, digest, profile, plus the charter and verify results.
- A planning estimate, not a measurement: about 18 to 28 KiB required. So 24 KiB would often force a split into two verdicts on every setup.
- 32 KiB equals the Bookkeeper and Portfolio Analyst budgets, and is below the Strategist's 48 KiB, which holds the same texts plus presets.
- The split fallback stays; strategy and policy stay in one verdict. Still UNKNOWN - verify until CAP-027 / CAP-043 measure.
- CAP-027 criteria 2 and 4 say "within 24 KiB" and need BA/PM to change them to 32 KiB.
