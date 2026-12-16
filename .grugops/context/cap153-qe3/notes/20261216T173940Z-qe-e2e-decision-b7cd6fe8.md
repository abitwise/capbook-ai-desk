---
id: 20261216T173940Z-qe-e2e-decision-b7cd6fe8
kind: decision
by: qe-e2e
at: 2026-12-16T17:39:40.677Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - 0f69d42e
supersedes: 
seal: sha256:5ab9251ad4c4735158c2823ea88d730b52329df84baa8b189be872b0ce780e91
---

**PASS_WITH_GAPS** (CAP-153 QE re-check of F2 at 0f69d42e). F2 is closed for every static import, export-from and require form tried, and F1 stays fixed. The open gaps are all LOW. **By the letter of the routing rule "a form that cannot be found must throw", some eval, `new Function` and path-escape forms do not throw** (gap 1). I rate them LOW because nobody writes them by accident. If the Orchestrator wants that rule held strictly, gap 1 goes back to the engineer.

## 1. The old findings
- W1 to W6, end to end (store, change lib.mjs, call again): all pass. W1 and W2 are refused; W3 to W6 miss. With `"yaml"` each is refused (the guard's own rows).
- My 28 forms with `"yaml"`: 28 of 28 refused. The same 28 pointed at `./lib.mjs`, end to end: 0 stale hits. At d9d56161, 9 of them were stale.
- The raw `import(` text check is unchanged.

## 2. Variants aimed at a parser
Each form was run as a real file in Node to see whether lib.mjs loads, then through the cache with lib.mjs changed.
- **Right (a miss, a refusal or a thrown error):** `import type`, `{ type x }`, `export type`, also under `@ts-nocheck`; default imports named `type`, `defer`, `source`, `from`; `import x = require()`; `with {}` and JSON attributes; `import.meta.resolve` followed by `import()`; createRequire under an alias, a namespace or a default import; `export * from "node:module"`; destructured getBuiltinModule; JSX; TypeScript annotations; syntax errors; an HTML comment; BOM, hashbang, both together, and a hashbang holding `/*`; CR and U+2028 line ends; escaped names, keywords and specifiers.
- `%62`, a tab, `?q=.mjs` or `#x.mjs` in a `./` specifier throws a plain ENOENT, not a `fixture-cache:` message. It is loud, so it is safe.
- `import.meta.resolve("./lib.mjs")` alone is accepted. That is right: it loads nothing.
- **Fuzz against V8's own module parser** (my own generator: comments, regex literals, templates, line ends, contextual keywords): 24000 sources, 20777 valid, **0 dropped imports**, 0 crashes. The same generator at d9d56161 found 1154 wrong results in 12000.

## 3. F1, old tests, mutants
- The 7 F1 variants and the two unusable-directory cases pass.
- Guard: 216/216, with GITHUB_ACTIONS unset and `true`. `git diff --numstat` from d8917473 and from d9d56161 on the test file: 307 and 139 added, 0 removed. No existing line changed.
- 29 mutants on the touched parts: 27 red, 2 survived (gaps 2 and 3). That includes 14 of my first-round mutants and the F1 rethrow, all red.

## 4. The checkout-path refusal
- **Caught:** the plain path in a file, in the result and as a result key; JSON text in a file; a `file:` URL; a symlinked checkout by its alias and by its realpath; `.git/config`.
- **Missed:**
  - a checkout whose path holds `"` or `\`, when the path is in the result or in JSON text (it is then JSON-escaped);
  - a percent-encoded `file:` URL of a path with a space or non-ASCII letter;
  - `\/`, `é` and UTF-16 spellings;
  - `.git/objects/info/alternates` (the accepted F5 class);
  - an alias of the checkout that the helper was not given.
- **It can refuse a legitimate fixture:** the match has no path boundary, so a fixture naming `<checkout>-data/x` or `<checkout>2` is refused. The failure is loud and names the file. A new book from `capdesk init` holds no checkout path. The CAP-155 fixtures do not exist yet, so they are `UNKNOWN - verify`.

## Gaps (all LOW, none blocks)
1. **Accepted silently, and stale in the end-to-end run:**
   - 4 forms that d9d56161 refused: `eval` and `new Function` strings that write `import/**/(` or `import\x28`. This is a regression.
   - 2 eval strings built at run time, and `process["getBuiltin" + "Module"]`. These were open before.
   - 3 dist specifiers that climb out of dist with `%2e%2e`, `.%2e` or `..\\`. Open before. ADR-0035 section 1.4 says any specifier outside dist throws, so this misses its letter.
   - Suggested, not tried: refuse `%` and `\` in a specifier, refuse the names `eval` and `Function`, and run the `import(` check on unescaped strings too.
2. **The `node:module` refusal lost its test.** With that line removed the guard stays 216/216; at d9d56161 the same mutant failed 1. The code is right today. Add a row: `import m from "node:module";` is refused.
3. The `.git/objects` exemption of the new checkout check has no test: removing it stays green.
4. A Worker, a child process or a `readFileSync` that uses a sibling file is not in the key. Known (remark 6 of 3ea0ea2a) and unchanged. It is the likeliest of these in a real builder, so reviewers of CAP-155 to CAP-157 should look for it.
5. The checkout check matches without a path boundary and misses the spellings in section 4. The engineer already asks for one ADR line from the Architect; the boundary rule could go with it.

## Limits
- macOS is `UNKNOWN - verify`. This head has no full gate yet; a re-gate is needed before it merges.
- No builder exists, so nothing uses the cache today. T2 and CI start with an empty cache.
- Test runs were light single files, `taskset -c 8 timeout -s KILL 300`, in throwaway worktrees, now removed. /tmp/capdesk-cap153 is clean at 0f69d42e. The suite lock and /tmp/capdesk-batch50 were not touched.
- Probe scripts: /tmp/claude-1000/s/504679386370/scratchpad/cap153-qe3/ e2e.mjs, fuzz.mjs, leak.mjs, mut.mjs (scratch, may be cleared).
