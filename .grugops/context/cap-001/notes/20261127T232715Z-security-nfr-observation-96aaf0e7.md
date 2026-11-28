---
id: 20261127T232715Z-security-nfr-observation-96aaf0e7
kind: observation
by: security-nfr
at: 2026-11-27T23:27:15.748Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0001
  - ADR-0002
  - ADR-0016
  - NFR-01
  - NFR-08
  - NFR-09
  - NFR-12
  - NFR-13
  - eslint.config.js
  - tsconfig.json
  - tsconfig.build.json
  - package-lock.json
  - scripts/check-licences.mjs
supersedes: 
seal: sha256:2c256d220328b9c85679fd80615502124289b83e6dabf315201853fbe25c914b
---

Security/NFR result for CAP-001: BLOCKED_NEEDS_FIX. There is one required fix (R1). Subtask cap-001-sec, Workflow 04 step 13, 2026-11-27. Recorded as an observation because this host refuses findings. R1 would be a finding at default severity high (security.block_on: high).

Head under review: 73c3bc8 on grugops/ticket-to-pr-CAP-001, an isolated worktree checked out detached. Node v26.12.1, npm 11.20.0, Linux. Config: mode lean, ASVS L1, compliance_regime []. The change touches no personal, financial or payment data, so there is no Compliance Officer hand-off.
NFRs reviewed: NFR-08, NFR-09, NFR-12, NFR-01 (lint side only) and NFR-13 (local Node only; the matrix belongs to CAP-004).

## Re-run here (measured)
- `npm ci`: exit 0. The lockfile is unchanged (git status is clean after the run).
- lint, typecheck, test, build and `node scripts/check-licences.mjs`: each exits 0. 196 tests pass. Lines 93.65%.
- `npm audit` and `npm audit --omit=dev`: 0 vulnerabilities.
- `npm audit signatures`: 144 installed packages, all with verified registry signatures; 61 also have verified attestations.
- Lockfile v3, 195 entries:
  - every entry resolves from registry.npmjs.org and has a sha512 integrity;
  - there are no git, file or link dependencies;
  - the only non-dev entries are yaml 2.9.1 and zod 4.6.7.
- Install-script flags: esbuild 0.28.2, and fsevents 2.3.3. fsevents is optional and macOS-only, and its tarball holds no install script.

## R1 (required now; blocks CAP-001): .js/.mjs/.cjs under src/core escape every ADR-0002 rule 2 ban, and the build ships them (QE N1, confirmed)
- Probe at 73c3bc8. Files under src/core/model:
  - x.js with `import http from "node:http"`, `Date.now()` and `globalThis.fetch()`;
  - an .mjs file with the same imports;
  - a .cjs file with `require("node:http")`.
  A .ts file in the same folder imports the .js and .mjs files.
- Result:
  - `npx eslint src/core` reports 0 problems for all three files;
  - typecheck exits 0;
  - `tsc -p tsconfig.build.json` emits the .js and .mjs files to dist/core/model.
- Why it is required now:
  - This is direct use, not evasion. gf-arch11 says rule 2 must catch direct use, and the ADR-0002 Consequences say such a read "fails lint, not review".
  - The Tech Lead floor says "the network bans hold in every src/core tier".
  - The exposure comes from CAP-001 itself. `allowJs`/`checkJs` in tsconfig.json, which the build config inherits, is what makes such a file compile and ship.
  - It is the same class as .mts/.cts, which this ticket already fixed.
  - It sits within the ticket's lint-floor scope.
- Fix, verified here with a scratch config that imports the real eslint.config.js and appends one block:
  - add the block `{ files: ["src/core/**/*.{js,mjs,cjs}"], rules: { "no-restricted-syntax": ["error", { selector: "Program", message: "src/core is TypeScript only (ADR-0001, ADR-0002 rule 2)." }] } }`;
  - it flags all three probe files at 1:1;
  - it does not touch tier() or the CAP-005 rebase surface.
  - Do not just widen the tier globs to {js,mjs,cjs} instead: `require()` in a .cjs file would still pass.
- G/W/T:
  - Given `src/core/model/x.js`, `src/core/x.mjs` and `src/core/context/x.cjs`, each linted (lintText with a virtual path, as the existing tests do), then each gives a no-restricted-syntax error at 1:1.
  - Given the clean tree, `npm run lint` exits 0.
- Not needed: .tsx. A .tsx file under src/core that a .ts file imports already fails typecheck and build loudly (TS6142: --jsx not set).
- The Architect ratifies R1 in the ADR-0002 rule 2 floor list. It adds a ban and relaxes nothing.

