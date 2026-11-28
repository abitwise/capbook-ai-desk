---
id: 20261128T083933Z-security-nfr-observation-885b7544
kind: observation
by: security-nfr
at: 2026-11-28T08:39:33.379Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - CAP-052
  - ADR-0001
  - ADR-0002
  - NFR-08
  - eslint.config.js
  - tsconfig.build.json
  - tsconfig.json
  - test/lint/core-typescript-only.test.ts
  - test/build/config.test.ts
supersedes: 
seal: sha256:2e1560bcc347f7ef89917f6d96197fbecf4be902be98e094c6badd3275909767
---

Security/NFR re-check of CAP-001 for R1 only (subtask cap-001-sec2, 2026-11-28): PASS_WITH_ACCEPTED_RISKS. R1 is CLOSED. No required fix remains. Recorded as an observation because this host refuses findings, and no gate stamp stands behind it.

Head under review: 8b99e6a on grugops/ticket-to-pr-CAP-001. That is the fix 47f9b29 plus the QE test commit. I checked it out detached in my own worktree. Node v26.12.1, npm 11.20.0, Linux. Config: lean, ASVS L1, block_on high, compliance_regime []. Scope: R1 from my result 20261127T232715Z-security-nfr-observation-96aaf0e7, ruled by Architect 20261128T081742Z-architect-design-decision-a3cb6569 and planned in 20261128T082232Z-tech-lead-decision-801a7632. Also QE's leftover gaps X1-X5 (20261128T083435Z-qe-e2e-observation-3508f177). NFR reviewed: NFR-08, the ADR-0002 rule 2 lint floor.

## The fix as read (git diff 73c3bc8 47f9b29)
- eslint.config.js adds one block: files `src/core/**/*.{js,mjs,cjs}`, `no-restricted-syntax` with selector `Program`, message "src/core is TypeScript only (ADR-0001, ADR-0002 rule 2)." This is exactly the block I proposed. tier(), coreSyntax and the tier globs are untouched. No ban is relaxed.
- tsconfig.build.json adds `"allowJs": false, "checkJs": false`. tsconfig.json is unchanged.

## Gate re-run here (my own run, from a fresh `npm ci`)
- `npm ci`: exit 0, 144 packages. Only the known esbuild install-script notice (accepted risk A2).
- lint 0, typecheck 0.
- `npm test`: 12 files, 228/228 passed. Lines 93.65%, statements 92.95%, branches 90.16%, functions 100%.
- build 0. dist holds exactly the 6 files dist/cli/index.{js,d.ts}, dist/cli/main.{js,d.ts} and dist/index.{js,d.ts}.
- `node scripts/check-licences.mjs`: exit 0.

## R1 Given/When/Then (from 96aaf0e7), measured with real files, not lintText
Probe files, written uncommitted and removed afterwards:
- src/core/model/x.js and src/core/x.mjs, each holding `import http from "node:http"; Date.now(); globalThis.fetch("x");`;
- src/core/context/x.cjs holding `require("node:http")`;
- src/core/model/y.ts importing "./x.js".
Results:
- `npx eslint src/core`: exactly 3 errors, one per JS file, each at 1:1: "src/core is TypeScript only (ADR-0001, ADR-0002 rule 2) no-restricted-syntax". Exit 1. `npm run lint` exit 1. HOLDS.
- Clean tree: `npm run lint` exit 0. HOLDS.
- Build guard (defence in depth): `tsc -p tsconfig.build.json` exits 2 with TS7016 on y.ts, and dist holds no x.js. Before the fix, the same import emitted dist/core/model/x.js (measured 2026-11-27). Typecheck still exits 0, because tsconfig.json keeps allowJs, which the Architect ruled on purpose. So the lint block is the close and the build guard is the second line.
- The engineer's noEmitOnError note is confirmed: the failed build still wrote dist/core/model/y.{js,d.ts}. It ships no banned JS and the exit code is 2, so it has no R1 impact. Release hygiene goes with CAP-004 (see the decision note).

## Ratings for QE's X1-X5 (details, owners and measurements in the decision note of this run)
- X1, an extensionless JS file under src/core: NOT required now. Later-ticket item, recommended into CAP-052, owner ba-pm. Severity low: it never reaches dist, and running it needs a route already deferred to CAP-052 L1.
- X2, a JS file under src/core/node_modules: ACCEPTED RISK, owner architect-design.
- X3, upper-case and other extensions (x.JS, x.jsx, x.es6): ACCEPTED RISK, owner architect-design. The X1 test closes it at no extra cost.
- X4, an inline eslint-disable directive: ACCEPTED RISK. Same class as A1, owner architect-design.
- X5, a case-varied folder (src/Core): ACCEPTED RISK, owner architect-design. It is not specific to src/Core: no src folder outside src/core is under rule 2.

## Required fixes
None. R1 is closed by measurement, and none of X1-X5 meets block_on high.

## Unchanged from 96aaf0e7
- The ASVS L1 walk. The fix touches only lint and build config. The V15.1.1 override stands.
- Accepted risks A1-A7 and later items L1-L4 (decision 20261127T232719Z-security-nfr-decision-3a508e9c). The human owner confirms A1-A7, and the new X2-X5, at the merge decision. This note does not claim that confirmation.
- Compliance: the change touches no personal, financial or payment data, so there is no Compliance Officer hand-off.

Not checked: macOS (UNKNOWN - verify, for X3 only). The stacked-branch rebases are not part of this re-check.

Board: CAP-001 may move In Security/NFR -> Ready for UAT. The Orchestrator makes that move. I did not edit the board, the ticket, any ADR or any code, and I did not mark the subtask done.
