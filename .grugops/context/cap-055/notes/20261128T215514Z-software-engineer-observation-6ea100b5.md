---
id: 20261128T215514Z-software-engineer-observation-6ea100b5
kind: observation
by: software-engineer
at: 2026-11-28T21:55:14.124Z
verified_by: 
confidence: high
refs:
  - CAP-055
  - ADR-0002
  - ADR-0007
  - NFR-01
  - NFR-10
  - NFR-14
  - 20261128T214158Z-tech-lead-decision-77e3c44e
  - grugops/ticket-to-pr-CAP-055
  - src/core/model/escape.ts
  - src/core/model/canonical.ts
  - src/core/model/yaml.ts
  - src/cli/main.ts
  - eslint.config.js
  - docs/commands.md
  - test/core/model/escape.test.ts
  - test/core/model/canonical-escape.test.ts
  - test/core/model/canonical-domain.test.ts
  - test/core/model/yaml-escape.test.ts
  - test/core/model/yaml.test.ts
  - test/core/model/edges.test.ts
  - test/cli/escape.test.ts
  - test/lint/node-util-ban.test.ts
  - test/core/model/escape-source.test.ts
supersedes: 
seal: sha256:5d9a781eaebab94339114d1dd8a7fa47a8c2082fa2eee75aa9e8a591b82999dd
---

Software Engineer (senior), CAP-055, subtask cap-055-dev, 2026-11-28. Plan: Tech Lead note 20261128T214158Z-tech-lead-decision-77e3c44e, tasks T1 to T8 built in order, test first, one commit per task.

Notation: characters are written as U+XXXX. Nothing in this note is a raw member of the set.

## Branch and commits
Branch grugops/ticket-to-pr-CAP-055, base main 7b2a5d2, head dc5ceba. Not pushed, not merged; no PR opened.
- 9cda4bc T1 escape.ts: the 195-code-point set as 11 frozen ranges, inEscapeSet, replaceEscapeSet, escapeValue, escapeDocument
- d1ca10d T2 canonicalJson escapes the set (keys included, sorted on the unescaped key)
- 75c7670 T3 object domain (13 node:util/types rows, then checkOwnKeys, then the 2 probes when there are no own keys) and the Object.hasOwn hole check
- c2f0d79 T4 stringifyBook QUOTE_DOUBLE + defaultKeyType null + the YAML escape pass; yaml.test.ts and the edges.test.ts lookalikes prefix moved to the quoted form
- 11b3a04 T5 clean() removed; value escape in problemLine; document pass on text stdout, text stderr and JSON-mode stderr
- 69bac62 T6 node:util and bare util banned in coreImportsBase
- e7dfd79 T7 docs/commands.md Output: new Escaping section
- dc5ceba T8 source guards (criteria 4, 18, 19)

## Measured, and the plan's open points
- T4 stop rule: did NOT fire. Before writing T4, a scratch script (outside the repo) ran yaml 2.9.1 with the two new options over all 195 members, as a value, as a key, alone and at the start, middle and end of a string. All 195 were written raw inside double quotes in every position, so yaml writes no member in its own escape form. The pass applies to all of them as the ADR rule says.
- Criterion 12 expected bytes were measured on the unchanged code at 7b2a5d2 before T3, then hard-coded in canonical-domain.test.ts: literal {"a":"x","b":1}; Object.create(null) {"a":[true,null],"z":1}; JSON.parse __proto__ {"__proto__":1,"b":2}; groupBy {"even":[2],"odd":[1,3]}; RegExp groups {"m":"11","y":"2026"}; frozen {"k":"v","n":2}. Two empty objects ({} and Object.create(null)) were added to exercise the probe path.
- unbound-method form (T3): reading WeakRef.prototype.deref and FinalizationRegistry.prototype.unregister directly trips @typescript-eslint/unbound-method, as the plan predicted. Chosen form: read each once at module load with Reflect.get(WeakRef.prototype, "deref") (typed as the method, and no member access, so lint passes), and call it with an explicit receiver through Reflect.apply. FinalizationRegistry gets a fresh {} token on each call. No inline eslint-disable in src/core; no globalThis.
- Existing CLI tests: none asserted a raw tab or LF inside a value on stderr. All passed unedited.
- CAP-005 canonicalJson tests (canonical, edges, escalation-qe, replan-qe) passed unedited. replan-qe R4 (stringifyBook) passed unedited. The only edited existing tests are the two the plan names, and their intents are kept.
- CAP-007 has not merged on main, so there is no init renderer to route through the value escape.
- Deviation from the plan, small: escape.ts also exports replaceEscapeSet(s, write). It holds the one loop over set members that canonical.ts (JSON form) and yaml.ts (YAML form) share. The set itself is still defined once.

