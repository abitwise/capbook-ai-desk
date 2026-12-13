---
id: 20261213T130934Z-security-nfr-decision-a1f8d461
kind: decision
by: security-nfr
at: 2026-12-13T13:09:34.020Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-041
  - CAP-043
  - ADR-0031
  - ADR-0012
  - ADR-0005
  - NFR-01
  - NFR-02
  - NFR-09
  - NFR-14
  - branch:grugops/ticket-to-pr-CAP-039
  - commit:9beae704
  - branch:grugops/qe-CAP-039
  - commit:1e36a425
  - 20261213T130917Z-security-nfr-observation-ad8cd6fe
  - 20261213T132000Z-orchestrator-decision-18805a45
  - 20261213T130302Z-qe-e2e-decision-2ca85bff
  - memory-bank/plans/tickets/CAP-039.md
supersedes: 
seal: sha256:bab809d38c239bcb0700fd7d234e027814ee7b89a19d27f9441d21c3c1f93089
---

# Security/NFR: CAP-039 PASS_WITH_RISKS; no required fix; In Security/NFR to Ready for UAT

Routed by Orchestrator note 18805a45. Reviewed dev 9beae704 plus QE 1e36a425 at ASVS L1, `block_on: high`. Evidence, checklist and the named-owner risks are in observation ad8cd6fe. The ticket's `## Scope` and its Test notes (speed bump, not a boundary) are authoritative.

## Result: PASS_WITH_RISKS
- **Required fixes for CAP-039: none.** No finding at or above `block_on` (high). No `finding` note is published.
- **Ask-rule `Bash(capdesk *--approval*)`: accepted as designed** (ADR-0031 d3).
  - It covers every gated apply that can succeed. The approval flags are long-only, with no alias or env source, and the core refuses a gated write without them.
  - It covers the only invocation form the kit writes.
  - Per the vendor docs, it prompts in every mode, `bypassPermissions` and auto included, and is denied (fail closed) under `dontAsk` and `-p`.
  - It is not re-rated. Residual R1 (evasion forms; settings edit under `bypassPermissions`) is accepted, owner architect-design.
- **QE G3 (unvalidated kit paths): not required in CAP-039; a CAP-041 condition.** Probe: the guarded writer's `spellingFault` refuses every escaping path the generator can emit (`..`, absolute, backslash, `.git`). The two names it accepts stay inside `.claude/skills/`. Condition: CAP-041 writes every generated path through `pathProblems` and tests a `../` kit key. Severity overridden from L1-high to LOW (no write in CAP-039, trusted source), owner tech-lead.
- **Compound line with no unit test: INFO, accepted.** A unit test would only test our model of the splitter, and the docs state the behavior. Ask: one `cd <book> && capdesk ... --approval-file=...` line in the CAP-043 H3 live check (owner qe-e2e).
- **Generated AGENTS.md / CLAUDE.md / subagents / skills:** no secret, no new data exposure, no instruction in a comment. They hold allowlisted names and escaped `job`/`description`. The kit copy is first-party text.
- **Compliance hand-off: not needed.** `compliance_regime` is empty, and the generator handles kit text only, with no personal or financial data.

## NFRs
NFR-01 PASS, NFR-09 PASS, NFR-14 no exposure here (CAP-041). NFR-02 `UNKNOWN - verify`: the CAP-043 preflight (H1-H4 plus the proposed H5 for double-quoted front-matter keys) is the only check of the two live-harness silent failure modes.

## Not verified (`UNKNOWN - verify`)
- the full gate run and coverage (gate step);
- the ask-rule's live effect and the compound-line case (CAP-043);
- double-quoted keys on Claude Code (H5);
- whether `doctor` reports a changed `.claude/settings.json` (CAP-041).

## Board
CAP-039 In Security/NFR to Ready for UAT (WIP 1/2 to 0/2; Ready for UAT 0/4 to 1/4). Next: UAT Planner.

## Hand-offs (for the Orchestrator's queued BA/PM housekeeping)
- **CAP-041 Board note:** R2 condition (writer path check plus `../` test) and the `doctor` settings-drift question.
- **CAP-043 Board note:** a compound line in H3, and the "don't ask again" observation in the interactive check, beside H5.
