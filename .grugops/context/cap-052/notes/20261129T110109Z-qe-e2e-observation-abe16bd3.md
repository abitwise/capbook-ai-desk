---
id: 20261129T110109Z-qe-e2e-observation-abe16bd3
kind: observation
by: qe-e2e
at: 2026-11-29T11:01:09.720Z
verified_by: 
confidence: high
refs:
  - CAP-052
  - ADR-0002
supersedes: 
seal: sha256:c0189b35696dbef172288927f4d36f59fcae0d81b5963b56330d6b1b12154baf
---

CAP-052 QE/E2E short re-review, round 2 (subtask cap-052-qe2), 2026-11-29. Scope: 0baa688..31c8bb1 (3998116, 31c8bb1), criteria 19-22, plus 10 and 18 for the unedited-tests rule, and my round 1 gaps 1, 2, 3 and 6 (note 20261128T234455Z-qe-e2e-observation-5b7d6970). Gaps 4 and 5 belong to CAP-063 and were not re-tested. Node v26.12.1, ESLint 10.16.0, typescript-eslint 8.74.0, Linux.

RESULT: PASS. Criteria 19-22 hold, and gaps 1, 2 and 3 are closed. Gap 6 is closed as ruled: every `%` spelling is refused. But the same class of route is still open through other characters (new gap N1, HIGH). N1 does not block under the ticket as written: ADR-0002 rule 2 gf-arch26 B3 names only `%`, and closing N1 needs an Architect amendment, which the engineer may not make. Security/NFR should rate N1 in this ticket's review and decide whether it holds the merge.

## Gaps
- Gap 1 (process named imports): CLOSED. Measured in book, positions, src/core/x.ts and book/deep/x.mts, each refused with no-restricted-imports and the gf-arch26 tag: default import plus a named import, `export *`, `export * as`, `import type`, inline `type`, a string-literal import name (`import { "hrtime" as h }`), `export { hrtime as default } from`, and `env`. Still allowed, as ADR-0002 allows: `import { default as p }` and `export { default } from`. Both bind the default export under another name, accepted risk A1.
- Gap 2 (perf_hooks): CLOSED. Default, type, `export *`, `export { performance } from "perf_hooks"`, the side-effect import, `monitorEventLoopDelay`, and `import ph = require("node:perf_hooks")` in a .cts file are all refused and tagged, in book, positions, artifacts and model.
- Gap 3 (crypto): CLOSED in all five tiers (book, positions, context, artifacts, model). Refused and tagged: `createHash` imported alongside a refused name, `{ default as c }`, `{ "randomBytes" as r }`, `export *`, `export * as`, `export { randomFillSync } from`, inline `type webcrypto`, and `subtle` and `generateKeyPairSync` from the bare `crypto`.
- Gap 6 (`%` specifiers): CLOSED as ruled. The checker refuses all 7 criterion 22 spellings. The 8 accepted specifiers of criterion 18 still pass, and so does the real run.
- N1, NEW, HIGH, not blocking under the ticket as written (NFR-08; ADR-0002 rule 2, "a relative specifier must resolve inside src/core"). This is the class behind gap 6. The checker resolves a specifier as a posix path, but Node resolves it as a WHATWG URL, and some characters other than `%` make the two differ:
  - (a) A query or fragment. src/core/model/zzq.ts held `export { where } from "../../cli/zzq_target.js?/../../core/model/zzq_decoy.js";`. tsc normalises the path to the core decoy, so it typechecks with no `@ts-expect-error`. The checker normalises it inside src/core and accepts it. Node drops the query and loads dist/cli/zzq_target.js. The same holds with `#` in place of `?`.
  - (b) An ASCII tab or CR inside a segment, as in `"../.\t./cli/zzq_target.js"` (a `\t` escape or a raw tab). The checker reads `.<TAB>.` as an ordinary name and accepts the specifier. The URL parser strips the tab, so Node reaches src/cli. This one needs a `@ts-expect-error`, as gap 6 did.
  - Measured in a scratch copy of 31c8bb1 (git archive, node_modules linked), with nothing written to the repository: type-aware `npx eslint` on the probe files exited 0, `tsc --noEmit -p tsconfig.json` exited 0 and `npm run build` exited 0. Running the built code printed "zzq: src/cli reached" and "zzt: src/cli reached". The checker was extracted read-only from test/build/src-layout.test.ts and run on synthetic text. It ACCEPTS `?`, `#`, the tab-escape form, the raw-tab form and the CR form, and REFUSES `../%2e%2e/cli/x.js`. Not run: the checker's real run over `git ls-files` in that copy, because the worktree guard refused `git init` in the scratchpad. I did not work around the guard.
  - Suggested fix shape, for the Architect: the B3 reasoning ("no module name in src/core needs it; refuse, not decode") covers these characters too. Refuse `?`, `#` and every C0 control or space in a src/core specifier, or keep an allow-list of specifier characters. CAP-063 edits the same `ok` expression and could carry it, or CAP-052 could take one more B3 line. Either way it needs an Architect line first.
