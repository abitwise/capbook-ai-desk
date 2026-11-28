---
id: 20261127T213735Z-architect-design-decision-e10a8f4a
kind: decision
by: architect-design
at: 2026-11-27T21:37:35.438Z
verified_by: 
confidence: high
refs:
  - ADR-0001
  - memory-bank/50-decisions/ADR-0001-toolchain.md
  - NFR-09
  - NFR-12
  - NFR-13
supersedes: 20261127T213700Z-architect-design-decision-8483a262
seal: sha256:8d718f6e6ff19723eafa3897a523e01ba348c4f712541629b1ab6a667805d4b8
---

Restates 20261127T213700Z-architect-design-decision-8483a262 with the ticket-shaped refs (WF-00, O-n) removed, because the trace renderer reads them as ticket ids. Content unchanged.

ADR-0001 toolchain (O-11) — accepted. File: memory-bank/50-decisions/ADR-0001-toolchain.md.

npm + lockfile; one package `capdesk` (bin + library exports, kit/ shipped inside); ESM; TypeScript ~6.0.3 strict, `tsc` build, no bundler; engines node >=22.13.0; vitest 5 + @vitest/coverage-v8 + fast-check; ESLint 10 flat + typescript-eslint + Prettier 3; runtime deps exactly `yaml` (ISC) and `zod` (MIT), a third needs an ADR; node:util parseArgs; hand-written RFC 4180 CSV reader; node:crypto SHA-256; git via execFile, never a shell string; `scripts/check-licences.mjs` licence gate over package-lock.json; CI = GitHub Actions matrix Node 22/24/26 x ubuntu/macos (host UNKNOWN - verify with owner).

Verified facts (registry.npmjs.org and nodejs/Release, 2026-11-27): typescript@latest is 7.0.2 but typescript-eslint 8.74 peer is `typescript >=4.8.4 <6.1.0`, so pin 6.0.x; vitest 5.1.2 engines ^22.12.0; eslint 10.16.0 engines ^22.13.0 -> floor 22.13. Node 22 EOL 2027-04-30. Licences: typescript Apache-2.0; vitest, coverage-v8, eslint, typescript-eslint, @eslint/js, prettier, zod, fast-check, @types/node MIT; yaml ISC. Transitive tree not yet checked (no scaffold).

Rejected: node:test, Biome, ajv, csv-parse (rollback option), commander/yargs, isomorphic-git, TypeScript 7.
