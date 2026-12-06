<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: gf-arch76

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T21:33:43.798Z | decision | architect-design | high |  | Architect/Design, subtask gf-arch76, 2026-11-30. Supersedes note 20261130T213258Z-architect-design-decision-0ac86653, whose NFR-15 line was reverted for the NFR byte budget; nothing else changed. Rules design items D1 to D3 of the CAP-011 Tech Lead plan (context `cap-011`, note 20261130T212127Z-tech-lead-decision-8f1ed072). Inputs: CAP-011 ticket and Tech Lead plan; ADR-0006 ("unknowns.yaml"; "The book's instruments.yaml, the bound", gf-arch42/gf-arch50; read only, not edited); ADR-0009; ADR-0026 VERSION_TOO_LARGE row and section; ADR-0002 rule 1; ADR-0004 ledger entry; CAP-010 head 6892f04 (`src/core/instruments/master.ts`, `test/core/codes.test.ts` :234-251, `docs/commands.md` :287, :304); main 102e203 (`src/core/model/yaml.ts` stringifyBook, parseWork, PARSE_WORK_MAX 144179200; `src/core/book/read.ts` VERSION_FILE_MAX_BYTES 16777216; `src/core/book/writer.ts` build inside the lock). |

## Superseded (history)

| at | kind | by | superseded-by | note |
| --- | --- | --- | --- | --- |
| 2026-11-30T21:32:58.920Z | decision | architect-design | 20261130T213343Z-architect-design-decision-56a0bd38 | Architect/Design, subtask gf-arch76, 2026-11-30. Rules design items D1 to D3 of the CAP-011 Tech Lead plan (context `cap-011`, note 20261130T212127Z-tech-lead-decision-8f1ed072). Inputs: CAP-011 ticket and Tech Lead plan; ADR-0006 ("unknowns.yaml"; "The book's instruments.yaml, the bound", gf-arch42/gf-arch50; read only, not edited); ADR-0009; ADR-0026 VERSION_TOO_LARGE row and section; ADR-0002 rule 1; ADR-0004 ledger entry; CAP-010 head 6892f04 (`src/core/instruments/master.ts`, `test/core/codes.test.ts` :234-251, `docs/commands.md` :287, :304); main 102e203 (`src/core/model/yaml.ts` stringifyBook, parseWork, PARSE_WORK_MAX 144179200; `src/core/book/read.ts` VERSION_FILE_MAX_BYTES 16777216; `src/core/book/writer.ts` build inside the lock). |
