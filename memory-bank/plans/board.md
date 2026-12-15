# Board
_Updated: 2026-12-15 by BA/PM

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

    ## In Development (WIP 0/3)         limited   — live count left, config limit right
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
- [CAP-061] git runs with an environment built in src/cli, without inherited GIT_* variables  (owner: BA/PM, since: 2026-11-28)
- [CAP-069] Book file and directory permissions on a shared machine  (owner: BA/PM, since: 2026-11-29)

- [EPIC-001] M0 Walking skeleton  (owner: BA/PM, since: 2026-11-27)
- [EPIC-002] M1 Allocations, journal and dossiers  (owner: BA/PM, since: 2026-11-27)
- [EPIC-003] M2 Monitoring  (owner: BA/PM, since: 2026-11-27)
- [EPIC-004] M3 Research and valuation  (owner: BA/PM, since: 2026-11-27)
- [EPIC-005] M4 Exploration  (owner: BA/PM, since: 2026-11-27)
- [EPIC-006] M5 Learning loop  (owner: BA/PM, since: 2026-11-27)
- [EPIC-007] M6 Portability  (owner: BA/PM, since: 2026-11-27)
- [EPIC-008] M7 Public release  (owner: BA/PM, since: 2026-11-27)
- [CAP-018] Import sources, saved mappings and the map flag  (owner: BA/PM, since: 2026-11-27)
- [CAP-019] Generic JSON import through the same mapper  (owner: BA/PM, since: 2026-11-27)
- [CAP-020] positions add for a change described in conversation  (owner: BA/PM, since: 2026-11-27)
- [CAP-027] Pack builders for Portfolio Analyst and Compliance Checker  (owner: BA/PM, since: 2026-11-27)
- [CAP-028] Pack builders for Desk Lead and Strategist  (owner: BA/PM, since: 2026-11-27)
- [CAP-029] Pack builder for Bookkeeper  (owner: BA/PM, since: 2026-11-27)
- [CAP-031] verify artifact front matter and computed blocks  (owner: BA/PM, since: 2026-11-27)
- [CAP-032] verify referenced record ids  (owner: BA/PM, since: 2026-11-27)
- [CAP-033] artifact submit stores verified artifacts and verdicts  (owner: BA/PM, since: 2026-11-27)
- [CAP-036] status workflow skill and status pack template  (owner: BA/PM, since: 2026-11-27)
- [CAP-037] setup workflow skill with owner gates  (owner: BA/PM, since: 2026-11-27)
- [CAP-038] update workflow skill with dry run and owner confirmation  (owner: BA/PM, since: 2026-11-27)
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
- [CAP-084] Text-mode output cannot be spoofed by a free-text value such as an account id (R62-3)  (owner: BA/PM, since: 2026-11-29)
- [CAP-089] ledger adopt for saved mapping files - the mappings class (B1, after CAP-018)  (owner: BA/PM, since: 2026-11-30)
- [CAP-092] init into an empty target that cannot be written names the fault, not .git (CAP-091 follow-up)  (owner: BA/PM, since: 2026-11-30)
- [CAP-110] Harness spike on Antigravity CLI: 7 checks, clean profile, ancestor .agents/ and GEMINI.md, comment stripping  (owner: BA/PM, since: 2026-11-30)
- [CAP-117] P4c: comment-line parse-work weight (part i, design first) and swallowed-throw fail-closed check (S1)  (owner: BA/PM, since: 2026-12-01)
- [CAP-141] FILE_MISSING and step 2a hints stop saying git can always restore a file (CAP-068 follow-up, design first)  (owner: BA/PM, since: 2026-12-13)
- [CAP-142] NFR-15 for ledger adopt, prices class - heap measurement (CAP-086 R-086-2 follow-up, test only)  (owner: BA/PM, since: 2026-12-13)
- [CAP-147] A failed delete stages only the removal when owner content sits at the deleted path (CAP-060 G2 and R3 follow-up)  (owner: BA/PM, since: 2026-12-14)
- [CAP-148] init refuses a repository whose refs git can name but not read (CAP-146 S-1 follow-up, M0 exit path)  (owner: BA/PM, since: 2026-12-14)
- [CAP-155] CAP-150 P3: cash, prices, master and policy builders; four NFR-15 heap files on the cache  (owner: BA/PM, since: 2026-12-14)
- [CAP-156] CAP-150 P4: parse-work-write, parse-work-write-p4b and instruments-heap on the cache  (owner: BA/PM, since: 2026-12-14)
- [CAP-157] CAP-150 P5: positions-import-heap books on the cache, if the owner answers OI-2 yes  (owner: BA/PM, since: 2026-12-14)

