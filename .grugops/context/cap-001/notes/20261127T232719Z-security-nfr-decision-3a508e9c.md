---
id: 20261127T232719Z-security-nfr-decision-3a508e9c
kind: decision
by: security-nfr
at: 2026-11-27T23:27:19.816Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - CAP-004
  - CAP-005
  - ADR-0001
  - ADR-0002
  - NFR-08
  - NFR-12
  - package.json
  - package-lock.json
supersedes: 
seal: sha256:c191f516e3c55c6223c021ef9de7a8c28efc56cfa6d9093d9f2a458b64e258a2
---

Security/NFR accepted risks and later-ticket fixes for CAP-001 (subtask cap-001-sec, 2026-11-27, head 73c3bc8). This note goes with the result observation in cap-001.
- Each risk below names a role owner.
- The human owner (Olger Oeselg) confirms them at the merge decision. This note does not claim that confirmation.
- Nothing here blocks CAP-001. R1 in the result note is the only blocker.

## Accepted risks
A1. Alias and Reflect clock reads in src/core: `const D = Date; D.now()`, `Reflect.get`/`Reflect.construct`, `new Date(...[])`, and the cast `(() => 0).constructor`.
- Reason: ADR-0002 (gf-arch11) defines rule 2 as a tripwire for direct use, not a containment boundary.
- These forms are written to evade the lint, and review sees them.
- The rule 6 determinism test (CAP-005 helper: TZ, locale and faked clock in child processes) catches a real clock read at run time.
- Owner: architect-design (ADR-0002).

A2. The esbuild 0.28.2 postinstall runs on `npm ci` on dev machines (npm 11.20.0 warns but runs it; measured).
- Reason:
  - The package is dev-only, MIT and pinned by sha512 in the lockfile, with a verified registry signature and an attestation.
  - The locked install.js was read. It validates the binary by running it, then hard-links it into bin/. Only when the platform package is missing does it fall back to `npm install` or a registry download, and that download is integrity-checked.
- Owner: architect-design (ADR-0001), until CAP-004 lands.
- Later fixes (required):
  - (a) CAP-004: CI runs `npm ci --ignore-scripts`. Measured here: all gates pass with it.
    - Plain allowScripts does not hold the posture across the matrix. npm versions without strict allowScripts run every dependency script. Which npm ships with each Node in the matrix is UNKNOWN - verify.
  - (b) ADR-0001 amendment: no dependency install script runs; approving one needs an ADR naming the package and version. It must also state the local enforcement, either `npm install-scripts deny esbuild` (a package.json `allowScripts` false entry) or a contributor note. The Architect's gf-arch11 premise "keep it unapproved" alone does not stop the script running.

A3. The licence gate does not cross-check the lockfile against package.json.
- Reason: `npm ci` refuses an out-of-sync lockfile (measured: EUSAGE). So the gate is sound wherever `npm ci` runs first.
- Owner: release-manager (NFR-12).
- Later fix (required): CAP-004 runs `npm ci` before `node scripts/check-licences.mjs`, in the same job.

A4. Supply chain of 195 packages.
- Facts: 0 vulnerabilities, every signature verified, 61 attested, every entry from registry.npmjs.org with sha512, and no git, file or link sources.
- Fresh-release exposure: eslint 10.16.0 and rollup 4.68.9 were published 2026-11-27, the day of locking; vitest 5.1.2 on 2026-11-25. Very new releases are a known compromise window. Signatures and attestations (rollup yes, eslint no) reduce the risk; they do not remove it.
- Owner: architect-design (ADR-0001).
- V15.1.1 (L1) severity override, default high to accepted:
  - Reason: it is a documentation-only control, 0 vulnerabilities are known today (V15.2.1 passes), and its natural home is ADR-0001 plus CI.
  - Owner: architect-design.
- Later fix (required): an ADR-0001 amendment that defines remediation time frames for vulnerable dependencies, and a minimum release age before a new version enters the lockfile (mechanism UNKNOWN - verify). CAP-004 adds `npm audit` to CI.

A5. The vite 7.3.8 pin, one major behind.
- Reason: it is ratified in ADR-0001 (gf-arch5), vite 7.3 still gets security patches, and the revisit triggers are recorded there. The licence gate fails if lightningcss returns.
- Owner: architect-design.

A6. Package surface: no `private` and no `files` field.
- `npm pack --dry-run` ships 578 files, including .claude/, .grugops/ (context notes naming the owner, 2 files holding local home paths), memory-bank/ and test/.
- No credential patterns were found (scan for GitHub, npm and AWS keys and PEM private keys: 0 hits). No .git entries are packed.
- Reason: publishing needs a human with npm credentials, and the content is already in the repository.
- Owner: release-manager.
- Later fix (required): BA/PM makes sure an M7/O-7 ticket owns `files`. Recommended, optional now: `"private": true` until O-7 is decided.

A7. A lockfileVersion of "3" given as a string is shown without JSON in the refusal message. Cosmetic. Owner: tech-lead.

## Required in a later ticket (new BA/PM ticket under an ADR-0002 rule 2 amendment; must land before EPIC-001 closes and before the M2 provider exception)
L1. Close the network-module routes: `node:module`/`module`, an ImportExpression selector in coreSyntax, `require` in coreGlobals, and `process.getBuiltinModule` (a new finding, unflagged today).
L2. Ban the `process` global in tiers b and c, which matches their existing `node:process` import ban.
L3. Clock reads under rule 1: `performance` in coreGlobals, plus `process.hrtime` and `process.uptime`.
L4. Enable `no-eval` and `no-new-func` for src/** (ASVS V1.3.2 defence in depth).
Rationale for deferring L1-L4: each needs an ADR-0002 amendment, no src/core code exists yet, and each form is visible in review.
