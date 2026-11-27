# NFR-13 Platform support for the core
_Source: design §18 call 2 ("Node 22+"); ADR-0001. Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** portability (runtime)
- **Target:** the core runs and passes its full test suite on Node >= 22.13 (the Node 22 floor), Node 24 and the current release, on Linux and macOS. Windows: `UNKNOWN - verify` — no design statement; owner to decide.
- **Applies to:** `engines` in `package.json`; the CI matrix; path handling in `src/core/book` (POSIX paths inside the book).
- **Verified by:** CI matrix (ADR-0001).
- **Owner:** tech-lead.
- **Milestone:** M0 onward.
- **Evidence:** none yet. Node 22 reaches end of life on 2027-04-30 (Node release schedule); raising the floor before M7 is an owner question.
