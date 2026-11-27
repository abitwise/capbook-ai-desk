---
id: 20261127T231535Z-architect-design-decision-70701ec2
kind: decision
by: architect-design
at: 2026-11-27T23:15:35.698Z
verified_by: 
confidence: high
refs:
  - ADR-0002
  - ADR-0001
  - CAP-001
  - CAP-005
  - NFR-08
  - eslint.config.js
  - tsconfig.json
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
supersedes: 
seal: sha256:45de4d55ac3092f04593d0b60c3de9fe995dbcd4d5b9e7812fb22ad6033d0109
---

Decision: RATIFY both CAP-001 re-plan T5 floor additions to ADR-0002 rule 2, as implemented in commit 8a12023, with no adjustment. Architect/Design, subtask gf-arch11, 2026-11-27. Answers Tech Lead note 20261127T225939Z-tech-lead-decision-fe34970e (T5) and engineer note 20261127T231040Z-software-engineer-observation-4e75d6f3.

What is ratified (ADR-0002, amended in place, marked "(gf-arch11)"):
- (a) `globalThis` and `global` are in the shared `coreGlobals` array, so every src/core tier inherits them through `tier()`.
  - Why: a reference to the global object is the one route by which `globalThis.fetch`, `globalThis.Date.now()`, computed keys and aliases get past the name-based bans. No core code needs the global object, because rule 1 passes values in.
  - `no-restricted-globals` flags only global-scope references, so a local binding named `global` is allowed.
- (b) The three src/core tier globs and the type-aware block match `*.{ts,mts,cts}`. `tsconfig.json` includes `src/**/*.mts` and `src/**/*.cts`.
  - Why: before this, an .mts or .cts file under src/core matched no config block. `eslint .` skipped it silently, while tsc still compiled it.
  - Accepted edge: the type-aware block matches `**/*` but the include covers mts/cts only under src/. An .mts or .cts file elsewhere fails lint with a project-service error. That failure is loud, not silent, so it is accepted.
  - Any later src/core block (CAP-020's decimal.ts exception, the M2 provider exception) uses the same extension set.
- Both additions add bans and relax nothing.

Rejected alternatives (recorded in ADR-0002 Alternatives):
- `{object: "globalThis", property}` pairs. They miss aliases and computed keys, and they would repeat every banned global.
- Forbidding .mts and .cts under src/core. That needs a separate file-name check and is a module-format rule, not a determinism rule. Security/NFR may still choose it.

New scoping sentence (Consequences): rule 2 catches direct use. It is a tripwire against accidental use, not a containment boundary against code written to evade it. Rule 6 tests and review cover the rest.

CAP-005 rebase (measured with a three-way `git merge-tree` of 73fc22e, 4b3a2c0 and 0a5715c; no ref written):
- eslint.config.js merges cleanly. The result must keep all of these:
  - CAP-005's `tier({..., syntax = coreSyntax})` parameter, and `modelSyntax = [...coreSyntax, ...]`;
  - `coreGlobals` used unchanged by every tier, so the globalThis/global ban reaches the model tier;
  - the `{ts,mts,cts}` glob on all four blocks, the model tier call included (it carries `syntax: modelSyntax`);
  - the `tools/grugops/` ignore.
- test/lint/determinism.test.ts CONFLICTS, because both branches add `it` cases at the same place. Keep both sets unedited:
  - CAP-001's globalThis, global, .mts and .cts cases;
  - CAP-005's `**`/`**=` and bare-Date() model-tier cases.
- CAP-005's pow-operator.ts fixture does not touch the global object, so its "no findings under src/core/book" check still holds.

Residuals for Security/NFR (not decided here; the owner of NFR-08 rates them):
- Probe on 2026-11-27: the CAP-001 config at 4b3a2c0, with `disableTypeChecked` as the lint tests use, each snippet linted as a file under src/core/model.
  - Not flagged: dynamic `import("node:http")`, `createRequire` (node:module) followed by a call to the function it returns, direct `eval`, an alias such as `const D = Date; D.now()`, and `Reflect.get(Date, "now")`.
  - Flagged: `require()` in a .cts file, by @typescript-eslint/no-require-imports. That comes from the recommended set, not from rule 2.
  - Not checked: `new Function` under the full type-aware run (no-implied-eval). UNKNOWN - verify.
- Recommendation on dynamic import/createRequire: close the two network-reaching vectors and leave the alias, eval and Reflect class to review.
  - The close is three rule 2 additions in src/core: ban `node:module` and `module`; add an `ImportExpression` selector to `coreSyntax`, so every tier inherits it, CAP-005's modelSyntax included; add `require` to `coreGlobals`.
  - No M0 src code uses `import(`, `require(` or `createRequire` (grep of src/ on both branches).
  - This NEEDS an ADR-0002 rule 2 amendment, one line each, carried by a BA/PM ticket or by CAP-006. The M2 provider exception would then also lift the ImportExpression selector, if the provider needs it.
  - No ADR-0001 change.
- Recommendation on the esbuild 0.28.2 install script: it is dev-only (lockfile `"dev": true`, pulled in by vite), and every tool runs without it.
  - Keep it unapproved, and make the posture an explicit ADR-0001 rule: no dependency install script runs, and approving one needs an ADR-0001 amendment that names the package and version. CI holds the same posture through CAP-004.
  - This NEEDS a short ADR-0001 amendment after Security/NFR rates it. No ADR-0002 change. ADR-0001 was NOT edited here.

Not done here: no ticket, board, src/ or branch edit, and no commit.
