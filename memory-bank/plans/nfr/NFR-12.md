# NFR-12 Dependency licences
_Source: design §16 ("permissively licensed dependencies only"). Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** compliance
- **Target:** every package in `package-lock.json` (runtime and dev) has a licence in the allowlist MIT, ISC, Apache-2.0, BSD-2-Clause, BSD-3-Clause, 0BSD, BlueOak-1.0.0, CC0-1.0. Anything else needs an ADR before it is added.
- **Applies to:** all npm dependencies, direct and transitive.
- **Verified by:** `scripts/check-licences.mjs` in CI (ADR-0001), failing the build on a non-allowlisted licence.
- **Owner:** release-manager; security-nfr checks at the gate.
- **Milestone:** M0 onward.
- **Evidence:** registry check 2026-11-27 of the direct candidates (typescript Apache-2.0; vitest, @vitest/coverage-v8, eslint, typescript-eslint, @eslint/js, prettier, zod, fast-check, @types/node MIT; yaml ISC). Transitive tree unchecked until the scaffold exists.
