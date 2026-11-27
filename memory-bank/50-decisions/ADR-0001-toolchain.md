# ADR-0001: Toolchain and dependencies for the core (O-11)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). A builder decision under design §18 "Left to the builder"; cheap to change before the first public release (M7).

Amended by ADR-0016 (2026-11-27, subtask gf-arch3, owner decisions 2 to 4): the runtime floor is now Node `>=24.11.0` (Node 24 LTS), `@types/node` follows the floor's major version, the CI matrix is Node 24.11.0 / 24.x / 26.x, GitHub Actions is confirmed as the CI host, and the platform statement (Linux and macOS; Windows through WSL; native Windows later) is recorded there. The two superseded rows below are marked; every other row stands.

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
| Lint | ESLint 10 flat config + `typescript-eslint` (type-aware) + `@eslint/js` | MIT | Carries the determinism and boundary rules of ADR-0002. |
| Format | Prettier 3 | MIT | |
| YAML | `yaml` 2.x (runtime) | ISC, 0 deps | Parse with YAML 1.2 core schema, `uniqueKeys: true`, no custom tags, no merge keys (avoids the YAML 1.1 `NO` → `false` trap for country codes). |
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

## Consequences

- ~~Contributors need Node >= 22.13.~~ Superseded: the owner raised the floor to Node 24 LTS on 2026-11-27, so contributors need Node >= 24.11.0 (ADR-0016).
- Two runtime dependencies satisfy NFR-09 and keep the licence surface small (NFR-12).
- The licence gate makes §16 a CI check, not a review habit.
- AGENTS.md command slots stay `UNKNOWN - verify` until the scaffold slice proves them.

## Rollback

Each row is independent. Swap a tool by changing `package.json` and the config file it owns; no book format depends on any of them except `yaml` (book files are plain YAML 1.2, readable by any parser) and `zod` (schemas are internal). Supersede this ADR with the replacement.