## Gate (worktree, head dc5ceba, Node 26.12.1, after rm -rf dist coverage; node_modules from npm ci)
- npm run -s lint: exit 0
- npm run -s typecheck: exit 0
- npm test (vitest run --coverage): 42 files, 973 tests passed, 0 failed, exit 0. Coverage: statements 98.65%, branches 96.49%, functions 100%, lines 98.83% (threshold 80% lines). The new files show no uncovered lines.
- npm run -s build: exit 0
- node scripts/check-licences.mjs: "check-licences: ok (package-lock.json)", exit 0
- Skip count: vitest JSON reporter numPendingTests 0 + numTodoTests 0, so N = 0. node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0 printed "No findings.", exit 0.
- Self-fix attempts used: 0. The gate passed on the first run.

## Criterion 19 guard (the plan's grep -P, run before every commit and on the final head)
Files: src/core/model/escape.ts, canonical.ts, yaml.ts, src/cli/main.ts, docs/commands.md, and test files escape, canonical-escape, canonical-domain, yaml-escape, yaml, edges (all under test/core/model), test/cli/escape.test.ts, test/lint/node-util-ban.test.ts, test/core/model/escape-source.test.ts.
Output: 0 lines matched (grep exit 1). The same pattern over the 8 commit messages: 0 matches. Sanity check: the pattern finds the known raw U+202E in test/core/positions/rows.test.ts (2 lines), which was left alone.

## git diff 7b2a5d2 --stat
 docs/commands.md                         |  13 ++-
 eslint.config.js                         |   5 +
 src/cli/main.ts                          |  36 +++----
 src/core/model/canonical.ts              |  91 ++++++++++++++--
 src/core/model/escape.ts                 |  69 ++++++++++++
 src/core/model/yaml.ts                   |  22 +++-
 test/cli/escape.test.ts                  | 127 ++++++++++++++++++++++
 test/core/model/canonical-domain.test.ts | 164 ++++++++++++++++++++++++++++
 test/core/model/canonical-escape.test.ts | 129 ++++++++++++++++++++++
 test/core/model/edges.test.ts            |   3 +-
 test/core/model/escape-source.test.ts    |  85 +++++++++++++++
 test/core/model/escape.test.ts           |  99 +++++++++++++++++
 test/core/model/yaml-escape.test.ts      | 179 +++++++++++++++++++++++++++++++
 test/core/model/yaml.test.ts             |  37 ++++---
 test/lint/node-util-ban.test.ts          |  42 ++++++++
 15 files changed, 1047 insertions(+), 54 deletions(-)

## Open items
- node:util/types predicates and Float16Array on the Node 24.11.0 floor: UNKNOWN - verify; the ADR-0016 CI matrix proves it. The Float16Array case is guarded at runtime (it ran locally on Node 26.12.1).
- Conflicts named in the plan still apply. CAP-056 and CAP-052 edit eslint.config.js coreImportsBase; whoever lands second keeps both sets of entries. If CAP-007 lands first, CAP-055 must regenerate the YAML goldens and route the init entry names through escapeValue. docs/commands.md overlaps with the CAP-012 input-file reader split.
- Flag only (coding rule 12): test/core/positions/rows.test.ts and rows-qe.test.ts hold raw U+202E in their CSV-reader inputs. They are not criterion 19 files and were left alone.
- Board and ticket not edited (per instruction). The In Development to In Review move is left to the Orchestrator.

Not checked: macOS and Node 24.11.0 runs; the YAML 1.1 parse-back the Architect measured (evidence, not a criterion). No PR was opened; humans hold push, merge and deploy.
