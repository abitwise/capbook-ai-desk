---
id: 20261127T222626Z-software-engineer-decision-0e453cbe
kind: decision
by: software-engineer
at: 2026-11-27T22:26:26.798Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0001
  - ADR-0002
  - NFR-08
  - NFR-12
supersedes: 
seal: sha256:b745243ab52e39025b8a69d06a5cf35bf8e3b4a13ee9e00b43b9a7f308ae8400
---

CAP-001 implementation choices and deviations from the Tech Lead plan (note 20261127T221843Z-tech-lead-decision-cd1dbd49).

1. Vite pin (route A) applied as planned: `vite ^7.3.8` is a devDependency and resolves to 7.3.8. The real lockfile has 195 non-root packages and all are allowlisted (MIT 164, Apache-2.0 14, ISC 7, BSD-2-Clause 6, BSD-3-Clause 2, BlueOak-1.0.0 2). lightningcss is absent. This matches the Tech Lead probe. It still awaits Architect ratification in ADR-0001.

2. Lint-test mechanics, choice 1 (the plan's UNKNOWN is now resolved):
- The test passes the fixture text to `ESLint.lintText` with a virtual path under src/.
- Measured: with the full config, typescript-eslint's project service rejects a virtual path ("was not found by the project service"), which is a fatal parse error.
- Fix: the test builds the ESLint instance with `overrideConfig: tseslint.configs.disableTypeChecked`. The real eslint.config.js still loads. Only the type-aware layer is off, and the ADR-0002 `no-restricted-*` rules need no types.
- The test fails on any fatal message, so a parse error cannot pass silently.
- Mutation check: removing the tier-a imports from the shared tier-b array makes the trap test fail (1 of 6). Restoring it makes all pass.

3. ESLint config:
- The tiers are built from shared arrays (the trap).
- Tier (b) covers `src/core/{context,artifacts}`. Tier (c) covers `src/core/model` and includes the tier (b) imports, so model also bans fs.
- `eslint/config` defineConfig is used, not the deprecated `tseslint.config`.
- `tools/` is added to global ignores. Reason: the grugops kit tools in tools/grugops fail `@eslint/js` recommended (41 errors) and are not capdesk code.
- Floor additions:
  - Bare-name twins of the banned node: modules.
  - Named imports randomUUID, randomBytes and randomInt from node:crypto / crypto. Also crypto.randomInt as a property.
  - Named imports env, argv and cwd from node:process in src/core.
- The model tier additionally bans Math.expm1, log1p, cbrt and hypot. They are in the same "not fixed by the spec" class as exp, log and sqrt, which ADR-0002 names. Architect may trim.

4. Coverage:
- The bin shim src/cli/index.ts (4 statements) is excluded from coverage. It runs only as a child process, where v8 coverage is not collected. The build smoke check covers it.
- The checker's process wiring moved into an exported `main(args)` that returns {code, stdout, stderr}, like the CLI's `run`. Only the 4-line `import.meta.main` block is left uncovered.
- Lines are at 90.24%.

5. tsconfig.json enables allowJs and checkJs and includes scripts/**/*.mjs. This lets the TS tests import the checker with types, and the checker is typechecked through JSDoc.

6. No-argument CLI prints help and exits 0. This is an assumption, as the plan said. Positionals are rejected with exit 2 (strict parseArgs, allowPositionals false).

7. Formatting: Prettier defaults with no config (as planned). Only the files in this change were formatted. `npx prettier --check .` flags 500+ existing kit and memory-bank files. There is no .prettierignore, so a repo-wide format check is not a usable gate. CAP-004 should decide.
