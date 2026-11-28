---
id: 20261127T220556Z-architect-design-decision-29d9cb39
kind: decision
by: architect-design
at: 2026-11-27T22:05:56.789Z
verified_by: 
confidence: high
refs:
  - ADR-0016
  - memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md
  - ADR-0001
  - ADR-0002
  - NFR-13
  - NFR-12
  - CAP-001
  - CAP-004
  - EPIC-001
  - EPIC-007
supersedes: 
seal: sha256:e9abce70a252ea792fd3397ad2d95b102beb8678df99ee207d318a3e49a3dde6
---

ADR-0016 Node runtime floor, platforms and CI: accepted. Records owner decisions 2, 3 and 4. File: memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md. Supersedes the ADR-0001 "Runtime floor" and "CI" rows, and amends ADR-0002 rule 6.

- Floor: engines node >=24.11.0, the first Node 24 LTS release (2025-10-28). @types/node is pinned to ^24 so the type checker rejects post-24 APIs.
- Verified 2026-11-27 (nodejs.org/dist/index.json and nodejs/Release schedule.json): Node 26 "Lithium" IS LTS. It became LTS with 26.13.0 on 2026-10-28, latest 26.13.1, end of life 2029-04-30. Node 24 is maintenance LTS until 2028-04-30, latest 24.22.3. Node 22 reaches end of life on 2027-04-30.
- Toolchain verified against registry.npmjs.org on 2026-11-27. Every tool supports Node 24 and 26: typescript 6.0.3 (>=14.17); typescript-eslint 8.74.0 (peer typescript <6.1.0, so the 6.0 pin stays); eslint 10.16.0 and @eslint/js 10.0.1 (>=24); vitest and @vitest/coverage-v8 5.1.2 (^24 || >=26); vite 8.4.0 (>=22.12); prettier 3.10.1; fast-check 4.11.0; yaml 2.9.1 (ISC); zod 4.6.7. Licences are unchanged and all allowlisted.
- CI: GitHub Actions (owner-confirmed). The matrix is Node 24.11.0 (ubuntu only, exact floor), plus 24.x and 26.x on ubuntu-latest and macos-latest, five jobs in all. The matrix is the floor plus every LTS line at or above it. Raising the floor needs a new decision before the floor line reaches end of life.
- Platforms: Linux and macOS. Windows through WSL 2 is supported as Linux and has no job of its own; a book under /mnt/c is UNKNOWN - verify. Native Windows is not in the first release; a later milestone, placed by BA/PM (EPIC-007 likely), brings it at parity with the coding-agent CLIs.
- Windows-ready at no cost: stored book paths are POSIX, built with node:path/posix and converted only in src/core/book. Core-created names avoid <>:"/\|?* and do not differ only by case. Git runs through execFile with an argument array. No symlinks or mode bits. The repo .gitattributes has `* text=auto eol=lf`, and init writes a book .gitattributes with `* -text` (one file added to the ADR-0006 layout).
- Rejected: a >=24.0.0 floor (24.0 to 24.10 were not LTS), a Node 26 floor (drops supported 24 users for no gain), lts/* in the matrix (moves without a commit), a native Windows job now.
