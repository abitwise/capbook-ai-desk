# NFR-14 Untrusted input handling in the core
_Source: design §11 "Untrusted input", §4 invariant 1. Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** security
- **Target:** imported files, supplied datasets and submitted artifacts are only ever parsed against a schema, never executed or used as paths outside the book; no core write lands outside the book root; YAML parsing allows no custom tags; no code connects to a broker.
- **Applies to:** `positions import`, `artifact submit`, `policy set`, `prices set`, adapter generation; the guarded writer (book-relative paths, no `..`, symlinks out of the book refused).
- **Verified by:** tests with hostile inputs (path traversal, symlinks, YAML tags, oversized files, CSV formula cells kept as text); agent-evaluation injection cases (§15) for the kit side.
- **Owner:** security-nfr.
- **Milestone:** M0 onward.
- **Evidence:** none yet.
