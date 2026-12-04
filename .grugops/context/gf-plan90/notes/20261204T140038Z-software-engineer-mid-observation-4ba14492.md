---
id: 20261204T140038Z-software-engineer-mid-observation-4ba14492
kind: observation
by: software-engineer-mid
at: 2026-12-04T14:00:38.114Z
verified_by: 
confidence: high
refs:
  - CAP-121
  - ADR-0029
  - EPIC-001
supersedes: 
seal: sha256:5075784d4e429c0bb2336dfb22d1e5af409d7b2e978369179cd191b643ab3732
---

CAP-121 candidate 43ff62a at grugops/ticket-to-pr-CAP-121 from 51a16c4. Sole new file is ASCII .npmrc containing min-release-age=7 and LF. npm 11.20.0 reads 7. Both clean install forms passed, along with lint, typecheck, build and licences. With and without config, npm audit --audit-level=high exited 0 with all counts zero and npm ls --all exited 0 with identical output. Pack dry run excludes .npmrc. On Linux Node/npm combinations 26.12.1/11.20.0, 24.23.0/11.21.3 and 26.14.0/11.21.3, the same public cross-spawn seed held 7.0.6 with the window and resolved 7.1.2 with the urgent exclusion and without config. Published 2024-11-18T13:59:52.129Z and 2026-11-29T03:57:00.653Z respectively (7.1.2 about 5.41 days old during the probe). Clean install also passed on the pinned Node 24.11.0/npm 11.6.1 floor with the accepted warning, and on current Node/npm with no unknown-config warning. CI run 47337015073 job setup lines verified those exact versions on all five legs before the change. CAP-099 unfiltered gate: 296 files, 8358/8358, N=0, 98.65 percent lines, 741.52 s, skip registry clean. Standalone npm test in progress. Post-push hosted matrix remains the exit criterion.
