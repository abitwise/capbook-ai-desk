---
id: 20261127T231840Z-qe-e2e-observation-eec1a367
kind: observation
by: qe-e2e
at: 2026-11-27T23:18:40.489Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0002
  - NFR-08
  - NFR-09
  - NFR-12
  - eslint.config.js
  - scripts/check-licences.mjs
  - test/lint/global-and-extensions-qe.test.ts
  - test/scripts/check-licences-shape-qe.test.ts
supersedes: 
seal: sha256:a05de8a1bd98003f5192d14dd914dc746e4d17f7c1c4d66705799e44cbae15ff
---

QE/E2E re-review evidence for CAP-001: the earlier gaps re-run, the re-plan T1-T5 Given/When/Then checked, and the QE tests added. Recorded as observation (artifact-ref is refused on this host). Head 4b3a2c0, QE tests 73c3bc8.

Earlier QE gaps (verdict 20261127T225459Z-qe-e2e-observation-c7ddc90e), re-run with the same repros:
1. Lint ignore covered all of tools/: CLOSED. A scratch tools/capdesk-probe/x.js holding `Date.now()` and an undefined call now gets linted. `npx eslint tools/capdesk-probe/x.js` exits 1 with "no-undef", and `eslint .` with the probe exits 1. tools/grugops/note.js is still "File ignored". The probe was removed.
2. Licence gate failed open with no packages map: CLOSED. `{}` exits 1 (lockfileVersion undefined + no packages map). A v1 lockfile with a package only under `dependencies` exits 1 (lockfileVersion 1 + no packages map). packages null, [] or "x" exit 1.
3. Dependency check read only `dependencies`: CLOSED. optionalDependencies, peerDependencies, bundleDependencies and bundledDependencies with a name outside yaml/zod each exit 1 and name the field and the package.
4. globalThis / .mts / .cts lint bypasses: CLOSED for what T5 covers. In real files under src/core/model, linted type-aware with `npx eslint src/core`, these all fire no-restricted-globals: `globalThis.fetch`, `globalThis.Date.now()`, `const g = globalThis`, `global.process`, `(globalThis as {...}).fetch` and `globalThis["fetch"]`. A real .mts and a real .cts file with `Date.now()` fire no-restricted-properties. Dynamic import() is still not flagged, as planned (residual).
5. Missing lockfile or package.json gave a stack trace: CLOSED. Each gives exit 1 and one line, "check-licences: cannot read <path>: ENOENT ...". A directory passed as the lockfile gives "cannot read <path>: EISDIR". Invalid JSON in either file gives "cannot read <path>: <parse error>".

Re-plan T1-T5 Given/When/Then (move note 20261127T225939Z-tech-lead-decision-fe34970e):
- T1: isPathIgnored is true for tools/grugops/note.js and false for tools/capdesk-probe/x.js (test/lint/scope.test.ts, and by hand). `npm run lint` exits 0 on the clean tree. PASS.
- T2: the no-packages fixture exits 1 and names the missing packages map. The lockfile-v1 fixture exits 1 and names lockfileVersion 1. licenceProblems({}) and ({packages: []}) each return ["lockfile has no packages map"]. The real lockfile exits 0. A non-object entry is shown as "(no-version) (none)" and does not crash. PASS.
- T3: the optional-dep fixture exits 1 and names fixture-extra-opt and optionalDependencies. peerDependencies {fixture-peer} is named; {zod} gives no problem. bundleDependencies true gives one problem naming the field. bundledDependencies ["fixture-bundled"] is named. PASS.
- T4: main() on a missing path gives code 1 and stderr starting "check-licences: cannot read" with the path. A temp dir with no package.json names the package.json path. PASS.
- T5: globalThis.fetch as src/core/model/x.ts fires no-restricted-globals and is silent as src/cli/x.ts. Date.now() as src/core/x.mts fires no-restricted-properties and names Date.now. lint and typecheck exit 0 on the clean tree. PASS. The engineer resolved the UNKNOWN: lintText with a virtual .mts/.cts path works under disableTypeChecked.

Test integrity: `git diff --numstat 7a2f0e4 HEAD -- test/` shows 0 deleted lines in all 13 files. The QE files from 7a2f0e4 (determinism-breadth.test.ts, check-licences-qe.test.ts) are unchanged. vitest.config.ts is unchanged since 73fc22e.

Break attempts on the new code (real CLI on scratch lockfiles, 49 shapes): every malformed shape fails closed. lockfileVersion "3" (string) and 4 are refused. A null, array or number lockfile root is refused without a crash. Licence values that are objects, arrays, numbers or lower-case are reported. A `__proto__` key in packages or dependencies is reported. A BOM is refused as unreadable. dependencies given as an array or a string fails. optionalDependencies null, bundleDependencies false and a mixed bundle array fail closed. Empty or allowlisted fields pass. Duplicate JSON keys resolve last-wins, the same as npm. See the residuals in the verdict note for the shapes that pass.

QE tests added in 73c3bc8 (tests only, no product change):
- test/lint/global-and-extensions-qe.test.ts, 41 cases:
  - 7 forms of global-object access (member, bracket, cast, alias, for globalThis and global) are banned in each of src/core, book, context, artifacts and model.
  - None of them fire in src/cli. A shadowing local `globalThis` parameter does not fire.
  - .mts and .cts get the node:http ban and the globalThis ban, the node:fs ban in context, artifacts and model, and the Math.sqrt ban in model. node:fs stays allowed in src/core/book.
- test/scripts/check-licences-shape-qe.test.ts, 10 cases (the lockfile and dependency-field shapes above).
- Mutation check: switching the globalThis ban off, narrowing the src/core tier glob back to *.ts, loosening the version check to == and treating null/false fields as absent turned 41 cases red. The product files were restored with `git checkout`.