## Ready (WIP 7/8)
- [CAP-003] Spike on agents copying computed blocks verbatim  (owner: Human owner, since: 2026-11-30)
- [CAP-132] FIFO-open tests fail by name within a spawn timeout when O_NONBLOCK is dropped, not at the CI kill bound (G-1)  (owner: BA/PM, since: 2026-12-13)
- [CAP-085] Measure the minimum heap of positions diff's NFR-15 T7 cases and record the margin (R62-4)  (owner: BA/PM, since: 2026-12-13)
- [CAP-025] Run lifecycle with one open run, abandon and finish outcome  (owner: BA/PM, since: 2026-12-13)
- [CAP-150] Faster heavy test files on one core, keeping NFR-15, the heavy-child harness and parse-work calibration  (owner: BA/PM, since: 2026-12-14)
- [CAP-152] CAP-150 Part B: four NFR-15 command heap files count once and build in a plain child  (owner: BA/PM, since: 2026-12-14)
- [CAP-160] CAP-150 hardening: selector and fixture-cache guard fail closed on QE/Architect forms; CI-mode check to owner  (owner: Orch, since: 2026-12-15)

## In Analysis (WIP 0/2)

## In Design (WIP 1/2)
- [CAP-026] Context pack engine with budget fill, omitted list and show  (owner: Architect, since: 2026-12-13)

## Ready for Dev (WIP 6/6)
- [CAP-149] The local gate runs the full suite once, and npm scripts run the light, heavy and changed-file subsets  (owner: Orch, since: 2026-12-14)
- [CAP-143] One more light call at 50%+ of the 5000 ms default on hosted macOS gets a declared timeout (CAP-112 rule)  (owner: Orch, since: 2026-12-13)
- [CAP-159] The survey's parse step places a case whose title spans log lines, so its count check passes (FU-158-1)  (owner: Orch, since: 2026-12-14)
- [CAP-154] CAP-150 tiers: per-ticket gate T1 at most 1200 s on one core, batch full run T2, selector and trigger guard  (owner: Orch, since: 2026-12-15)
- [CAP-153] CAP-150 P2: heavy-fixture cache helper and its key, fallback and leak guard, no consumers (ADR-0035)  (owner: Orch, since: 2026-12-15)
- [CAP-030] render computed blocks for the M0 kinds  (owner: Orch, since: 2026-12-15)

## In Development (WIP 0/3)

## In Review (WIP 3/3)
- [CAP-151] CAP-150 Part A: the four calibration files count each boundary once, in a plain child  (owner: QE, since: 2026-12-14)
- [CAP-144] Light calls at 50%+ of the 5000 ms default on hosted macOS get a timeout (CAP-143 as E-6)  (owner: QE, since: 2026-12-14)
- [CAP-158] Six more light calls at 50%+ of the 5000 ms default on hosted macOS get a declared timeout (CAP-112 rule, ci47 survey)  (owner: QE, since: 2026-12-15)

## In Security/NFR (WIP 0/2)

## Ready for UAT (WIP 4/4)
- [CAP-091] init names the errno when the target directory cannot be searched or read (CAP-087 R3)  (owner: UAT Planner, since: 2026-12-14)
- [CAP-145] Shared open-run check, RUN_NOT_OPEN and the run-manifest writer self-check (S24-1)  (owner: UAT Planner, since: 2026-12-14)
- [CAP-146] init leaves no half-made book when a ref names a missing object (CAP-060 G1 follow-up, M0 exit path)  (owner: UAT Planner, since: 2026-12-14)
- [CAP-090] A write that cannot list the book root or .capdesk leaves no lock behind (CAP-087 R1)  (owner: UAT Planner, since: 2026-12-14)

