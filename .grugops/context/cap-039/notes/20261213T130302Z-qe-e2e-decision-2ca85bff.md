---
id: 20261213T130302Z-qe-e2e-decision-2ca85bff
kind: decision
by: qe-e2e
at: 2026-12-13T13:03:02.471Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-043
  - ADR-0031
  - ADR-0005
  - ADR-0028
  - NFR-01
  - NFR-02
  - NFR-09
  - branch:grugops/qe-CAP-039
  - commit:1e36a425
  - commit:9beae704
  - 20261213T130300Z-orchestrator-decision-d1745330
  - 20261213T125401Z-software-engineer-decision-9e74caa3
  - 20261213T130256Z-qe-e2e-claim-6ca38025
  - 20261213T130256Z-qe-e2e-observation-c257ac3f
  - 20261213T130256Z-qe-e2e-observation-bcfc2306
  - memory-bank/plans/tickets/CAP-039.md
supersedes: 
seal: sha256:c5f97d5b813bb3bbfc4a5d47ef20c4dfd29b97f1ce3bc5b542369f0a4abb9f8c
---

# QE/E2E: CAP-039 PASS; engineer's three departures accepted; In Review to In Security/NFR

Routed by Orchestrator note d1745330. Judged against criteria 1 to 11, ADR-0031, ADR-0005 and ADR-0028, at ticket branch 9beae704 plus QE branch `grugops/qe-CAP-039` 1e36a425. The ticket has no `## Acceptance scenarios` block, so criteria 1 to 11 are the contract. The ticket's universal-header `## Scope` and its Test notes security trigger are authoritative. Its risks are in Test notes (speed bump, not a boundary).

## Verdict: PASS
- Every criterion has a passing test: 52 + 47 from the engineer, 38 from QE.
- Results by criterion:
  - criteria 1, 4, 5, 10 and 11: golden plus structure tests;
  - criterion 2: repo scan;
  - criterion 3: exact bytes, 16 apply lines plus the global-flag and `FOO=1` lines match, 8 no-approval lines do not;
  - criterion 6: 4 engineer cases plus 9 strict QE cases, each naming file and key;
  - criterion 7: 5 agent files, keys, `description` = `job`, including under escapes, pointer only;
  - criterion 8: 33 checker cases plus the G7 edges, plus 15 adversarial forms, in the safe direction;
  - criterion 9: mapping plus refusals plus the no-LF skill.
- No product failure, so not BLOCKED_NEEDS_FIX. Gaps G1 to G6 are INFO, in claim 6ca38025; none blocks.
- Golden hand-check: the AGENTS.md record equals the Tech Lead's W-1 byte for byte, and the settings record equals ADR-0031 decision 3.

## The engineer's departures (note 9e74caa3)
1. **Lexer-only strict YAML forms: ACCEPT.**
   - All 9 role-files-qe strict cases refuse with the right key.
   - Widening `PLAIN_VALUE` is caught by 10 QE tests.
   - On 15 forms outside both fixture tables, the reader never accepts a file either merged checker refuses. It is stricter on leading-zero and octal budgets and single-quoted keys, which is the allowed direction.
   - Caveat G1: the refusal key is misattributed for quoted or `?` keys.
2. **Criterion 2 exemptions: ACCEPT.**
   - Root `.claude/` and `.agents/` hold the factory's grugops files.
   - Every generated name carries `capdesk`, so a leaked generated file at the root is still caught.
   - `kit/workflows/` holds source skills no harness discovers (ADR-0005 rule 3 "discoverable"). Without that exemption, criterion 2 fails once CAP-036 lands.
   - Residual: a non-capdesk stray file in root `.claude/` would pass. The criterion 2 wording is for BA/PM (Tech Lead flag, still open).
3. **Criterion 7 skipping the `---` line: ACCEPT.**
   - A literal reading cannot be met: four role bodies use `---` as a rule line, and criterion 7 itself requires the `---` fences.
   - Empty lines are skipped too, as they must be.
   - Every other non-empty body line is checked.

## Double-quoted front-matter keys (`UNKNOWN - verify`)
These belong in the CAP-043 preflight, not this ticket (G4): an H5 beside H1 to H4. The ticket mandates `stringifyBook`, and YAML 1.2 reads the keys identically. Whether Claude Code reads them is a live-harness fact. If H5 fails, the remedy is an ADR-0031 decision 2 amendment and a regenerated golden.

## Not verified here (`UNKNOWN - verify`)
- The full gate run and coverage (the gate step's job).
- The ask-rule's live effect (CAP-043 H1 to H4).
- The double-quoted keys on Claude Code (H5, proposed).

## Board
The ticket names a security trigger (criterion 3, the ask-rule), so CAP-039 moves In Review → In Security/NFR (WIP 0/2 → 1/2). Next: Security/NFR (cap039-sec) on the ask-rule, the generated settings, and G3.

## Hand-offs
- **Orchestrator / BA/PM:** H5 on CAP-043 (G4); criterion 2 wording.
- **Security/NFR:** G3 (path validation; writer `PATH_REFUSED` as the control); ADR-0031 d3 compound-line coverage is untested in unit.
- **CAP-041 / CAP-040:** G2 (no desk-lead role); G1 if kit.ts is reused.
