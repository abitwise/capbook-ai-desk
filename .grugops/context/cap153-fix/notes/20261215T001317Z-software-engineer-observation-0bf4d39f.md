---
id: 20261215T001317Z-software-engineer-observation-0bf4d39f
kind: observation
by: software-engineer
at: 2026-12-15T00:13:17.393Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - ADR-0035
  - d9d56161
  - d8917473
  - affa83b4
supersedes: 
seal: sha256:c9ba7bcc940bb721f2432715fd7bc5b5dcc87f48bc3f1fa06a8098d613d1bea2
---

CAP-153 fix delivery (QE F1 and F2, verdict affa83b4). Worktree /tmp/capdesk-cap153, branch grugops/ticket-to-pr-CAP-153. It fast-forwarded 655180f1 -> d8917473 (the QE head, no merge commit), then one commit: **new head d9d56161**. Not pushed, not merged.

Diff vs d8917473: test/helpers/fixture-cache.ts +40/-7; test/build/fixture-cache.test.ts +168/-0 (appended only). **No existing line is edited; E-lines: 0.** No other file changed.
- F1: in `discard()`, the fallback `rmSync` now sits in its own try/catch, so discard never throws. That was the only cleanup on the hit path that could throw: utimes, housekeep, store and evict were already caught. `emptyDir(out)` works on the caller's dest, not the cache. The damaged entry stays in place on an unwritable cache. Every restore re-checks it, so it is never handed out, and each later call rebuilds and logs `corrupt`.
- F2: `builderImports` now recognises the strict forms, compact spellings included (`import{a}from"x"`, `export*from"x"`, `import*as n from'x'`, `import d,{e}from"x"`). A `{...}` name list may hold names, `as`, commas, whitespace and // or /* */ comments.
- F2, fail closed: after those forms and local `export {..}` lists are blanked out, any `import` (except `import.meta`), `export *`, `export {`, `require`, `createRequire` or `getBuiltinModule` left in the source throws `fixture-cache: ... form the scanner does not recognise`. That is the ADR-0035 section 1.4 behaviour (it throws, before any build). `node:module` is refused as a specifier.
- G1 sees all of this through `builderImports` (`contractViolations`), so `import{parse}from"yaml"` is caught.
- New cases (18): F1 x3 (entries/ read-only; the root and entries/ read-only; a restore copy error in a read-only cache: result returned, `corrupt` logged, a rebuild on the next call), F2 sibling-miss x3, F2 refused x11, F2 recognised forms x1.
- F3 (LOW, accepted) is not fixed and not ported.
