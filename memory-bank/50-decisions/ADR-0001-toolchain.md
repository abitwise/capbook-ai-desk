# ADR-0001: Toolchain and dependencies for the core (O-11)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). A builder decision under design §18 "Left to the builder"; cheap to change before the first public release (M7).

Amended by ADR-0016 (2026-11-27, subtask gf-arch3, owner decisions 2 to 4): the runtime floor is now Node `>=24.11.0` (Node 24 LTS), `@types/node` follows the floor's major version, the CI matrix is Node 24.11.0 / 24.x / 26.x, GitHub Actions is confirmed as the CI host, and the platform statement (Linux and macOS; Windows through WSL; native Windows later) is recorded there. The two superseded rows below are marked; every other row stands.

Amended 2026-11-27 (Architect/Design, subtask gf-arch5, raised by the CAP-001 Tech Lead plan): the "Tests" row gains a direct dev pin `vite ^7.3.8`, because vite 8 hard-depends on `lightningcss` (MPL-2.0), which is outside the licence allowlist. See the "Test runner's vite" row and its alternatives. The allowlist and NFR-12 are unchanged.

## Context

The design fixes TypeScript on Node 22+, a library with a thin `capdesk` CLI (§18 calls 2–3), few runtime dependencies (NFR-09), permissive licences only (§16), no network except the price provider and notifier (NFR-08). The greenfield plan §3 proposed a tool set; this ADR ratifies or replaces each item. Registry facts below were read from `registry.npmjs.org` on 2026-11-27 and Node's release schedule from `github.com/nodejs/Release`.

## Decision

| Concern | Choice | Licence | Note |
|---|---|---|---|
| Package manager | npm, committed `package-lock.json`, `npm ci` in CI | — | Ships with Node. |
| Package layout | one package `capdesk`: `bin` → CLI entry, `exports` → library entry; the `kit/` content ships inside the package | — | No workspaces. Split only if a hosted service needs it. Publishing channel is O-7 (M6). |
| Module format | ESM only (`"type": "module"`) | — | |
| Language | TypeScript `~6.0.3`, `strict: true`, `noUncheckedIndexedAccess: true` | Apache-2.0 | **Not** `typescript@latest` (7.0.2): typescript-eslint 8.74 declares `typescript >=4.8.4 <6.1.0`. Move to 7.x when typescript-eslint supports it. |
| Build | `tsc` to `dist/`; no bundler | — | |
| Runtime floor | ~~`"engines": { "node": ">=22.13.0" }`~~ **superseded by ADR-0016: `>=24.11.0`** | — | Original reason: 22.13 is the lowest version on which the dev tools run (eslint 10: `^22.13.0`; vitest 5: `^22.12.0`). One floor for users and contributors. |
| Tests | vitest 5 + `@vitest/coverage-v8`; `fast-check` for property tests | MIT, MIT, MIT | Handles TS without a loader, JSON reporter gives the skip count the gate needs, coverage threshold 0.8 per config. |
| Test runner's vite (amended, gf-arch5) | `vite` `^7.3.8` as a direct devDependency | MIT | vitest 5.1.2 needs peer `vite ^6.4.0 \|\| ^7.0.0 \|\| ^8.0.0`. Left alone, npm resolves vite 8.4.0, which lists `lightningcss ^1.33.0` (MPL-2.0, plus 11 MPL-2.0 platform binaries) under hard `dependencies`. vite 8.0.0 did the same. vite 7.3.8 lists `lightningcss` only as an optional peer, so npm does not install it. Lockfile probe (2026-11-27, npm 11.20.0, `--package-lock-only --ignore-scripts`): with the pin, 195 packages and 0 outside the allowlist; without it, 174 packages and 12 MPL-2.0. vite 7.3 is vite's "previous major", which still gets important fixes and security patches (vite.dev/releases, 2026-11-27). Engines `^20.19.0 \|\| >=22.12.0` cover the ADR-0016 floor. Revisit when any trigger under Consequences fires. |
| Lint | ESLint 10 flat config + `typescript-eslint` (type-aware) + `@eslint/js` | MIT | Carries the determinism and boundary rules of ADR-0002. |
| Format | Prettier 3 | MIT | |
| YAML | `yaml` 2.x (runtime) | ISC, 0 deps | Parse with YAML 1.2 core schema, `uniqueKeys: true`, no custom tags, no merge keys (avoids the YAML 1.1 `NO` → `false` trap for country codes). |
| YAML strings (gf-arch37, owner-instructed 2026-11-29) | `parseBook` also refuses any string scalar, key or value, that is not well-formed UTF-16 (an unpaired surrogate escape such as `"\uD83D"`) | — | It returns `ok: false` with the fixed reason `a string holds an unpaired surrogate escape` and the scalar's line. Each caller maps this to its existing parse-failure code (for example `CONFIG_INVALID` for the config, `YAML_MALFORMED` for a batch). See ADR-0007 gf-arch15. |
| Schemas | `zod` 4.x (runtime) | MIT, 0 deps | One source for validation and readable errors (NFR-10); `z.toJSONSchema` can feed `docs/book-format.md`. |
| CLI parsing | `node:util` `parseArgs` | — | Zero dependencies. |
| CSV | hand-written RFC 4180 reader in `src/core/positions` | — | One small function, property-tested; avoids a runtime dependency. |
| Hashing | `node:crypto` SHA-256 | — | |
| Git | `child_process.execFile('git', …)` with `-C <book>`; never a shell string | — | Boring; the book is a normal git repo. Details in ADR-0004. |
| Licence gate | `scripts/check-licences.mjs` reads `package-lock.json` and fails on any package whose `license` is not in an allowlist (MIT, ISC, Apache-2.0, BSD-2-Clause, BSD-3-Clause, 0BSD, BlueOak-1.0.0, CC0-1.0) | — | Runs in CI. A package outside the list needs an ADR. No checker dependency. |
| CI | GitHub Actions: `npm ci`, lint, typecheck, unit + coverage, build, licence gate; ~~matrix Node 22.x / 24.x / 26.x on ubuntu and macos~~ **matrix superseded by ADR-0016** | — | Host confirmed by the owner on 2026-11-27 (ADR-0016). No vendor credentials in public CI (§15). |

