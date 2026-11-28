# NFR-05 Quiet monitoring
_Source: design §14 NFR-05, §9.3, G3. Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** reliability (signal quality)
- **Target:** an unchanged portfolio produces no new notification on consecutive scans.
- **Applies to:** `signals scan`, fingerprints, the notifier (M2).
- **Verified by:** simulated-time test: seven simulated days produce exactly the expected notifications (M2 exit); idempotent-scan property test.
- **Owner:** qe-e2e.
- **Milestone:** M2. Not applicable to M0.
- **Evidence:** none yet.
