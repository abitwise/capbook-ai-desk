# NFR-12 Dependency licences
_Source: design §16 ("permissively licensed dependencies only"). Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** compliance
- **Target:** every package in `package-lock.json` (runtime and dev) has a licence in the allowlist MIT, ISC, Apache-2.0, BSD-2-Clause, BSD-3-Clause, 0BSD, BlueOak-1.0.0, CC0-1.0. Anything else needs an ADR before it is added.
- **Applies to:** all npm dependencies, direct and transitive.
- **Verified by:** `scripts/check-licences.mjs` in CI (ADR-0001), failing the build on a non-allowlisted licence.
- **Owner:** release-manager; security-nfr checks at the gate.
- **Milestone:** M0 onward.
- **Evidence:** registry check 2026-11-27 of the direct candidates (typescript Apache-2.0; vitest, @vitest/coverage-v8, eslint, typescript-eslint, @eslint/js, prettier, zod, fast-check, @types/node MIT; yaml ISC). Transitive tree probed 2026-11-27 (gf-arch5) from a lockfile generated outside the repo with npm 11.20.0 `--package-lock-only --ignore-scripts`. On the stack as first written, vitest's peer resolves to vite 8.4.0, which hard-depends on `lightningcss` 1.33.0: 12 packages are MPL-2.0 (lightningcss and 11 platform binaries), so the target is not met. With `vite ^7.3.8` pinned as a dev dependency (ADR-0001 amendment), there are 195 packages and 0 outside the allowlist. The target is unchanged. Real-lockfile evidence is pending from `scripts/check-licences.mjs` at CAP-001.
