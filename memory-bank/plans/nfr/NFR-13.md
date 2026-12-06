# NFR-13 Platform support for the core
_Source: owner decisions 2 to 4 of 2026-11-27 (context `owner-decisions`); ADR-0016, which supersedes the ADR-0001 runtime and CI rows. Added 2026-11-27 by architect-design (gf-arch); target amended 2026-11-27 by architect-design (gf-arch3)._

- **Category:** portability (runtime)
- **Target:** the core installs (`engines` `>=24.11.0`, the first Node 24 LTS) and passes its full test suite on Node 24.11.0, the latest 24.x and the latest 26.x (the active LTS line on 2026-11-27), on Linux and macOS. Windows through WSL 2 is supported as Linux. Native Windows is not supported in the first release. It comes in a later milestone, at parity with the coding-agent CLIs' own Windows support. Stored book paths are POSIX and core-created file names are Windows-safe now (ADR-0016 rules 1 to 5).
- **Applies to:** `engines` and the `@types/node` pin in `package.json`; the GitHub Actions matrix; path handling and file naming in `src/core/book`; the book `.gitattributes`.
- **Verified by:** routine GitHub Actions CI runs on Node 26.x on Ubuntu and macOS (ADR-0016, CAP-125). Verify Node 24 compatibility on demand, including the 24.11.0 floor when needed. A unit test checks layout names. WSL has no separate job and a book on a Windows-mounted drive is UNKNOWN - verify.
- **Owner:** tech-lead.
- **Milestone:** M0 onward. Native Windows is placed in a later milestone by BA/PM (EPIC-007 is the likely home).
- **Evidence:** none yet. Verified facts behind the target: Node 24 is LTS until 2028-04-30, and Node 26 has been LTS since 2026-10-28. Every pinned dev and runtime tool supports both lines (registry, 2026-11-27, ADR-0016).
