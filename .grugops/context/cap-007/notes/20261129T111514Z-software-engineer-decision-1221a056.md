---
id: 20261129T111514Z-software-engineer-decision-1221a056
kind: decision
by: software-engineer
at: 2026-11-29T11:15:14.458Z
verified_by: 
confidence: high
refs:
  - CAP-007
  - ADR-0007
  - src/cli/commands.ts
  - test/cli/init-escape.test.ts
supersedes: 
seal: sha256:e30b6724d0d2d3a07f2bc319c83ebc08201dc1b6b70c469200930bff73ba4a72
---

Resolved: G1 and G2 are fixed on grugops/ticket-to-pr-CAP-007, inside the scope of Tech Lead move note 20261129T110935Z-tech-lead-decision-5cc3955f (Move: hand-off, Cause-id 20261129T110655Z-orchestrator-failed-attempt-450b6469), confirmed by 20261129T111016Z-orchestrator-decision-53d0c516 and 20261129T111135Z-tech-lead-decision-e5fa33a3. This is not Fundamental: no requirement, ADR, rule or checkpoints value changes. It implements CAP-007 criterion 2 and ADR-0007 gf-arch15 and gf-arch21 as they are written now. Software Engineer (senior), subtask cap-007-r5, 2026-11-29, Linux, Node from the repo's own npm ci.

## Head and commits
- Branch grugops/ticket-to-pr-CAP-007. Base d3a2bba, head c9ac112f10d986f746d31d6e7bf271ba9a99e839.
- One commit: c9ac112 "fix(cli): grug escape init entry names and book path in text output (cap-007-r5)". Not pushed.

## Diff d3a2bba..c9ac112 (2 files, +76 -2)
- src/cli/commands.ts, the only production file:
  - adds `import { escapeValue } from "../core/model/escape.js";`;
  - initCommand.text now prints `initialised a book in ${escapeValue(String(result.data.book))}\n` (prettier wrapped it onto two lines);
  - initCommand.refusalText maps each entry to `${escapeValue(String(name))}\n`.
- test/cli/init-escape.test.ts, new, 3 tests:
  - G1 per the QE note: one file named at run time "a" + LF + "capdesk: OK: forged " + U+202E. Text mode: exit 2, exactly 1 stderr line starts with `capdesk:` and it is INIT_TARGET_NOT_EMPTY, and stderr contains the literal `a\x0acapdesk: OK: forged \u{202e}`. `--json`: data.entries equals [the raw name].
  - G2 per the QE note: `--book <tmp>/t2` + LF + "capdesk: OK: forged". Text mode: exit 0, stdout is one line ending in LF, no line starts with `capdesk:`, and stdout contains the literal `t2\x0acapdesk: OK: forged`. `--json`, run on a fresh directory: exit 0 and data.book equals the exact path.
  - Criterion 2 bytes: a.csv and notes.txt give stderr ending in exactly `a.csv\nnotes.txt\n`.
- Unchanged: nothing under src/core, no existing test (merge-escape-book-qe4.test.ts included), no line format, no error code, no exported signature, no dependency, and package*.json untouched. G3 is not addressed, as the move note asks.

## Red first
New test file run against the unchanged commands.ts (d3a2bba): 2 failed, 1 passed.
- G1 failed: 2 `capdesk:` lines on stderr where 1 was expected.
- G2 failed: stdout split into 3 parts where 2 were expected.
- The criterion 2 byte check passed. It guards against a format change.
After the fix: 3 passed.

## Mutation check (the fix restored after each one; cmp confirmed it byte-identical)
- M1, escapeValue removed from refusalText: the G1 test fails (1 failed, 2 passed).
- M2, escapeValue removed from text: the G2 test fails (1 failed, 2 passed).

## Gate at c9ac112 (Workflow 05; this host has no gate stamp)
- `npm run lint` exit 0. Plain `eslint .` ran without running out of memory, so no ignore pattern was needed.
- typecheck exit 0, build exit 0. `prettier --check` is clean on both changed files.
- `npm test`: 67 files, 1399/1399 passed (1396 before, plus the 3 new tests). Coverage: statements 97.68, branches 93.91, functions 100, lines 98.25. Threshold passed.
- vitest JSON: total 1399, passed 1399, failed 0, pending 0, todo 0, so N = 0.
- `node scripts/check-licences.mjs`: ok.
- `node tools/grugops/skip-integrity.js .grugops/test-skips.md --skip-count 0`: No findings.
- `git merge-tree --write-tree main HEAD`: exit 0, tree 90ddb24, no conflicts. main is afbe11c in this repo.
- Self-fix attempts used: 0 of 2.

Board: not edited, as the dispatch said. Step 17 moves CAP-007 out of Blocked to Ready for Dev after this Resolved note. The Orchestrator then queues the Tech Lead step 2 check of d3a2bba..c9ac112, then the QE delta check, then Security/NFR cap-007-sec4.

Not checked: macOS and Node 24 (UNKNOWN - verify; CI covers them). G3, the bare `capdesk: ...` entry name, is still open and goes to the Architect (gf-arch31) and to Security in sec4. The Tech Lead's side note still stands: escapeValue does not escape a literal backslash, so a name holding the text `\x0a` looks the same as an escaped LF in text mode.
