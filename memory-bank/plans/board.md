# Board
_Updated: 2026-11-30 by BA/PM

<!--
  FORMAT — read before you move a ticket. Clear voice: this is a technical file, not a role prompt.

  memory-bank/plans/board.md is grugops's SINGLE SOURCE OF WIP TRUTH. Every ticket sits in exactly one column.
  Each column has a definition (ENTRY MEANS), an EXIT OWNER (the role that signs off to move the
  ticket out), and a WIP limit. The Orchestrator refuses to pull work past a limit without a
  written reason.

  THE NORMATIVE GRAMMAR IS `agent-factory/contracts/board.md`, and its only sanctioned reader is
  `scripts/board-model.ts`. What follows is the short agent-facing copy of that contract. Where the
  two disagree the contract wins, and this block is the thing to fix.

  HEADINGS. A column heading is an H2 whose suffix is one of exactly THREE forms:

    ## In Development (WIP 1/3)         limited   — live count left, config limit right
    ## Backlog (WIP unlimited)          unlimited
    ## Blocked (visible, time-tracked)  blocked   — this exact name, and no WIP limit

  An H2 with any other suffix opens NO column: `## Columns (spec §6.1)` and `## Conventions` are
  ordinary sections, not empty columns. An H3 never opens a column. A heading starts at column one.

  ROWS. A ticket row is `- [<ID>] <title>`, and everything after the title is opaque:

    - [ABC-014] Asset allocation chart  (owner: Software Engineer, since: 2026-06-01)

  The parenthetical opens at the first TWO-SPACE gap followed by `(` and runs to its balanced
  close. Nothing inside it is interpreted. The grammar still reads text after the close as an
  opaque trailer, but an overview row has none (see OVERVIEW below). A SINGLE space before `(`
  belongs to the title instead, which is what lets a title such as `Login 500 (env not loaded)`
  stay one title.

  OVERVIEW. This board says where each ticket stands and holds no other ticket detail:

    - One row per ticket, under the one column the ticket is in, in the form shown above.
    - Ticket detail goes in the ticket body (`memory-bank/plans/tickets/<ID>.md`): a blocked
      ticket's reasons under `## Blocked`, any other note under `## Board notes`.
    - The board has at most one `_Updated:` line. Replace it in place; never add a second one.
    - A ticket moved to Done gets its row as the first row under the Done heading, so the Done
      column reads newest first.
    - The Done column keeps the most recent `BUDGETS.doneRows` rows.
      `node tools/grugops/state-roll.js <repo-root>` moves older Done rows, unchanged, to
      `memory-bank/plans/archive/board-done.md`.
    - `node tools/grugops/state-check.js <repo-root>` checks the board's budgets (file size, row
      length, `_Updated:` lines, Done rows). The Budgets table in `agent-factory/contracts/board.md`
      gives each value.

  IDS. `ABC-014` — a capital letter, capitals and digits, a hyphen, then digits. `EPIC-006` and
  `FEAT-007` are a SECOND CLASS: they record epics and features, they are never joined against
  `memory-bank/plans/tickets/`, and they never count toward a column's WIP number.

  UPDATES. `_Updated: <YYYY-MM-DD> by <actor>`. Any other shape is reported as an unparsed line.

  WIP NUMBERS COME FROM CONFIG. The per-column limits in each heading are the lean DEFAULTS,
  sourced from `agent-factory/config/factory.config.json#wip_limits`. Edit the dial, then update
  the heading to match — the two must agree. In lean mode the In Security/NFR and Ready to Release
  columns may stay empty unless a trigger fires; the columns still exist.

  BOARD <-> TICKET. Each ticket file (`memory-bank/plans/tickets/<prefix>-xxx.md`) carries `column:` equal to
  the board column it sits under, and `status:` as the kebab-case form of that column
  (`In Development` -> `in-development`). The validator reports drift between the two.

  THIS BLOCK IS NOT LIVE STATE. Every `<!-- … -->` span is blanked before the board is parsed, so
  the example above is invisible to the parser whether or not it is indented. The indentation is
  kept because it reads better; it is no longer what keeps the example out of the board.

  CADENCE: the Kanban columns ship by default (`cadence=kanban`). The scrum overlay — sprint goal,
  committed backlog, burndown — lives in `memory-bank/plans/sprints/SPRINT-xx.md` and is not pre-rendered here.
  The sizing, priority and Blocked conventions below are shared by both cadences.
