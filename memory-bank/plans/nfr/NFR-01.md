# NFR-01 Determinism
_Source: design §14 NFR-01, invariant 3. Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** reliability (reproducibility)
- **Target:** the same book and policy version give byte-identical computed output (`compute`, `render`) and context packs, on every supported Node version and OS, whatever the clock, time zone or locale.
- **Applies to:** `src/core/model`, `src/core/context`, `src/core/artifacts`; every M0 computed block and pack. Not to audit timestamps (ledger `at`, manifest times).
- **Verified by:** ADR-0002 lint rules; golden files on the example book; determinism test across TZ/locale/faked clock; the ADR-0016 CI matrix (Node 24.11.0 on Linux; Node 24.x and 26.x on Linux and macOS); input-shuffle property test.
- **Owner:** tech-lead (enforcement in code review and CI); security-nfr checks at the gate.
- **Milestone:** M0 onward.
- **Evidence:** none yet — no code exists.
