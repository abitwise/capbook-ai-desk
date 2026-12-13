---
id: 20261213T125410Z-software-engineer-observation-d493d11e
kind: observation
by: software-engineer
at: 2026-12-13T12:54:10.306Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - ADR-0005
  - ADR-0028
  - ADR-0031
  - NFR-01
  - NFR-09
  - branch:grugops/ticket-to-pr-CAP-039
  - commit:9beae704
  - src/core/adapters/kit.ts
  - src/core/adapters/claude-code.ts
  - test/core/adapters/role-reader.test.ts
  - test/core/adapters/claude-code.test.ts
  - test/golden/adapters/claude-code.golden.txt
  - test/helpers/file-records.ts
  - 20261213T124800Z-orchestrator-decision-9aa070c9
  - 20261213T104901Z-tech-lead-decision-a380311f
supersedes: 
seal: sha256:4c05abdd6df0f34180bbe88a20e85a57ef23ce03793edd5d13f3102bed3a2376
---

# Software Engineer: CAP-039 implemented on grugops/ticket-to-pr-CAP-039 (commit 9beae704)

(Published as an observation: the note writer refuses an artifact-ref without sha, gate_run and content_hash, and no gate run exists yet. The gate step publishes the artifact-ref.)

Branch `grugops/ticket-to-pr-CAP-039`, cut from local main f891394a, worktree `/tmp/capdesk-cap039`, one commit 9beae704. No PR opened (`checkpoints.open_pr: block`); not merged, not pushed.

## Files (6, as the plan's re-plan block a380311f lists)
- src/core/adapters/kit.ts: `KitFiles`, `FileSet`, `KitRefusal {ok:false, file, key, reason}`, `splitFrontMatter` (ADR-0031 decision 4: first LF `---` LF at offset 3 or later), `M0_COMMANDS` (22, a copy of the CAP-034 checker's), `readRoles` (every ADR-0028 rule, first refusal only, nothing partial).
- src/core/adapters/claude-code.ts: `generateClaudeCode(kit)` returns `{ok:true, files}` or the refusal. Emits AGENTS.md (W-1 bytes), CLAUDE.md (`@AGENTS.md`), `.claude/settings.json` (ADR-0031 decision 3 bytes), `.claude/agents/capdesk-<name>.md` per role (stringifyBook `name`, `description` = job, then the ADR-0031 decision 2 pointer paragraph), `.claude/skills/capdesk-<w>/SKILL.md` per `workflows/<w>/SKILL.md`, and `.capdesk/kit/<path>` byte copies, sorted by `byCodeUnit`.
- test/helpers/file-records.ts: `toRecords` / `fromRecords` for `=== <path> ===` records.
- test/core/adapters/role-reader.test.ts: criteria 6 and 8 (52 tests). Criterion 8 loads the merged CAP-034 checker, its VALID file and its 33-case negative table from test/kit/role-files.test.ts by the CAP-063 QE transpile method; no merged test edited.
- test/core/adapters/claude-code.test.ts: criteria 1-5, 7, 9-11 (47 tests).
- test/golden/adapters/claude-code.golden.txt: 16 records, 34870 bytes, written once by a scratch run (not committed) and checked by hand against criteria 3, 4, 5, 7, 10, 11.

## Imports (ADR-0005 rule 1, review-enforced)
kit.ts imports `yaml` (`Lexer`), ../model/order.js, ../model/yaml.js. claude-code.ts imports ../model/order.js, ../model/yaml.js, ./kit.js. No `node:` specifier, no other src/core folder. No codes.ts entry, no src/index.ts export, no new dependency.
