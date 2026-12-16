---
id: 20261216T174625Z-software-engineer-decision-f07da7d8
kind: decision
by: software-engineer
at: 2026-12-16T17:46:25.919Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - 1e1c78c2
supersedes: 
seal: sha256:c8e1c1940dcd594736d11d87492faf7879a1ab97e7c06244faafcee5de9524dd
---

Review: pass
Commit: 1e1c78c224099e6349c0392aee3b4ac720074f0b

Scope: `git diff 0f69d42e..1e1c78c2`, two files; the guard is appended only.

Changes asked for: none.

What I checked
- Specifier allow-list, files there today: all 112 files under dist/ in /tmp/capdesk-cap153 are accepted, none refused.
- Specifier allow-list, ways out of dist: `%`, backslash, tab, newline, `?`, `#`, space and non-ASCII are refused. One way out remains, remark 1. It came from 400000 generated specifiers compared with how a URL resolves them (69032 accepted, 2 outside dist, both of this kind).
- eval and Function: only syntax-tree identifiers match. A string, template, regex, comment, JSDoc type, longer name and `#eval` pass. A property, export alias or variable with the exact name is refused, which is the safe direction.
- New rows, in a throwaway worktree (removed): baseline 234 of 234. Every new refusal or exemption row goes red when its rule is removed: character rule off 8 red; only `%` let through 4; only backslash, tab, `?` or `#` let through 1 each; node:module allowed 1; eval allowed 4; Function allowed 2; .git exemption off 2. The "pass" row goes red when the name match loses its anchors, and when `-` is refused.
- W1 to W6: all 12 rows pass. Removing the comment rule turns W1 and W2 red; skipping export-from turns W1 to W4 red.

LOW remarks (none blocks; lines are test/helpers/fixture-cache.ts)
1. Lines 143-156: a repeated slash still leaves dist. path.posix.normalize folds `//` into one slash, but a URL keeps the empty part and `..` removes only that. Run in Node: `../../../dist/../node_modules/zod///../../dist/x.js` is accepted by the scanner and loads node_modules/zod/dist/x.js. It can only reach a path that itself has a `dist` folder in it, and packages are largely covered by the lockfile and version keys. It takes deliberate effort, the same class as the evasions already accepted, so I do not ask for a change. It was open before this diff. Fix, for the hardening list: also refuse `//` in a specifier, with one row. The comment at line 144 lists the URL differences and should then name this one.
2. The specifier `node:module` has odd spellings that pass (`node:Module`, `node:fs/../module`, `node:module/`), but Node refuses to load all three, so they are harmless.

Not covered
- The full suite, the re-gate and the merged tree: the batch branch needs this commit and a new gate. macOS.
- The accepted evasions (`globalThis["eval"]`, `node:vm`), and QE gaps 4 and 5.
- I did not re-run lint, typecheck or build.
