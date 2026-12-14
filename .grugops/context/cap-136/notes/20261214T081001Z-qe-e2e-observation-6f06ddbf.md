---
id: 20261214T081001Z-qe-e2e-observation-6f06ddbf
kind: observation
by: qe-e2e
at: 2026-12-14T08:10:01.861Z
verified_by: 
confidence: high
refs:
  - CAP-136
  - NFR-13
  - ADR-0016
  - ADR-0006
  - cap136-qe
  - 53558ed8
  - branch:grugops/ticket-to-pr-CAP-136@5b168f35
  - branch:grugops/qe-CAP-136@bfb02e4c
  - 3e161d35
  - 20261213T230634Z-software-engineer-claim-aa101d81
  - 20261213T230630Z-software-engineer-observation-14417f68
supersedes: 20261213T230634Z-software-engineer-claim-aa101d81
seal: sha256:5d01cde357601485494721cf49aa364127388892d99c8b626a832366aed1a235
---

QE/E2E runs for CAP-136, task cap136-qe (routing 53558ed8). Candidate 5b168f35 on `grugops/ticket-to-pr-CAP-136`; QE branch `grugops/qe-CAP-136` at bfb02e4c (cut from 5b168f35). Host Node v26.14.0, Linux. Worktrees /tmp/capdesk-cap136-qe (node_modules symlinked from /tmp/capdesk-cap136) and a throwaway detached one for mutations (removed, clean). Logs: /tmp/claude-1000/s/316987055407/scratchpad/cap136-qe/.

Run limits, as briefed: every vitest run was single-file, under `taskset -c 0` and `timeout -s KILL 300`. No full-suite run, no heavy-file run, and the suite lock was not taken. Criterion 6 totals come from the Orchestrator's lock-chain gate logs, read here, not re-run.

Results as they ran:
- test/core/book/layout-names.test.ts at 5b168f35 and at bfb02e4c: 3/3 passed, rc 0.
- test/core/book/layout-names-qe.test.ts (new) at bfb02e4c: 4/4 passed, rc 0. `npx eslint`: rc 0. `npx prettier --check`: clean. `npm run typecheck`: rc 0.
- Structural guards with the new file tracked: orphan-tests 26/26, no-skip 61/61, no-empty-registration 14/14, invisible-chars 8/8, each rc 0.
- Gate logs /tmp/claude-1000/s/316987055407/scratchpad/b46/gate-gate-cap136/ (note 3e161d35): vitest.json 9087 total, 9087 passed, 0 failed, 0 pending, 0 todo, 341 files; layout-names.test.ts 3 passed. npmtest.log 341 files and 9087 tests passed. skipreg.log "No findings". So 9087 = 9084 base (de47744d) + 3.
- `git diff --stat f71365a0 5b168f35`: only test/core/book/layout-names.test.ts (+159).

Mutations: each made in `src` in the throwaway worktree, both test files run one at a time, then `git checkout -- <file>`. Neither test file was edited. "red" means rc 1.
- M01 EMPTY_DIRS `runs` -> `ru:ns`: candidate red (names "ru:ns", ".ru:ns.4242.capdesk-tmp"); QE red (names "ru:ns"). This reproduces the engineer's mutation a.
- M02 `Policy` added beside `policy`: candidate red (names "Policy", "policy" and both temp names); QE red (names "Policy", "policy"). This reproduces mutation b.
- M03 to M09: `reports` holding `<`, `>`, `"`, `\`, `|`, `?` or `*`: candidate red 7/7, QE red 7/7.
- M10 to M12: `reports` holding U+0001, U+001F or U+007F: candidate red 3/3, QE red 3/3. The name prints with the raw control byte, which a terminal does not show (`cat -v` shows `re^Aports`).
- S01 LOCK_FILE -> `.capdesk/Scratch` (a case twin of the scratch dir): candidate red; QE red (names ".capdesk/Scratch", ".capdesk/scratch").
- S02 pricesFile -> `prices/<date>|.yaml`: candidate red; QE red.
- S03 manifestFile -> `runs/<id>/mani|fest.yaml`: candidate red; QE red.
- S04 WORKFLOWS gains `Status`: candidate red; QE green (QE starts only a `status` run).
- S05 adapter `CLAUDE.md` -> `agents.md` (a twin of AGENTS.md): candidate red; QE green (no core command writes the adapter set into a book at the base; CAP-041).
- L01 import copy `imports/<hex>.csv` -> `<hex>:csv` (import.ts:499): candidate GREEN; QE red (names "imports/55bbaef1cff6225f:csv" and its temp name).
- L02 writer temp name `.capdesk-tmp` -> `.capdesk:tmp` (writer.ts:262): candidate GREEN; QE red (names all 12 temp names).
- L03 positions version `<NNNN>-<id16>` -> `<NNNN>|<id16>` (store.ts:124): candidate GREEN; QE red, but on the product's own error (run start FILE_MISSING positions: the reader's VERSION_NAME no longer matches), not by printing the name.
- L04 policy version dir `policy/` -> `Policy/` (commands.ts:235): candidate GREEN; QE red, likewise on run start FILE_MISSING policy.
- L05 `policy.yaml` -> `policy?.yaml` (commands.ts:241): candidate GREEN; QE red.
L01 to L05 are the listed copy. The Tech Lead plan and criterion 4 allow it, and the candidate's comments cite each src line. I checked all six citations against 5b168f35: commands.ts:235 and :241, versions.ts:50, store.ts:124, import.ts:499 and writer.ts:262 are exact.

Observed set (QE case 1, one run): 37 names. They are .capdesk with config.yaml, state.yaml, ledger.jsonl, lock and scratch; .gitattributes, .gitignore, instruments.yaml, unknowns.yaml and policy.yaml; imports and imports/mappings; policy, positions, prices, reports and runs; policy/0001-<16 hex>.yaml, positions/0001-<16 hex>.yaml, imports/<16 hex>.csv, prices/2026-11-27.yaml, runs/0001-status and runs/0001-status/manifest.yaml; and 12 `.<basename>.<pid>.capdesk-tmp` names.

Engineer claim aa101d81, resolved: confirmed. Its single-file 3/3 and both mutation results reproduce exactly as above. The two lock runs it left pending were done by the Orchestrator's gate (3e161d35), and I confirmed them from the logs.

Criterion 1 search, re-run at f71365a0 with `git grep -l -i -F`: note 14417f68's conclusion holds, because nothing covers ADR-0016 rule 2. Its hit list is incomplete, though. `rule 2` also hits about 20 test/lint/*.test.ts files (core-routes, core-globals, core-host-globals, core-imports-allow, scope, scope-claude, node-util-ban, no-inline-config, model-syntax-qe, core-typescript-only, core-ambient-process, core-alias-routes, global-and-extensions-qe, core-final-batch-qe and their qe twins). Every one of those is ADR-0002 rule 2, a source-tree rule. `Windows` also hits test/helpers/no-root.ts:4 (the root guard). The literal `<>:` hits 0 files. This note completes the record.

Not run: a NUL (U+0000) mutation, because mkdirSync and spellingFault refuse NUL before any name exists; the CI legs, including a case-insensitive macOS disk; and a full-suite or heavy run (brief). With the QE file the expected suite totals are 342 files and 9091 tests, UNKNOWN - verify until the next lock-chain gate.