## In UAT (WIP 4/4)
- [CAP-112] Hosted-log timeout survey as a committed tool with a describe-path join (rule kept, load survey retired)  (owner: Human owner, since: 2026-12-14)
- [CAP-083] positions diff keeps the second reference's count problem - 402 errors, not 401 (R62-2)  (owner: Human owner, since: 2026-12-14)
- [CAP-023] compute concentration and coverage gaps  (owner: Human owner, since: 2026-12-14)
- [CAP-060] Writer and init recovery hardening  (owner: Human owner, since: 2026-12-14)

## Ready to Release (WIP 4/4)
- [CAP-086] ledger adopt for prices files - the prices class and PRICE_CONFLICT (B1)  (owner: Orch, since: 2026-12-14)
- [CAP-128] One no-pick rule for a repeated instrument id across every master reader  (owner: Orch, since: 2026-12-14)
- [CAP-133] Structural test: positions import's parsed master is unreachable when planScoped reads the head (R-123-1)  (owner: Orch, since: 2026-12-14)
- [CAP-136] NFR-13: unit test that every core-created layout name is Windows-safe and case-unique (ADR-0016 rule 2)  (owner: Orch, since: 2026-12-14)

## Done (WIP unlimited)
- [CAP-140] Two more light calls at 50%+ of the 5000 ms default on hosted macOS get a declared timeout (CAP-112 rule)  (owner: Human owner, since: 2026-12-13)
- [CAP-039] Adapter generator core and Claude Code adapter  (owner: Human owner, since: 2026-12-13)
- [CAP-024] Run manifests with run start, finish and status  (owner: Human owner, since: 2026-12-13)
- [CAP-068] Privacy page in the user docs - what reaches the model provider, permanent book history, pushing and…  (owner: Human owner, since: 2026-12-13)
- [CAP-139] Four more light calls at 50%+ of the 5000 ms default on hosted macOS get a declared timeout (CAP-112 rule)  (owner: Human owner, since: 2026-12-12)
- [CAP-138] Nine more light calls at 50%+ of the 5000 ms default on hosted macOS get a declared timeout (CAP-112 rule)  (owner: Human owner, since: 2026-12-11)
- [CAP-137] Three more light cases at 50%+ of the 5000 ms default on hosted macOS get a declared timeout (CAP-112 rule)  (owner: Human owner, since: 2026-12-09)
- [CAP-053] Package file list for publishing  (owner: Human owner, since: 2026-12-09)
- [CAP-135] Light cases at 50%+ of the 5000 ms default on hosted macOS get a declared timeout sized by the CAP-112…  (owner: Human owner, since: 2026-12-09)
- [CAP-131] figures.test.ts:399 (criterion 11, 200000 positions) gets a declared timeout sized by the CAP-112 rule…  (owner: Human owner, since: 2026-12-09)
- [CAP-134] CI gates job limit 45 -> 75 minutes, pinned in the workflow test, so the macOS leg fits after…  (owner: Human owner, since: 2026-12-08)
- [CAP-130] Node 26 LTS floor in package.json: engines >=26.13.0, @types/node ^26, lockfile to match  (owner: Human owner, since: 2026-12-08)
- [CAP-129] The out-of-band scan lists each folder once: no second listing per ledgered file (G-QE3-1)  (owner: Human owner, since: 2026-12-08)
- [CAP-123] positions import at the write bounds: VERSION_TOO_LARGE on dry run and apply, NFR-15 heap child  (owner: Human owner, since: 2026-12-08)
- [CAP-022] compute weights, drift, cash buckets and cap at market  (owner: Human owner, since: 2026-12-08)
- [CAP-017] positions import with dry run, account scope and all-or-nothing apply  (owner: Human owner, since: 2026-12-08)
- [CAP-126] Lockfile-only bump of minimatch to 11.0.10 (GHSA-3924-r96c-gp9w)  (owner: Human owner, since: 2026-12-08)
- [CAP-127] CI test totals job resolves the latest Node 26 (check-latest: true), pinned by the S6 test  (owner: Human owner, since: 2026-12-08)
- [CAP-125] Run routine GitHub Actions CI on Node 26 only  (owner: Human owner, since: 2026-12-05)
- [CAP-035] Desk Lead routing of plain-language requests  (owner: Human owner, since: 2026-12-05)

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
