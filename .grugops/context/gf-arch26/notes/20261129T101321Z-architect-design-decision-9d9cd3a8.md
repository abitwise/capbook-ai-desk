---
id: 20261129T101321Z-architect-design-decision-9d9cd3a8
kind: decision
by: architect-design
at: 2026-11-29T10:13:21.058Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - CAP-052
  - NFR-01
  - NFR-08
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
  - eslint.config.js
  - test/build/src-layout.test.ts
supersedes: 
seal: sha256:d4786fa5d95caf18a2fbf8c62435857b1c2b5874916f98af9168ea6183ed319b
---

Architect/Design, subtask gf-arch26, Part A (CAP-052), 2026-11-29. Answers Tech Lead move 20261128T234840Z-tech-lead-decision-7a9a0879 ("Where each gap goes"), confirmed by 20261129T100347Z-tech-lead-decision-5fee972b, on QE note 20261128T234455Z-qe-e2e-observation-5b7d6970. Adds bans and relaxes nothing; not a Fundamental: change.

## ADR lines added (memory-bank/50-decisions/ADR-0002-determinism-enforcement.md, all marked "(gf-arch26)")
- Status: "Amended 2026-11-29 ... subtask gf-arch26" paragraph.
- Rule 2, gf-arch6 floor bullet: one pointer line (the named-import bullets are now cases of the allow-lists).
- Rule 2, gf-arch23 subpath bullet: the "Not covered ... UNKNOWN - verify" line struck and answered.
- Rule 2, new bullet "(gf-arch26) Named imports from `node:process` and `node:crypto`, and `node:perf_hooks` (CAP-052)". Tag for every new lint message: `ADR-0002 rule 2, gf-arch26`.
- Rule 2, new bullet "(gf-arch26) No `%` in a `src/core` specifier (CAP-052 B3)".
- Rule 2, new bullet "(gf-arch26) For a follow-up ticket, not CAP-052 (QE gaps 4 and 5)".
- Rule 2, M2 provider exception "never lifts" list: one item added.
- Alternatives: six gf-arch26 lines. Consequences: one CAP-052 line. Rollback: one line.

## Rulings
- Gap 1 (shape: class, no list). Tier (a) `node:process` and bare `process`: `no-restricted-imports` entry `allowImportNames: ["default"]`, replacing the env/argv/cwd `importNames` entry (`processNamedImports`). Every named import is refused (env, argv, cwd, hrtime, uptime, getBuiltinModule, binding, dlopen, and later names), plus namespace import and export-from forms. The default import stays allowed because the CAP-001 test "src/core/book: allows node:process" pins it; under another name it stays A1. Tiers (b)/(c) unchanged (whole-module ban).
- Gap 3. `node:crypto` and bare `crypto`, every tier (`coreImportsBase`): `allowImportNames: ["createHash"]`, replacing the randomUUID/randomBytes/randomInt entry. Refuses getRandomValues, webcrypto, randomUUIDv7 (exported on Node v26.12.1, missing from the old list), randomFill*, generateKey*/generatePrime*, subtle, DH/ECDH, default, namespace and type imports. A new name needs an amendment. `crypto.webcrypto` property ban: NOT added - with default/namespace imports refused, the only `crypto` binding in src/core is the Web Crypto global, whose `webcrypto` is undefined (measured).
- Gap 2. `node:perf_hooks` and bare `perf_hooks`: whole module, in `coreImportsBase`, so every tier. Every export is a timer or timing data (export list measured on v26.12.1). M2 never lifts it.
- Gap 6. Refuse, not decode: the gf-arch15 import-boundary checker refuses any src/core specifier (relative, bare or node:) holding `%`, same failure form as B1. Answers the gf-arch23 UNKNOWN with QE's measurement (relative `../%2e%2e/cli/x.js` reached src/cli at run time; bare forms unresolved by tsc and refused by Node).
- Gaps 4 and 5 (follow-up ticket, not CAP-052). Globals `WebSocket` (gap 4), plus Architect additions `navigator` (measured: `navigator.language` is de-DE under LC_ALL=de_DE.UTF-8 and en-US under LC_ALL=C on v26.12.1) and the `crypto` Web Crypto global (`crypto.subtle.generateKey`), all into `coreGlobals`. Gap 5: a per-tier allow-list of `node:` specifiers in the import-boundary checker - tier (a): node:fs, node:path, node:child_process, node:crypto, node:process, node:util/types; tiers (b)/(c): node:crypto, node:util/types. That closes node:sqlite, repl, cluster, wasi, diagnostics_channel, trace_events and later modules.

## Measured (2026-11-29; ESLint 10.16.0, typescript-eslint 8.74.0, Node v26.12.1; nothing written to the repository)
- CAP-052 branch at 0baa688 extracted with git archive to a scratch folder; eslint.config.js changed to the three entries above. Existing lint tests: 11 files, 335 tests passed, none edited. Type-aware `npx eslint src` exit 0 on the branch src and on CAP-007 src at ff1d081.
- Linter.verify: allowImportNames refuses named, namespace, default, type, `export *` and `export { } from`; allows `createHash` and `import process from "node:process"`. Side-effect `import "node:crypto"` is not flagged (binds nothing).
- lintText (disableTypeChecked): gaps 1-3 give no-restricted-imports in src/core/book, positions, context and model, none in src/cli.
- All local branches: the only node: specifiers in src/core are node:fs, node:path, node:child_process, node:crypto (createHash only) and node:util/types; no `%` in any src specifier or file name.

## For the re-plan (guidance; the Tech Lead plans)
- T7 eslint.config.js: two allowImportNames entries replace the two importNames entries; banModules(["perf_hooks"], ...) in coreImportsBase; messages carry the gf-arch26 tag. The existing determinism-breadth assertions still pass because ESLint's own text names the import and module.
- T8 lint cases and T9 checker cases are listed in the ADR bullets.
- This shape differs from the move note's expected delta (list extension); rejected in Alternatives because hand-kept lists already missed names.

## Open questions
- BA/PM: re-align CAP-052 criteria to the gf-arch26 bullets (twins, crypto allow-list, perf_hooks, B3), gaps 7/8 to Out of scope under A1; cut the follow-up ticket for the gaps 4/5 bullet. Whether `navigator` (a locale read, NFR-01 class) should instead fold into CAP-052 as one coreGlobals entry is BA/PM's and Security/NFR's call; the ruling is the same either way.
- Security/NFR (CAP-052 review): confirm the gf-arch26 Architect additions (the class-wide refusals beyond QE's names, e.g. randomUUIDv7; navigator and the crypto global in the follow-up) and rate the follow-up.
- Security/NFR, observation only, not ruled: QE's gap 6 route was visible only as a `@ts-expect-error` over an import in src/core; typescript-eslint's ban-ts-comment allows it with a description.
- Still UNKNOWN - verify: the Node 24.11.0 floor's exports (only v26.12.1 is installed). A ban on a name the floor lacks costs nothing.