-->

## Columns (spec §6.1)

The 13 columns in flow order, each with what entry means, who owns the exit, and the WIP
limit (default from `factory.config.json#wip_limits`):

| Column | Entry means | Exit owner | WIP (default) |
|--------|-------------|-----------|---------------|
| Backlog | idea captured | BA/PM | unlimited |
| Ready | Definition of Ready met | BA/PM | 8 |
| In Analysis | behavior being mapped | System Analyst | 2 |
| In Design | structure/ADR being decided | Architect/Design | 2 |
| Ready for Dev | analysis and design recorded as typed notes per Workflow 16, ticket sized | Orchestrator | 6 |
| In Development | code being written | Software Engineer | 3 (== max parallel tickets) |
| In Review | PR + QE running | QE/E2E | 3 |
| In Security/NFR | risk/compliance gate | Security/NFR | 2 |
| Ready for UAT | gates passed | UAT Planner | 4 |
| In UAT | business acceptance | UAT Planner | 4 |
| Ready to Release | UAT signed off | Release Manager | 4 |
| Done | merged + released (or merged, lean) | Orchestrator | unlimited |
| Blocked | waiting on a dependency/decision | (raiser) | visible, time-tracked |

WIP limits come from config (`wip_limits`); the numbers above are the lean defaults.

## Backlog (WIP unlimited)
- [CAP-053] Package file list for publishing  (owner: BA/PM, since: 2026-11-27)
- [CAP-003] Spike on agents copying computed blocks verbatim  (owner: Orchestrator, since: 2026-11-27)
- [CAP-002] Harness spike on Claude Code and Antigravity CLI  (owner: Orchestrator, since: 2026-11-27)
- [CAP-060] Writer and init recovery hardening  (owner: BA/PM, since: 2026-11-28)
- [CAP-061] git runs with an environment built in src/cli, without inherited GIT_* variables  (owner: BA/PM, since: 2026-11-28)
- [CAP-068] Privacy page in the user docs - what reaches the model provider, permanent book history, pushing and removal  (owner: BA/PM, since: 2026-11-29)
- [CAP-069] Book file and directory permissions on a shared machine  (owner: BA/PM, since: 2026-11-29)