Runtime dependencies are exactly `yaml` and `zod`. Adding a third needs an ADR.

## Alternatives

- `node:test` instead of vitest: zero dev dependencies, but TS needs type-stripping flags that differ across the 22.x line, and coverage thresholds and the skip-count JSON are weaker. Rejected for M0; revisit if the dev tree becomes a problem.
- Biome instead of ESLint + Prettier: one tool, but no type-aware rules and weaker per-directory `no-restricted-*` rules, which ADR-0002 relies on. Rejected.
- `ajv` + JSON Schema instead of zod: four transitive dependencies and two sources of truth (schema + types). Rejected.
- `csv-parse`: a well-known MIT package; rejected only to keep runtime deps at two. It is the rollback if the hand-written reader grows.
- `commander` / `yargs`: unnecessary while `parseArgs` covers the flags in ADR-0007.
- `isomorphic-git` / `simple-git`: more code and dependencies than shelling out to the git the user already has.
- TypeScript 7 (native): faster, but breaks typescript-eslint's peer range today.
- Let vitest pull vite 8 and allow MPL-2.0 for dev-only packages (gf-arch5). Rejected here: NFR-12 covers runtime and dev packages, so this changes an owner-held target. It is the fallback only if no allowlisted vite fits vitest's peer range, and it needs the owner to change NFR-12 first.
- Keep vite 8 and use npm `overrides` to replace `lightningcss` with a stub (gf-arch5). Rejected: it puts a fake package in the lockfile to get past the gate, and it breaks vite's CSS path in a way that nothing tests.
- Pin vite `^6.4.0` (gf-arch5). Rejected: vite 6.4 gets security patches only, while vite 7.3 still gets important fixes too, and both trees avoid lightningcss.
- Replace vitest with `node:test` because of this (gf-arch5). Rejected for the reasons above. The dev tree problem is one transitive package, and the pin fixes it.

## Consequences

- ~~Contributors need Node >= 22.13.~~ Superseded: the owner raised the floor to Node 24 LTS on 2026-11-27, so contributors need Node >= 24.11.0 (ADR-0016).
- Two runtime dependencies satisfy NFR-09 and keep the licence surface small (NFR-12).
- The licence gate makes §16 a CI check, not a review habit.
- AGENTS.md command slots stay `UNKNOWN - verify` until the scaffold slice proves them.
- The vite pin (gf-arch5) holds the dev tree one vite major behind latest. It needs a fresh look when any of these happens: (1) a vitest release drops vite 7 from its peer range; (2) vite 9 ships, which leaves vite 7.3 on security patches only; (3) a vite 8.x or later release stops hard-depending on `lightningcss`, or `lightningcss` changes licence. For (1) and (2), with vite still hard-depending on lightningcss, the open question goes to the owner as an NFR-12 decision. The licence gate fails CI on its own if any change brings `lightningcss` back, so the pin cannot drift by accident.

## Rollback

Each row is independent. Swap a tool by changing `package.json` and the config file it owns; no book format depends on any of them except `yaml` (book files are plain YAML 1.2, readable by any parser) and `zod` (schemas are internal). Supersede this ADR with the replacement. The vite pin rolls back by removing the `vite` devDependency line and regenerating the lockfile. Only after an owner decision on NFR-12 may that tree pass the licence gate.
