# NFR-06 Cost
_Source: design §14 NFR-06, §8.3, §13. Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** cost
- **Target:** the daily scan uses no model tokens; unattended agent runs per week are capped by configuration.
- **Applies to:** stage-1 scan (core only), the scheduler wrapper and its run cap (M2).
- **Verified by:** the scan runs with no harness installed; a test that the wrapper refuses to launch stage 2 past the configured cap.
- **Owner:** tech-lead.
- **Milestone:** M2. Not applicable to M0.
- **Evidence:** none yet.
