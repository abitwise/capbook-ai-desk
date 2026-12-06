<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-tl-batch7

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-01T19:39:03.743Z | decision | tech-lead | high |  | Tech Lead re-plan, CAP-021 (`prices set`), subtask cap-tl-batch7, 2026-12-01. Supersedes the plan in note 20261201T134720Z-tech-lead-decision-7dd271de (cap-tl-batch4). Planned against local main df8f6f1 (CAP-011 merged on 4ffe99c) with `git show` only; no suite run. Inputs: the ticket as re-worded by gf-plan88 (note 8d63fd63, 13 criteria, size M); Architect gf-arch81 (note 7a3c4e58, E1-E5) and gf-arch82 (note 40e2310a); owner W1 approval (note 2c547605); ADR-0026 gf-arch81 section; AGENTS.md (Security/NFR findings rule, 1500 s gate bound). |
| 2026-12-01T19:39:03.790Z | decision | tech-lead | high |  | Tech Lead plan, CAP-014 (synthetic example book fixture), subtask cap-tl-batch7, 2026-12-01. Planned against local main df8f6f1 with `git show` only; no suite run. Inputs: the ticket in full; ADR-0005 rules 3, 4, 7; ADR-0006 (CSV columns, master schema, prices form gf-arch81); ADR-0017 gf-arch81 pointer (direct pair only); ADR-0027; kit/presets/passive-core/policy.yaml (CAP-013); src/core/positions/{csv,rows}.ts; src/core/instruments/master.ts; policyValidateCommand (CAP-011). Dependencies: CAP-010 Done, CAP-013 Done (origin 4ffe99c), CAP-011 on local main df8f6f1 (In UAT, unpushed). examples/ does not exist yet. |