- [EPIC-001] M0 Walking skeleton  (owner: BA/PM, since: 2026-11-27)
- [EPIC-002] M1 Allocations, journal and dossiers  (owner: BA/PM, since: 2026-11-27)
- [EPIC-003] M2 Monitoring  (owner: BA/PM, since: 2026-11-27)
- [EPIC-004] M3 Research and valuation  (owner: BA/PM, since: 2026-11-27)
- [EPIC-005] M4 Exploration  (owner: BA/PM, since: 2026-11-27)
- [EPIC-006] M5 Learning loop  (owner: BA/PM, since: 2026-11-27)
- [EPIC-007] M6 Portability  (owner: BA/PM, since: 2026-11-27)
- [EPIC-008] M7 Public release  (owner: BA/PM, since: 2026-11-27)
- [CAP-017] positions import with dry run, account scope and all-or-nothing apply  (owner: BA/PM, since: 2026-11-27)
- [CAP-018] Import sources, saved mappings and the map flag  (owner: BA/PM, since: 2026-11-27)
- [CAP-019] Generic JSON import through the same mapper  (owner: BA/PM, since: 2026-11-27)
- [CAP-020] positions add for a change described in conversation  (owner: BA/PM, since: 2026-11-27)
- [CAP-022] compute weights, drift, cash buckets and cap at market  (owner: BA/PM, since: 2026-11-27)
- [CAP-023] compute concentration and coverage gaps  (owner: BA/PM, since: 2026-11-27)
- [CAP-024] Run manifests with run start, finish and status  (owner: BA/PM, since: 2026-11-27)
- [CAP-025] Run lifecycle with one open run, abandon and finish outcome  (owner: BA/PM, since: 2026-11-27)
- [CAP-026] Context pack engine with budget fill, omitted list and show  (owner: BA/PM, since: 2026-11-27)
- [CAP-027] Pack builders for Portfolio Analyst and Compliance Checker  (owner: BA/PM, since: 2026-11-27)
- [CAP-028] Pack builders for Desk Lead and Strategist  (owner: BA/PM, since: 2026-11-27)
- [CAP-029] Pack builder for Bookkeeper  (owner: BA/PM, since: 2026-11-27)
- [CAP-030] render computed blocks for the M0 kinds  (owner: BA/PM, since: 2026-11-27)
- [CAP-031] verify artifact front matter and computed blocks  (owner: BA/PM, since: 2026-11-27)
- [CAP-032] verify referenced record ids  (owner: BA/PM, since: 2026-11-27)
- [CAP-033] artifact submit stores verified artifacts and verdicts  (owner: BA/PM, since: 2026-11-27)
- [CAP-035] Desk Lead routing of plain-language requests  (owner: BA/PM, since: 2026-11-27)
- [CAP-036] status workflow skill and status pack template  (owner: BA/PM, since: 2026-11-27)
- [CAP-037] setup workflow skill with owner gates  (owner: BA/PM, since: 2026-11-27)
- [CAP-038] update workflow skill with dry run and owner confirmation  (owner: BA/PM, since: 2026-11-27)
- [CAP-039] Adapter generator core and Claude Code adapter  (owner: BA/PM, since: 2026-11-27)
- [CAP-040] Antigravity CLI adapter  (owner: BA/PM, since: 2026-11-27)
- [CAP-041] Adapter writer and adapter generate command  (owner: BA/PM, since: 2026-11-27)
- [CAP-042] Capability statement, dispatch mode selection and forced role-load setting  (owner: BA/PM, since: 2026-11-27)
- [CAP-043] M0 acceptance run on both harnesses and in forced role-load mode  (owner: BA/PM, since: 2026-11-27)
- [CAP-044] Setup interview path  (owner: BA/PM, since: 2026-11-27)
- [CAP-045] prices set --correct with a recorded reason  (owner: BA/PM, since: 2026-11-27)
- [CAP-046] render the changes, stale and inbox blocks  (owner: BA/PM, since: 2026-11-27)
- [CAP-047] verify required status-pack blocks and one as-of  (owner: BA/PM, since: 2026-11-27)
- [CAP-048] Artifact revisions after a Compliance FAIL  (owner: BA/PM, since: 2026-11-27)
- [CAP-049] M0 agent-evaluation cases for figures from the core  (owner: BA/PM, since: 2026-11-27)
- [CAP-050] Gated dry runs record proposals in the open run  (owner: BA/PM, since: 2026-11-27)
- [CAP-051] Pre-gate verdict check on gated writes inside a run  (owner: BA/PM, since: 2026-11-27)
- [CAP-079] INTERNAL_ERROR gives fixed text for a Node system error - no absolute path from errno messages (R-076-1)  (owner: BA/PM, since: 2026-11-29)
- [CAP-083] positions diff keeps the second reference's count problem - 402 errors, not 401 (R62-2)  (owner: BA/PM, since: 2026-11-29)
- [CAP-084] Text-mode output cannot be spoofed by a free-text value such as an account id (R62-3)  (owner: BA/PM, since: 2026-11-29)
- [CAP-085] Measure the minimum heap of positions diff's NFR-15 T7 cases and record the margin (R62-4)  (owner: BA/PM, since: 2026-11-29)
- [CAP-086] ledger adopt for prices files - the prices class and PRICE_CONFLICT (B1)  (owner: BA/PM, since: 2026-11-30)
- [CAP-089] ledger adopt for saved mapping files - the mappings class (B1, after CAP-018)  (owner: BA/PM, since: 2026-11-30)
- [CAP-090] A write that cannot list the book root or .capdesk leaves no lock behind (CAP-087 R1)  (owner: BA/PM, since: 2026-11-30)
- [CAP-091] init names the errno when the target directory cannot be searched or read (CAP-087 R3)  (owner: BA/PM, since: 2026-11-30)
- [CAP-092] init into an empty target that cannot be written names the fault, not .git (CAP-091 follow-up)  (owner: BA/PM, since: 2026-11-30)
- [CAP-107] GIT_NO_REPLACE_OBJECTS=1 for every git child (R-104-S1); CHAIN_BROKEN hint keeps the disk ledger (G3)  (owner: BA/PM, since: 2026-11-30)

