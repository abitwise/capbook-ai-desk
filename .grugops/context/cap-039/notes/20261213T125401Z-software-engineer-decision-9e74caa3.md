---
id: 20261213T125401Z-software-engineer-decision-9e74caa3
kind: decision
by: software-engineer
at: 2026-12-13T12:54:01.548Z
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
seal: sha256:91085d3ae7cf69202922b5f3576220c76e79345f553116fa66eef1bc8cd96c77
---

# Software Engineer: CAP-039 choices where the code met the plan

- **Strict forms by the yaml Lexer, not parseDocument.** The import rule allows bare `yaml` `Lexer` only. So kit.ts checks ADR-0028 decision 2 at token level: no comment/anchor/alias/tag, no flow collection (`[`/`{`), no block scalar (`|`/`>`), no single-quoted scalar, and a plain scalar value must be `true`, `false` or `[1-9][0-9]*`. That one rule covers "every string double-quoted", `web: False`, `12288.0` and flow lists. A refusal names the top-level key it sits under (a plain key at line start).
- **Refusal order** (first refusal wins): BOM, CR, front matter end, token forms, parseBook, map, missing key, extra key, order, then name, job, workflows, core_commands, web, effort, pack_budget_bytes, then a listed command the body never uses (`capdesk <cmd>(?![\w-])`, as the checker).
- **Skill reader** (criterion 9) splits with the same end rule and parseBook, refuses missing/extra keys by name and a non-string description; no strict-form check on skills (the plan names none; kit/workflows does not exist yet).
- **Criterion 2 test** exempts root `.claude/` and `.agents/` paths that do not contain `capdesk` (the factory's own) and `kit/workflows/` (plan item for BA/PM, ADR-0005 rule 3 "discoverable").
- **Criterion 7 "no body line appears"** compares non-empty body lines with the subagent file's lines, skipping `---`: four role bodies use `---` as a rule line, and it is also the front-matter fence.
- **Criterion 8 verdict of the checker** = `roleFileProblems` empty and `unusedCommands` empty, both from the sliced merged code.
- Shortcuts: none marked in code.