- N2, LOW, not blocking. `allowImportNames` does not see TypeScript import-equals: `import p = require("node:process"); p.hrtime();` and `import c = require("node:crypto"); c.randomBytes(4);` in .cts files, and `export import p = require("node:process")`, get no no-restricted-imports error. The only rule that refuses them is `@typescript-eslint/no-require-imports`, from recommendedTypeChecked, so lint still exits 1 on each. This is no regression: the old importNames entries missed import-equals too. The QE commit pins that tripwire.
- INFO, no route: `node:crypto/`, `node:crypto?x`, `node:crypto#x`, `node:process?x`, `node:perf_hooks/` and `node:perf_hooks?x` pass lint, and the checker's `node:.+` accepts them. Node v26.12.1 refuses every one with ERR_UNKNOWN_BUILTIN_MODULE, and tsc would need a `@ts-expect-error`. The checker refuses `NODE:perf_hooks`, and Node refuses it too. `typeof import("node:perf_hooks")` in a type position and `import.meta.resolve(...)` load nothing.

## Unedited tests (criteria 10 and 18)
- `git diff --name-status 0baa688 31c8bb1`: exactly M eslint.config.js, M test/build/src-layout.test.ts, A test/lint/core-imports-allow.test.ts.
- `git diff 0baa688 31c8bb1 -- test/ | grep -E '^-[^-]'`: one line, the declared `const ok = fileName.includes("\\")`. In src-layout.test.ts the only additions are the B3 comment line, the new `ok` line and the appended describe. No existing case, row, title or assertion changed. package.json and the lockfile are unchanged since 1c360d5. No non-ASCII character appears in the three changed files.

## Gate
- Branch head 31c8bb1 (this worktree): `npm ci` 0; `npm run lint` 0; `npm run typecheck` 0; `npm test` (vitest --coverage) 53 files and 1279 tests, all passed, 0 failed; the JSON gives numPendingTests 0 + numTodoTests 0, so skip count 0; all files 98.88% lines; `npm run build` 0; `node scripts/check-licences.mjs` ok; `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0` "No findings." exit 0.
- Merge with local main afbe11c: `git merge-tree --write-tree main 31c8bb1` exit 0, tree fafd64c589185076a678e9e3d2096c48d3c7b7ad, no conflict. I checked that tree out through an unreferenced commit object e0e00d3 (commit-tree; no ref moved, main untouched):
  - test/build/invisible-chars.test.ts (CAP-058 guard): 8 of 8 passed;
  - lint 0, typecheck 0, build 0;
  - `npm test`: 56 files and 1317 tests, all passed, skip count 0.
- QE commit f7fd48a: lint 0, typecheck 0, build 0; `npm test`: 54 files and 1409 tests, all passed, skip count 0. Merged with main: tree 10230e37041f65f7b4ba3ba397cc8fc751d09c73, no conflict. On that tree the CAP-058 guard, src-layout, core-imports-allow and core-imports-allow-qe ran 4 files and 260 tests, all passed.
- Not checked: the Node 24.11 floor and macOS (UNKNOWN - verify).

## Tests added
- Commit f7fd48a on top of 31c8bb1 adds one new file, test/lint/core-imports-allow-qe.test.ts. No existing file changed. It holds 130 cases:
  - 102 refused cases, each asserting no-restricted-imports and the gf-arch26 tag: G1 has 8 routes in 4 tier (a) paths, G2 has 9 routes in 5 tiers, and G3 has 6 routes in 4 tiers plus the .cts import-equals case;
  - 23 src/cli cases with no import error;
  - 5 import-equals cases pinned to @typescript-eslint/no-require-imports (N2).
- On the 0baa688 config, 102 fail and 28 pass; on 31c8bb1 all pass.
- N1 is not pinned. checkSrc lives inside src-layout.test.ts and a new file may not import it, and a test that passes today would assert the open route.
- Branch note: the commit is NOT yet on grugops/ticket-to-pr-CAP-052. That branch is checked out in the engineer worktree agent-a56741aa81eccbc35, so I could not switch to it here, and I did not move a ref that another worktree has checked out. The commit is kept on the new local ref grugops/ticket-to-pr-CAP-052-qe2 (f7fd48a, parent 31c8bb1). The Orchestrator can fast-forward the ticket branch to it (`git merge --ff-only f7fd48a` in that worktree). Nothing pushed or merged, and main untouched.

## Next
QE does not move the board (per brief). Recommended: In Review -> In Security/NFR. Security/NFR confirms the gf-arch26 additions, rates N1 and decides whether it holds the merge, and places N2.
