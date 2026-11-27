# NFR-10 Failure behaviour
_Source: design §14 NFR-10. Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** reliability
- **Target:** any validation failure leaves the book unchanged and gives a specific, readable error (stable code, file, line or field, and a hint where one exists); exit code 2.
- **Applies to:** every command that writes (ADR-0004 validates the whole change set before writing); error shape in ADR-0007. A crash mid-write is detected by `doctor`, not prevented.
- **Verified by:** for each validation path, a test asserting exit 2, the error code, and an unchanged book (file hashes and ledger before = after).
- **Owner:** tech-lead.
- **Milestone:** M0 onward.
- **Evidence:** none yet.
