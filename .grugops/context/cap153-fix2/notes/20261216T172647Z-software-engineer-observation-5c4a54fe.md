---
id: 20261216T172647Z-software-engineer-observation-5c4a54fe
kind: observation
by: software-engineer
at: 2026-12-16T17:26:47.027Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - 0f69d42e
supersedes: 
seal: sha256:60a70a07ef2d6b6710f8125e2626a4f00d4cd992e65c8ea70e301af10db24fc6
---

CAP-153 fix 2 (QE F2, verdict ab3affb1), plus review remark 3 (note 3ea0ea2a). Worktree /tmp/capdesk-cap153, branch grugops/ticket-to-pr-CAP-153, d9d56161 -> **new head 0f69d42e**. Not pushed, merged or rebased. Three commits:
- 301e7c36: `builderImports` reads the TypeScript syntax tree, with the F2 cases.
- aa4f4f52: the leak check also refuses the checkout's own path. It can be dropped alone.
- 0f69d42e: three probe strings written as escapes, because invisible-chars was red on the raw characters.

Diff vs d9d56161: test/helpers/fixture-cache.ts +75/-40; test/build/fixture-cache.test.ts +139/-0 (appended only, **0 E-lines**). The cachedFixture API, KEY_INPUTS and FORMAT are unchanged.

## Approach and why
- Root cause: a regex cannot tell code from comments, strings and templates, so each patch moves the hole. QE's 3-line patch closes the known forms, not the class.
- ADR-0035 section 1.4 says "the helper parses the imports", and no criterion fixes a method, so the parser is allowed. `typescript` is already a devDependency. The five import and export regexes are gone.
- Every import and export-from declaration gives its specifier, unescaped. These throw before any build: a source with a syntax error (parser recovery could lose an import), a specifier that is not a string, any `import` keyword use except `import.meta`, and `require`, `createRequire` or `getBuiltinModule` in the raw text or in an unescaped name or string. The raw-text `import(` check stays.
- The error wording is unchanged.
- One rule exists only for an existing guard row: a comment right after `import` or `export` (with a specifier) is refused, because the row `import /* c */ x from "./lib.mjs"` pins that. So W1 and W2 are refused, and W3 to W6 are found (miss). Dropping the rule would need an E-line.

## Cost of loading typescript (core 6, 5 runs)
- Load: 203 to 207 ms, about 64 to 72 MiB more RSS and 8 to 9 MiB more heap, once per worker process that imports the helper. It is not loaded in the heavy child, whose heap is the one capped.
- Parse: about 14 ms warm per 150-line builder file, on each cachedFixture call.
- Not lazy, since every call computes the key and so needs the parser.

## Evidence
- Red at d9d56161 plus the new F2 cases: 26 failed, 188 passed (214). The 26 are W1 to W6 twice (sibling change, and "yaml"), 9 of QE's 28 forms, 4 further forms, and import text in strings being refused.
- Green: 214/214. Leak cases red first: 2 failed, 214 passed; then 216/216.
- At 0f69d42e: guard 216/216 with GITHUB_ACTIONS unset and `true`.
- Against V8's own module parser (`vm.SourceTextModule` moduleRequests) as the oracle, with the specifier allow-list opened: 30000 generated sources (880 invalid) and 507 real module files from node_modules, dist and scripts. New scanner: 0 silent drops (each equal to V8 or refused). Old scanner: 2872 and 19 wrong results.
- Key: wherever the old scanner was right and the new one accepts, both give the same specifiers in the same order, so the key does not move for those files. No builder exists yet.
- 13 planted faults, all red: syntax errors ignored, loader check off, loader check on raw text only, keyword check off, import.defer allowed, export-from skipped, specifier not checked, comment rule off, `import(` check off, bare imports dropped, and checkout path not checked in the result, in a file, or as a realpath.
- Other guards: heavy-files 4, root-guard 9 and src-layout 151 at aa4f4f52; heavy-files-qe 3, orphan-tests 26, no-skip 61 and invisible-chars 8 at 0f69d42e. All pass.
- lint and typecheck exit 0 at 0f69d42e; build exit 0 at aa4f4f52 (only a test file changed after). prettier --check passes on both files.
- Gate count delta vs d9d56161: +53 tests in one light file.

## Open
- The checkout-path refusal goes one step past ADR-0035 section 1.4, which names only the destination path. The Architect may want one line there.
- Import text inside a plain string (`"import x from 'y'"`) is now accepted, as it is not an import. The old scanner refused it.

Not checked: the full suite and a re-gate (the Orchestrator's). macOS is UNKNOWN - verify. Modules loaded by other means (a Worker, a child process, eval of built-up text, a name built at run time) are outside this scan, as before. Remarks 1, 2, 4, 5 and 6 of 3ea0ea2a were not touched.
