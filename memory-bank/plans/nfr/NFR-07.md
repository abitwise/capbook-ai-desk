# NFR-07 Bounded context
_Source: design §14 NFR-07, §6.2, anti-goal 5. Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** scalability (context size)
- **Target:** after three simulated years of normal use, every context pack is within its role's budget; nothing required is dropped.
- **Applies to:** `capdesk context` for every role (ADR-0008). M0 roles from M0; later roles as they arrive.
- **Verified by:** M0 — golden packs and a property test over generated books of growing size; M5 — the three-year core-only simulated run (§15).
- **Owner:** qe-e2e; budgets set by architect-design.
- **Milestone:** M0 (M0 roles), M5 (full).
- **Evidence:** none yet. Budget numbers are `UNKNOWN - verify` until measured.
