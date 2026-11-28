# NFR-04 Safety of unattended runs
_Source: design §14 NFR-04, §10.4, §11, anti-goal 8. Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** security
- **Target:** under the `monitor` profile no core command modifies policy, positions, instruments, journal, lessons or profile; any change made outside the core is reported by `doctor`.
- **Applies to:** the guarded writer in `src/core/book` (ADR-0004). M0 implements `interactive` and `readonly` and the out-of-band detection; `monitor` arrives in M2.
- **Verified by:** profile tests — every mutating command attempted under `readonly` (M0) and `monitor` (M2) is refused with exit 2 and the book is unchanged; `doctor` tests for each finding code.
- **Owner:** security-nfr.
- **Milestone:** M0 (readonly + doctor), M2 (monitor).
- **Evidence:** none yet.
