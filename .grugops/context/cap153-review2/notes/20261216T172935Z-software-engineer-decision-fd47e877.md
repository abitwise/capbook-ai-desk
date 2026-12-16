---
id: 20261216T172935Z-software-engineer-decision-fd47e877
kind: decision
by: software-engineer
at: 2026-12-16T17:29:35.364Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - 0f69d42e
supersedes: 
seal: sha256:b0aab51690c90f48f25c51dcd909bbe9530c9bfa8dfe8115b854248a44a8714f
---

Review: pass
Commit: 0f69d42e2ee18b22d81be60403a00d6be3debc95

Scope: `git diff d9d56161..0f69d42e`, two files; the guard is appended only. This adds to my pass at d9d56161 (3ea0ea2a). That pass missed the six silent forms QE found (ab3affb1), so its scanner line was wrong.

Changes asked for: none.

What I checked
- Tree walk: every ImportDeclaration and every ExportDeclaration with a specifier gives its unescaped specifier or throws. Any other `import` keyword except `import.meta` throws. `require`, `createRequire` and `getBuiltinModule` are refused in the raw text and in unescaped names and strings.
- Against V8's own module parser (vm.SourceTextModule), with my own generators: 20000 valid modules mixing comments, strings, templates, regexes and all import and export shapes gave 0 silent drops (11793 refused, the rest equal). The old scanner accepted 636 of them with a wrong list. A second fuzz of random tokens gave only 99 valid modules, also 0 drops. 36 hand-written forms: none dropped.
- Parse errors: refused before any build, also under `// @ts-nocheck` and `// @ts-ignore`.
- Script kind: both parses use the fixed name "builder.mjs", so always JavaScript. This is right, because the path rules admit only .mjs builders and siblings. TypeScript turns JSX on for .mjs, but JSX is not valid JavaScript, so Node would not run such a file.
- Key: when both scanners give the right set, the key is equal. The specifier order can differ from the old scanner (22 of 677 comparable generated sources), but the key sorts its paths, so order does not move it. The engineer note says the order is the same; that is slightly off and harmless. A file the old scanner misread now gets a different key, as it should. No builder module exists yet, so no stored entry is affected and FORMAT need not change.
- aa4f4f52: right. It checks the path as given and its realpath, in the result and in stored files, before any cache write, with the same .git exemptions as the destination check. See remark 1 for false refusals.
- Dead code: the five import and export regexes and their helpers are gone. The raw `import(` check stays and is used.
- Guard: 216 of 216, 0 skipped, 0 todo, core 6; slowest test 82 ms. No test relies on the 5000 ms default as a speed check.

LOW remarks (none blocks; lines are test/helpers/fixture-cache.ts)
1. Lines 369-379: the checkout path is matched as plain text with no boundary. Probed: a file that names `<root>-sibling/x` is refused as "holds the checkout path". A checkout at a short path such as `/app` or `/src` could refuse a legitimate fixture whose text holds that string. It fails loudly and never serves wrong bytes; this host's paths are long. Fix if it ever bites: require a path boundary after the match.
2. ADR-0035 section 1.4 names only the destination path. The Architect should add the checkout path there.
3. Line 179: any syntax error is reported as "an import, export or require form the scanner does not recognise" (probed with `const = 1;`). That is misleading for a plain typo. Fix: say the source does not parse and give the parser's message.
4. Lines 143-153, older than this diff: `../../../dist/%2e%2e/src/x.js`, and the same with a backslash, pass the dist rule, while the URL rules Node follows resolve them to src/, which is not in the key. Nobody writes this by accident. Fix: refuse `%` and a backslash in a specifier. This corrects the "escaped specifier" part of my old remark 6; escapes such as `u` are now read properly.
5. Plain words can still be refused: a comment or string with the word "require", or "import (" in a comment, throws. That is the safe direction, but CAP-155 authors should know.

Still open from 3ea0ea2a: remarks 1, 2, 4, 5 and the first two parts of 6. Remark 3 is closed by aa4f4f52.

Not covered
- The full suite, the re-gate and the merged tree. The batch branch at 304adbdd holds the old d9d56161, so it needs this commit and a new gate.
- Other ways to load code (a Worker, a child process, eval, node:vm, names built at run time), macOS, and real builders.
- I did not re-run lint, typecheck, build or the engineer's planted faults, and did not re-measure the cost of loading TypeScript.
