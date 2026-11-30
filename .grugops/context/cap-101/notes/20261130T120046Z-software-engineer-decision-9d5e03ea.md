---
id: 20261130T120046Z-software-engineer-decision-9d5e03ea
kind: decision
by: software-engineer
at: 2026-11-30T12:00:46.924Z
verified_by: 
confidence: high
refs:
  - CAP-101
supersedes: 
seal: sha256:037ae1206ef075a1093761becb08c525c64871b6d782a373045870f9a32ecb5f
---

CAP-101 implementation (subtask cap-101-dev, Software Engineer mid). Branch `grugops/ticket-to-pr-CAP-101` from local main 3b1fe93. Two commits, two files, no `src` change, no existing test change.

Commits:
- 4d6144b T1 (red, test only): `test/lint/core-type-wrapped-keys.test.ts` (156 lines, 576 cases). Harness copied from `test/lint/core-call-apply-bind.test.ts` (real `eslint.config.js`, virtual paths, `tseslint.configs.disableTypeChecked`, fatal check before every case). C1 43 texts x 7 core places asserts the exact policy list `[{no-restricted-syntax, M66}]`, with texts 34-37, 42, 43 named "intended refusal" and the same matcher. C2 3 texts x 7 places asserts `[{no-restricted-properties, MLT}]`. C3 46 texts at `src/cli/x.ts` and C5 26 controls x 8 places assert `[]`. A script checked all 72 texts (43 + 3 + 26) occur byte-exact in the ticket (0 missing).
- 43ff599 T2 (green, `eslint.config.js` only): the entry right after gf-arch63 entry 2 (last `coreSyntax` entry) with the one comment line, selector and message verbatim from the ticket, plus `"toLocaleTimeString"` after `"toLocaleDateString"`; then `prettier --write`. The file is byte-identical to the BA/PM candidate plan68-cand.config.js. `git diff --numstat` 17 added, 7 removed; two hunks (`@@ -80,13 +80,16 @@` locale array reflow, `@@ -175,6 +178,13 @@` entry, pure additions).

Red (T1 file alone, 3b1fe93 config, vitest): 576 cases, 322 fail, 254 pass, 0 skipped, 0 todo. The 322 are C1 301 and C2 21, every one `expected [] to deeply equal [ ... ]` (0 policy messages, none fatal); the 254 passes are C3 46 and C5 208. Matches criterion 6.

Green: the new file 576 of 576. `vitest run test/lint test/build` 2977 of 2977 (36 files). Criterion 7 normalized check (whitespace stripped, commas before `]`, `)`, `}` dropped, the one comment line removed): the new text equals the old text with exactly the `,"toLocaleTimeString"` insertion after `"toLocaleDateString"` and the entry after gf-arch63 entry 2 (C7_NORMALIZED_OK).

Gate (Node v26.12.1 on Linux, `NODE_OPTIONS=--max-old-space-size=4096`, each command under `timeout`):
- `npm ci` ok; `npm run lint` (type-aware `eslint .`) exit 0, 0 messages; `npm run typecheck` exit 0; `npm run build` exit 0.
- `npx vitest run --coverage --coverage.reportOnFailure=true`: first run 5814 tests, 5813 passed, 1 failed, 0 skipped, 0 todo. The one failure was the known CAP-093 H3 property test (`test/core/model/yaml-duplicate-keys-property.test.ts`, "H3: 0 counterexamples over 3000 seeded files") at 5 s TestTimeoutError under load (5041 ms). Run alone: 1 of 1 passed in 1.47 s. Full re-run: 909 suites, 5814 of 5814 passed, 0 failed, 0 skipped, 0 todo, exit 0 (coverage 98.38% statements, 94.64% branches, 99.73% functions, 98.95% lines).
- `node scripts/check-licences.mjs` ok; `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` exit 0, "No findings."
- `npx prettier --check eslint.config.js test/lint/core-type-wrapped-keys.test.ts` clean.
- `git diff --stat main...HEAD`: exactly `eslint.config.js` (+17 -7) and `test/lint/core-type-wrapped-keys.test.ts` (+156); `git diff main -- src` empty; no existing test file changed.
- Type-aware `npx eslint src eslint.config.js` with the branch config, run in a detached scratch worktree of 3b1fe93 (node_modules symlinked, the `src` replaced per head, branch config copied in), exit 0 with 0 messages on: CAP-094 8333e22 (35 ts files), CAP-097 56bcada (35), CAP-099 171d76b (35), CAP-010 dddab88 (34). The scratch worktree is removed and pruned. Matches the Tech Lead probe.

Deviations from the plan: none. The test file is the TL draft with the header comment renamed, formatted by Prettier.

Not checked: Node 24.11.0 floor and macOS (`UNKNOWN - verify`; lint reads syntax only, the CI matrix covers both). The `fatal: not a git repository` line in the `test/lint test/build` run in the `test/lint test/build` run was not investigated (all 2977 pass; the new file does not call git). G3 and A1 binding-route forms stay controls only; `toLocaleUpperCase`/`toLocaleLowerCase` untouched (out of scope).