## Ready (WIP 6/8)
- [CAP-011] Instrument master writer for setup and after a refused import  (owner: BA/PM, since: 2026-11-27)
- [CAP-021] prices set for manual closes and FX  (owner: BA/PM, since: 2026-11-28)
- [CAP-013] M0 strategy preset passive core  (owner: BA/PM, since: 2026-11-28)
- [CAP-014] Synthetic example book fixture  (owner: BA/PM, since: 2026-11-28)
- [CAP-102] Skip guard counts name-matched skips under -t, and every CI leg must report the same test total  (owner: BA/PM, since: 2026-11-30)
- [CAP-105] doctor FILE_MODIFIED hints: strategy.md made readable (H1), config fix-then-adopt (G2)  (owner: BA/PM, since: 2026-11-30)

## In Analysis (WIP 0/2)

## In Design (WIP 0/2)

## Ready for Dev (WIP 0/6)

## In Development (WIP 2/3)
- [CAP-034] Kit charter and five M0 role files  (owner: software-engineer-senior, since: 2026-11-30)
- [CAP-103] P4b: parseBook first-error parse and alias weight; weights b-e await the owner (NFR-15 G1)  (owner: software-engineer-senior, since: 2026-11-30)

## In Review (WIP 1/3)
- [CAP-010] Policy schema 1 with policy validate, show and set  (owner: Security/NFR, since: 2026-11-30)

## In Security/NFR (WIP 2/2)
- [CAP-106] src/core lint final batch: wrapped destructuring key, toLocaleLower/UpperCase, local-time Date  (owner: Security/NFR, since: 2026-11-30)
- [CAP-104] commitBook checks the commit against the replayed ledger; a mismatch is GIT_FAILED (R-S4)  (owner: Security/NFR, since: 2026-11-30)

## Ready for UAT (WIP 4/4)
- [CAP-101] src/core lint: no type-wrapped key on the five names or a locale method; toLocaleTimeString banned  (owner: Human owner, since: 2026-11-30)
- [CAP-097] Remedy hints name ledger adopt only where adopt can take the finding (CAP-009 R1, G2)  (owner: Human owner, since: 2026-11-30)
- [CAP-099] Every test runs on every platform: no runIf, and a run-time skip or todo fails npm test  (owner: Human owner, since: 2026-11-30)
- [CAP-094] P4 parse-work budget before parseDocument, and VERSION_TOO_LARGE for a built version over it  (owner: Human owner, since: 2026-11-30)

## In UAT (WIP 4/4)
- [CAP-100] src/core lint: no call, apply or bind on Date, WeakRef or FinalizationRegistry; no Date subclass  (owner: Human owner, since: 2026-11-30)
- [CAP-098] src/core lint: no type-wrapped Date, Math, Atomics, WeakRef or FinalizationRegistry; require pin  (owner: Human owner, since: 2026-11-30)
- [CAP-093] parseBook's own linear duplicate-key pass (R2) and keys that read as the same key (K2)  (owner: Human owner, since: 2026-11-30)
- [CAP-096] src/core lint: no import-equals alias, no wrapped or renamed process, no WeakRef subclass  (owner: Human owner, since: 2026-11-30)

## Ready to Release (WIP 0/4)

