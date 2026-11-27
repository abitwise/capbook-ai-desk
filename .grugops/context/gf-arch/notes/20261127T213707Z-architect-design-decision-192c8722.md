---
id: 20261127T213707Z-architect-design-decision-192c8722
kind: decision
by: architect-design
at: 2026-11-27T21:37:07.422Z
verified_by: 
confidence: high
refs:
  - WF-00
  - memory-bank/greenfield-plan.md
  - O-3
  - O-4
  - O-5
  - O-6
  - O-7
  - O-8
  - O-9
  - O-10
supersedes: 
seal: sha256:8ad0052040893ca68eee4c0562c4c965a27b58aae2a0c057f67f51896b279660
---

Open items O-3..O-10 (greenfield-plan §8, design §18 "Left to the builder") are deferred to the milestone that first needs them. None is decided here.

- O-3 default price provider -> M2 (price provider is M2 scope). M0 works with `manual` prices only (ADR-0006).
- O-4 fundamentals adapter for screening (whether/which) -> M4 (exploration).
- O-5 named screening metrics and currency/period normalisation -> M4.
- O-6 fund look-through exposures -> M0 uses the design default: owner-confirmed exposures in instruments.yaml, gaps reported as coverage (ADR-0006). Any automated source is revisited at M4 together with O-4.
- O-7 packaging and distribution per harness, and whether the CLI ships on npm -> M6 (installer/uninstaller), publication at M7. M0 generates adapters with `capdesk adapter generate` from a checkout (ADR-0005, ADR-0007). npm availability of the name `capdesk` is UNKNOWN - verify.
- O-8 severity mapping per rule and preset default thresholds -> M2 (signal rules). The M0 preset carries only the policy fields schema 1 has in M0.
- O-9 reference model for OpenCode and Pi conformance -> M6.
- O-10 conformance and agent-evaluation scenario format -> M6. The M0 acceptance run is a documented checklist judged on book state (§15), owned by qe-e2e.

Also owed before M1 (not an O-item): the solver rounding rule, per ADR-0002 Consequences.
