# NFR-03 Auditability
_Source: design §14 NFR-03, invariant 4, §9.5. Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** observability (audit trail)
- **Target:** every artifact cites its run manifest and context pack; every signal and decision cites its inputs; every core write is in the hash-chained ledger.
- **Applies to:** artifacts (front matter `run`, `context_pack`, ADR-0006), computed blocks (input refs, ADR-0003), run manifests, the ledger (ADR-0004). Signals and decisions from M1/M2.
- **Verified by:** `verify` refuses an artifact without the required front matter; tests that every manifest names each role's pack id; `doctor` chain check.
- **Owner:** tech-lead.
- **Milestone:** M0 onward.
- **Evidence:** none yet.