## Per-item ratings (QE hand-off 20261127T231840Z-qe-e2e-observation-a4a3760a)
1. N1, .js/.mjs/.cjs under src/core: REQUIRED NOW (R1).
2. Dynamic `import()` and `createRequire`: REQUIRED IN A LATER TICKET.
   - New fact: `process.getBuiltinModule("node:net")` is a third unflagged route to a network module. It is on the Node 24.11 floor.
   - The global `process` is not banned in tiers b and c, although `node:process` imports are banned there.
   - Close all of these under the Architect's ADR-0002 rule 2 amendment:
     - ban `node:module`/`module`;
     - add an ImportExpression selector to coreSyntax;
     - add `require` to coreGlobals;
     - ban the `process` global in tiers b and c, and `process.getBuiltinModule` in tier a.
   - Carrier: a new BA/PM ticket. It must land before EPIC-001 closes, and before the M2 provider exception.
   - Why not now: it is a new ban class that needs an ADR amendment. No src/core code exists yet, and every route is visible in review.
3. Runtime-built code:
   - Measured with the full type-aware run:
     - `new Function()` IS flagged (no-implied-eval). This closes the Architect's UNKNOWN.
     - Direct `eval()` is not flagged.
     - `(() => 0).constructor` with a cast is not flagged.
   - ASVS V1.3.2 (L1) passes today: src/ holds no eval or Function.
   - REQUIRED IN THE SAME LATER TICKET: enable core ESLint `no-eval` and `no-new-func` for src/** (zero dependencies). The constructor-cast route is accepted (decision note).
4. Aliases and Reflect: ACCEPTED RISK (decision note).
   - Not flagged: `const D = Date; D.now()`, `const M = Math; M.random()`, `new Date(...[])` and `Reflect.get(Date, "now")`.
   - `Reflect.construct(Date, [])` is caught only by the incidental no-unsafe-return.
5. process.hrtime: ruling. `process.hrtime()`, `process.hrtime.bigint()`, `process.uptime()` and `performance.timeOrigin` are clock reads, so rule 1 already forbids them in src/core. None is flagged today.
   - REQUIRED IN THE SAME LATER TICKET: add `performance` to coreGlobals and ban the hrtime and uptime properties. The tier b/c `process` global ban (item 2) covers those tiers.
6. esbuild postinstall: ACCEPTED RISK NOW. Two fixes are required later: CAP-004, and an ADR-0001 amendment.
   - Correction of the record: the script RUNS. npm 11.20.0 prints "not yet covered by allowScripts", but `npm ci --loglevel=verbose` logs "run esbuild@0.28.2 postinstall node install.js … code: 0", and `node_modules/esbuild/bin/esbuild` becomes a hard link to the platform ELF binary. Local config: strict-allow-scripts=false.
   - So "unapproved" does not mean "not run" on this npm.
   - The tools do run without it. With `npm ci --ignore-scripts`, all five gate steps exit 0 and 196 tests pass.
7. The licence gate has no lockfile/package.json cross-check: ACCEPTED RISK NOW. A required fix goes to CAP-004.
   - A root-only lockfile passes the checker (exit 0).
   - `npm ci` refuses it with EUSAGE "not in sync".
   - CAP-004 must run `npm ci` before the checker, in the same job.
8. lockfileVersion "3" shown without JSON: ACCEPTED (cosmetic).
9. Supply chain, the vite 7 pin, and bin/exports: ACCEPTED RISK. See the decision note for the details.
   - Supply chain: 0 vulnerabilities, signatures verified, no non-registry sources, and the licence gate is green.
   - The vite 7.3.8 pin is ratified in ADR-0001 (gf-arch5). It was published 2026-11-09 and has an attestation.
   - bin/exports:
     - the bin uses strict parseArgs with no positionals;
     - it reads only its own package.json through import.meta.url;
     - it has no env access, no network and no writes;
     - usage errors exit 2 on stderr;
     - exports is an empty module.

## ASVS L1 walk (only the items this change touches; the rest are N/A: no web, auth, session, DB or crypto)
- V1.3.2 PASS. src/ holds no eval or Function (grep at 73c3bc8). The lint guard is the later-ticket item.
- V2.2.1 PASS. The CLI input uses parseArgs with strict:true and allowPositionals:false, and unknown flags exit 2.
- V13.4.1 PASS for the package artifact. `npm pack --dry-run` holds no .git entries.
- V15.2.1 PASS. npm audit reports 0 vulnerabilities.
- V15.1.1 FAIL (documentation). No remediation time frame for vulnerable dependencies is defined. The default severity is high. It is overridden to an accepted risk with a later fix; the reason and the owner are in the decision note.

Failure modes leave a readable trace:
- The checker prints every problem, sorted, and exits 1. An unreadable file gives one "cannot read" line.
- The CLI writes usage errors to stderr and exits 2.

Board: back to the Software Engineer for R1 (In Security/NFR -> Blocked). The Tech Lead's re-plan move is spent, so per the Tech Lead's note 20261127T225939Z-tech-lead-decision-fe34970e this block goes to a human. The board was not edited.