## Done (WIP unlimited)
- [CAP-088] The commit step counts HEAD's ledger past 1 MiB - no hand edit swept into a capdesk commit (committedCount)  (owner: Human owner, since: 2026-11-30)
- [CAP-095] Every test runs: no root skips, the suite refuses uid 0, a no-skip guard, 1 MiB test budgets (R5)  (owner: Human owner, since: 2026-11-30)
- [CAP-075] parseBook refuses YAML aliases in every book YAML file (P2)  (owner: Human owner, since: 2026-11-30)
- [CAP-077] src/core lint: no ambient declarations; tier (a) process allow-list (ADR-0002, gf-arch46)  (owner: Human owner, since: 2026-11-30)
- [CAP-009] Out-of-band edits with ledger adopt and the pending-edit check  (owner: Human owner, since: 2026-11-30)
- [CAP-073] Lower-case src folders, data-only tier import rule, and a src/core host-global allow-list  (owner: Orchestrator, since: 2026-11-29)
- [CAP-082] A store folder that cannot be listed refuses the read and the next number - no duplicate 0001 (S80-1)  (owner: Orchestrator, since: 2026-11-30)
- [CAP-087] NOT_A_BOOK names the errno when the book root or .capdesk cannot be searched (CAP-008 QE gap A)  (owner: Orchestrator, since: 2026-11-30)
- [CAP-081] Load-stable tests: config-bounds and approval-qe timeouts, cap076-qe fd count  (owner: Orchestrator, since: 2026-11-29)
- [CAP-062] positions diff command  (owner: Orchestrator, since: 2026-11-29)
- [CAP-080] Book read hardening: listDir drops only ENOENT; ENXIO and EOPNOTSUPP opens are not-regular  (owner: Orchestrator, since: 2026-11-29)
- [CAP-078] parseLedger gives fixed text for a non-JSON ledger line - no ledger bytes in the message (R-076-2)  (owner: Orchestrator, since: 2026-11-29)
- [CAP-008] doctor reports changes made around the core  (owner: Orchestrator, since: 2026-11-29)
- [CAP-076] Ledger read and append never block on or write to a non-regular file - O_NONBLOCK and fstat (R-064-2)  (owner: Orchestrator, since: 2026-11-29)
- [CAP-064] Book-gate check inside the writer, a lock read that never follows a link, and the macOS U+0130 test  (owner: Orchestrator, since: 2026-11-29)
- [CAP-074] storeScopedVersion refuses a version over 16777216 bytes with VERSION_TOO_LARGE (P1, the write cap)  (owner: Orchestrator, since: 2026-11-29)
- [CAP-063] src/core bans the WebSocket, navigator and crypto globals, and allow-lists node built-ins per tier  (owner: Orchestrator, since: 2026-11-29)
- [CAP-067] Head and version read bounds - cap the state.yaml problems and bound readBookFile  (owner: Orchestrator, since: 2026-11-29)
- [CAP-072] parseBook and parseLedger refuse an unpaired surrogate escape (R-066-1)  (owner: Orchestrator, since: 2026-11-29)
- [CAP-012] Owner approval records on gated writes  (owner: Orchestrator, since: 2026-11-29)

## Blocked (visible, time-tracked)

## Conventions

These sizing, priority, and Blocked conventions are defined ONCE here and apply to BOTH
cadences (kanban and scrum) — BOARD-04. The Phase-4 scrum cadence references this same block;
it is not redefined per cadence.

### Sizing (spec §6.3)

T-shirt size maps to points: `XS=1, S=2, M=3, L=5, XL=8`. **XL must be split** — the
Orchestrator enforces "no XL into dev". BA/PM sizes (and prioritizes) at refinement. The
sizing scheme is set in config (`sizing`, default `tshirt`).

### Priority (spec §6.3)

`P0` (drop everything) `..` `P3` (someday). Use WSJF instead if config says so
(`priority_scheme`, default `P0-P3`).

### Blocked policy (spec §6.4)

- Any agent can move a ticket to Blocked. The reason and the date go in the ticket body under
  `## Blocked`, one bullet per reason, naming who raised it and the owner who can clear it; the
  board row stays `- [ID] title  (owner, since)`.
- The daily sweep counts blocked time and escalates anything blocked past the config
  threshold `blocked_escalation_days` (default 2).
- A blocker is a decision, a dependency, or a missing input. Name it. Assign a human if needed.
