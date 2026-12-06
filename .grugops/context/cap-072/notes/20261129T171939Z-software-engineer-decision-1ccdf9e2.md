---
id: 20261129T171939Z-software-engineer-decision-1ccdf9e2
kind: decision
by: software-engineer
at: 2026-11-29T17:19:39.263Z
verified_by: 
confidence: high
refs:
  - CAP-072
  - ADR-0001
supersedes: 
seal: sha256:8aa38415489f27ed8059bf9085155a2fd18cd7755ea42c156b6f89c1240b20af
---

Software Engineer (senior), subtask cap-072-dev. CAP-072 implemented on branch `grugops/ticket-to-pr-CAP-072` from 58227f0 (local main with batch 5, batch 6 and CAP-015). Plan: Tech Lead note 20261129T170745Z-tech-lead-decision-d9a59990, T1-T7; Orchestrator note 20261129T170836Z-orchestrator-decision-1f6ed03f. Not pushed, not merged.

## Commits
- 9f4e760 fix(core): parseBook and parseLedger refuse an unpaired surrogate escape (CAP-072). T1, T3, and the new tests T2, T4, T5.
- 98d30fd test(positions): declared change, a lone-surrogate account id is refused on read (CAP-072 T6). Committed alone; the message declares the planned change and cites ADR-0001 "YAML strings".

## Files
- src/core/model/yaml.ts: parseBook runs a second `visit()` with a Scalar visitor after the tag and merge-key refusal. A string scalar (key or value) with `!isWellFormed()` returns `{ ok: false, reason: "a string holds an unpaired surrogate escape", line }`, with the line from `lineCounter.linePos(node.range[0]).line` (omitted when range is undefined). Doc comment names it. No new import.
- src/core/book/ledger.ts: inside parseLedger only. A `JSON.parse(line, reviver)` checks every key and every string value; a bad one adds `!wellFormed` to the existing shape check, so it throws `ledger: line <n> is not an entry`. Doc comment updated. No new import, nothing outside parseLedger touched.
- test/core/model/yaml-surrogate.test.ts (new, T2), test/core/book/ledger-surrogate.test.ts (new, T4), test/cli/config-surrogate.test.ts (new, T5), test/core/positions/version.test.ts (T6).

## Criteria against tests
- Crit 1: yaml-surrogate "refuses %s on line 1" (4 cases: key `kk\uD83D`, `x\uDC00y`, `\uDE00\uD83D`, `\U0000D83D`) and "refuses %s in a map inside a list item, naming line 3" (the same 4). Edges: "lets an explicit tag win over an earlier surrogate (order)" (tag reason, line 2), "refuses an anchored surrogate at the anchor, before the alias" (line 1).
- Crit 2: yaml-surrogate "accepts %s" (raw U+1F600, `\U0001F600`, single-quoted `'\uD83D'` as 6 characters, escaped pair trap) plus "keeps the single-quoted text at 6 characters".
- Crit 3: config-surrogate "--json gives one CONFIG_INVALID with the line and no surrogate escape" (code 2; errors toEqual the one CONFIG_INVALID with the fixed message, file .capdesk/config.yaml, line 6, no `field`; equals loadConfig(book).errors; every string and key in the body isWellFormed; stdout has no `\ud[89a-f]xx`) and "text mode writes the same message on one capdesk line, no U+FFFD".
- Crit 4: ledger-surrogate "throws line 1 is not an entry for a lone surrogate in files[0].path", "names line 2 when the bad line follows a valid entry", "readLedger throws the same for a book's ledger file", "refuses a lone surrogate in a top-level key" (TL call), trap "accepts an escaped surrogate pair in a path", and the fixture guard "builds the bad line with the JSON text \ud83d and no raw surrogate". NFR-10: "a refused ledger stops a core write > throws before writing anything" (applyChanges throws `ledger: line N is not an entry`; snapshot unchanged).
- Crit 5: full suite green, CAP-055 tests and every existing parseBook/parseLedger/config test unchanged (below); lint, typecheck, build, test exit 0; skip count 0 before and after.

## Red first (T7)
New tests run against 58227f0 source, before T1/T3 were applied: 16 failed, 8 passed (24). Failed: all 8 criterion-1 cases plus the anchor edge (parseBook returned ok: true, e.g. `{ 'kk\ud83d': 1 }`); 5 ledger cases (4.1-4.4 "expected function to throw", 4.6 "expected [Function] to throw"); both CLI cases (got `CONFIG_KEY_UNKNOWN` ... `unknown key (file: .capdesk/config.yaml, field: kk<U+FFFD>)` in text mode). Passed before and after: the 5 criterion-2 cases, the order edge, the ledger trap and the fixture guard, as the plan expects. After T1/T3 all 24 pass. With T1/T3 and before T6, version.test.ts failed exactly the one planned case ("... that round-trips"), 1 of 35; after T6, 35/35.

## Test integrity
`git diff --name-status 58227f0..HEAD -- test`: A test/cli/config-surrogate.test.ts, A test/core/book/ledger-surrogate.test.ts, A test/core/model/yaml-surrogate.test.ts, M test/core/positions/version.test.ts. Nothing else. The T6 diff is 6+/5-: the title, and the read-back `toEqual(["B", lone])` replaced with ok false, code FILE_MODIFIED, file positions/x.yaml, no `field` (the shape of the file's own R1 cases). Every write-side assertion is byte-unchanged. `git diff --quiet 58227f0..HEAD` on escape, edges, canonical-escape, hash, replan-qe, yaml, yaml-escape and ledger tests: exit 0 (unchanged); all pass in the full run. No skip added.

## Gate (worktree, Node 26, Linux)
npm ci 0; npm run lint 0 (plain `eslint .` ran fine in this worktree); npm run typecheck 0; npm run build 0; `npx vitest run --coverage` 0: 91 files, 2084 passed, 0 failed, 0 skipped, 0 todo; coverage all files 97.63 stmts / 93.78 branches / 100 funcs / 98.35 lines (yaml.ts 100/85.29, ledger.ts 97.22/95.83); check-licences 0 ("ok"); prettier --check on the 6 changed files 0; skip-integrity --skip-count 0: "No findings.", exit 0. Ran the full suite once; no timeouts.

## Deviations
- None from T1-T7 in substance. T2's "2.3" and "2.4" cases share one `it.each`; one extra assertion pins the single-quoted value's length at 6. T4 adds one fixture guard test that the bad line holds the 6-character escape and is itself well-formed text. T3 uses the reviver option (the plan allowed it or a walk).
- The yaml.ts `range === undefined` branch (line 127) is uncovered, as are the two existing equivalents (99, 106); the same defensive shape.

Not checked: macOS and Node 24 (CI matrix). Security/NFR re-check after QE is still due: CAP-015 serializeVersion still writes a code-built lone surrogate that the read now refuses (T6 pins it), and CAP-012 `--approval` text reaching the ledger unchecked.
