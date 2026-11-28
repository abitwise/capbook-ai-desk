---
id: 20261128T083937Z-security-nfr-decision-cf935fbb
kind: decision
by: security-nfr
at: 2026-11-28T08:39:37.615Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - CAP-052
  - CAP-004
  - CAP-005
  - ADR-0001
  - ADR-0002
  - NFR-08
  - eslint.config.js
  - tsconfig.build.json
supersedes: 
seal: sha256:abf14bbdb65372bda178ac2b2cb727676052aa2498f8a25beb083c0f080aaa5a
---

Security/NFR accepted risks and later-ticket items from the CAP-001 R1 re-check (subtask cap-001-sec2, 2026-11-28, head 8b99e6a). This note goes with the result observation of this run (PASS_WITH_ACCEPTED_RISKS, R1 closed). It adds to decision 20261127T232719Z-security-nfr-decision-3a508e9c and changes nothing there: A1-A7 and L1-L4 stand as written. Each item names a role owner. The human owner confirms the accepted risks at the merge decision. This note does not claim that confirmation. Nothing here blocks CAP-001.

Every probe below was a file written uncommitted in my worktree and removed afterwards. The tree was clean after. Lint means the real eslint.config.js.

## Later-ticket item
X1. An extensionless JS file under src/core escapes lint, typecheck and build, and Node runs it. Severity: low (not high, so it does not block). Recommended carrier: CAP-052. Owner: ba-pm.
- Measured: src/core/model/noext held `import http from "node:http"` and a `Date.now()` call.
  - `npm run lint` exit 0.
  - `npx eslint src/core/model/noext` gives only "File ignored because no matching configuration was supplied".
  - Node 26 `import("./src/core/model/noext")` ran it as ESM (package type module) and printed its output.
- Why it is not required now:
  - It never reaches dist. Even a literal `import("./noext")` from a .ts file fails typecheck with TS2834.
  - Running it needs a computed `import()`, `createRequire` or a spawn. Those are the L1 routes already deferred to CAP-052.
  - A file named this way is a deliberate shape, not an accident, and review sees a new file.
- Why lint cannot close it, measured: a scratch config that imports the real config and appends a block on `files: ["src/core/**/*"]` with `ignores: ["src/core/**/*.{ts,mts,cts}"]` still lints exit 0 with noext, x.JS, x.jsx and x.es6 present. ESLint does not enumerate these files.
- The close: a filesystem allow-list test. It needs no ADR amendment: Architect ruling 20261128T081742Z-architect-design-decision-a3cb6569 already says src/core holds TypeScript modules only. So BA/PM can split it out of CAP-052 if CAP-052 stays blocked on the L1-L4 amendment. A scratch prototype (recursive readdirSync, allowing only names ending .ts, .mts or .cts) flagged all 5 probes and exits 1: noext, x.JS, x.jsx, x.es6, and node_modules/x.js.
- Proposed criterion:
  - Given a file under src/core whose name does not end in .ts, .mts or .cts (extensionless, x.JS, x.jsx or x.es6), when `npm test` runs, then a test fails and names the file.
  - Given the clean tree, when `npm test` runs, then it passes.
- Mechanism (tech-lead to choose): walking the working tree also catches X2, but it fails locally on OS litter such as a macOS .DS_Store. Walking `git ls-files src/core` avoids that and misses only git-ignored files.
- Sequencing: as CAP-052, before EPIC-001 closes. Recommended before CAP-007 brings real code into src/core.

## Accepted risks
X2. A .js file under src/core/node_modules/ escapes lint (ESLint's default ignore). With a .d.ts beside it, lint, typecheck and build exit 0, and vitest would run it from src (QE measurement).
- Measured: `git check-ignore -v` matches it to .gitignore:1 `node_modules/`, so it cannot be committed without `git add -f`.
- QE measured that dist does not hold it and `npm pack` excludes it.
- It is local to one dev machine only. The X1 tree-walk variant would also catch it.
- Severity low. Owner: architect-design (ADR-0002).

X3. x.JS, x.MJS, x.CJS, x.jsx and x.es6 under src/core are not linted.
- Measured: `npm run lint` exit 0 with x.JS and x.es6 present. Node `import()` of x.JS, x.es6 and x.jsx gives ERR_UNKNOWN_FILE_EXTENSION.
- QE measured that a static import fails typecheck and build (TS2307, TS6142).
- Inert on Linux, and the X1 test closes it at no extra cost.
- macOS: UNKNOWN - verify. An import of "./x.js" might resolve to x.JS on a case-insensitive file system. The build would still exit 2 (TS7016, allowJs false), and the Linux CI in CAP-004 would fail with TS2307.
- Severity low. Owner: architect-design.

X4. A top-of-file `/* eslint-disable no-restricted-syntax */` in src/core/model/dis.js silences the TypeScript-only error (measured: eslint exit 0).
- This is the same evasion class as A1: lint is a tripwire for direct use (ADR-0002 gf-arch11), and review sees the directive.
- Severity low. Owner: architect-design.
- Optional for the CAP-052 amendment, not required: `linterOptions: { noInlineConfig: true }` scoped to src/core would close directive evasion for TS and JS alike.

X5. A case-varied folder gets no src/core rules.
- Measured: src/Core/x.ts with `import http from "node:http"` and `Date.now()` lints exit 0, builds exit 0, and ships dist/Core/x.js.
- This is not specific to case. Any src folder outside src/core is outside rule 2 by design. eslint.config.js holds no import-boundary rule (grep), so a src/core module that imports a helper from such a folder is an indirection lint does not follow.
- Backstops: review, and the ADR-0002 rule 6 determinism test (CAP-005 helper), which catches a real clock read at run time.
- Severity low. Owner: architect-design.
- Optional question for the CAP-052 amendment: should src/core be barred from importing src modules outside src/core?

## Concurrence, no new item
noEmitOnError is unset. Measured: a failed build (exit 2) still wrote dist/core/model/y.{js,d.ts}. No banned JS is emitted, so it has no R1 impact.
- Owner: release-manager, through CAP-004: build from a clean dist, and gate pack and release on the build exit code.
- This sits with the existing A3/A6 release-manager items.
