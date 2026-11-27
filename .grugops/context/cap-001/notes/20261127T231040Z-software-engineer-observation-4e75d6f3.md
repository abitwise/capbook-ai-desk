---
id: 20261127T231040Z-software-engineer-observation-4e75d6f3
kind: observation
by: software-engineer
at: 2026-11-27T23:10:40.883Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0002
  - NFR-08
  - NFR-09
  - NFR-12
  - eslint.config.js
  - tsconfig.json
  - scripts/check-licences.mjs
  - test/lint/scope.test.ts
  - test/lint/determinism.test.ts
  - test/scripts/check-licences.test.ts
supersedes: 
seal: sha256:7c29cce29208954504e6cc40c388b432acac42ea728d7df16b5b370cd21c0f8a
---

CAP-001 re-plan fix implemented (Software Engineer, senior, subtask cap-001-r2). Plan: Tech Lead move note 20261127T225939Z-tech-lead-decision-fe34970e (T1-T5), confirmed yes in 20261127T230606Z-tech-lead-decision-d9260c28. Published as observation, because artifact-ref needs a gate stamp and this install has none.

Branch `grugops/ticket-to-pr-CAP-001`. Two new commits on top of 7a2f0e4. No history rewrite. Not pushed, no PR.
- 8a12023 fix(toolchain): T1 + T5 (lint).
- 4b3a2c0 fix(toolchain): T2 + T3 + T4 (licence and dependency gate).

Files:
- eslint.config.js:
  - The ignore `tools/` is now `tools/grugops/` (T1).
  - `globalThis` and `global` are added to `coreGlobals` (T5).
  - The `files:` globs are widened to `{ts,mts,cts}` in the type-aware block and the three tier calls (T5).
  - `tier()`, `modelProperties` and the model tier's properties line are untouched, so the CAP-005 rebase surface is only the `files:` values.
- tsconfig.json: `src/**/*.mts` and `src/**/*.cts` are added to the include (T5).
- scripts/check-licences.mjs:
  - `licenceProblems` returns `lockfile has no packages map` when packages is missing, null, an array or not an object. A non-object entry shows as `(no-version) (none)`.
  - `check()` adds `lockfile not supported: lockfileVersion <v>, need 2 or 3`.
  - `dependencyProblems` also checks optionalDependencies, peerDependencies, bundleDependencies and bundledDependencies, and reports `dependency not allowed (<field>): <name|JSON>`.
  - `main()` turns a read or parse failure of either file into `check-licences: cannot read <path>: <reason>` with exit 1. Only that error class is caught; anything else still throws.
- Tests:
  - New test/lint/scope.test.ts (2 cases).
  - test/lint/determinism.test.ts, +4 cases.
  - test/scripts/check-licences.test.ts, +15 cases.
  - The existing test files got additions only: `git diff 7a2f0e4 -- test/` deletes 0 lines. The QE files determinism-breadth.test.ts and check-licences-qe.test.ts are unchanged.
- Fixtures (synthetic): test/fixtures/licences/{no-packages,lockfile-v1,optional-dep}/{package.json,package-lock.json}, test/fixtures/lint/global-this-fetch.ts and test/fixtures/lint/date-now.mts.

Inner loop: all 17 new cases ran red before the fix and green after it.

Deviations and resolved unknowns:
- T5 UNKNOWN resolved: `lintText` with a virtual `.mts` or `.cts` path works under `disableTypeChecked`, the same as `.ts`. The temp-file fallback was not needed. A `.cts` case under src/core/model was added beside the planned `.mts` case.
- Extra test beyond the plan: a non-array/non-object map field (for example `optionalDependencies: [...]`) fails closed. This is the same rule as the bundle fields.
- tsconfig.build.json is unchanged. Its include is still `src/**/*.ts`. tsc still emits an .mts file that a .ts file imports. No src .mts files exist today.
- No package.json or lockfile change.

For the Architect: ratify the T5 floor additions in the ADR-0002 rule 2 floor list. They are `globalThis` and `global` in the src/core restricted globals, and the `{ts,mts,cts}` tier globs. They add bans and relax none.

Board: not touched, as instructed. CAP-001 needs Blocked/Ready for Dev -> In Review for QE/E2E re-pass. After that comes Security/NFR, which the Tech Lead confirmed is triggered.

Not checked: Node 24.11.0 / 24.x and macOS (CAP-004). Dynamic import() and createRequire bypasses stay open on purpose (residual for Security/NFR). The esbuild postinstall allowScripts warning is not addressed (Security/NFR).
