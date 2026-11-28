---
id: 20261127T235114Z-software-engineer-observation-b9ee0089
kind: observation
by: software-engineer
at: 2026-11-27T23:51:14.636Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - CAP-005
  - ADR-0007
  - ADR-0002
  - ADR-0026
  - NFR-01
  - NFR-10
  - src/cli/main.ts
  - src/cli/commands.ts
  - src/core/codes.ts
  - src/core/result.ts
  - docs/commands.md
  - test/helpers/fake-clock.mjs
supersedes: 
seal: sha256:73dff0592ff1302b64732f609d524dee24e9857a5b2caed8a9854ff9d5c87c41
---

CAP-006 implementation (subtask cap-006-dev, Software Engineer senior), per Tech Lead plan 20261127T233058Z-tech-lead-decision-f324b7dc, T1-T8.

Branch: grugops/ticket-to-pr-CAP-006, cut from grugops/ticket-to-pr-CAP-005 at 0224a22 (the Orchestrator's pull base; the plan named 685848f, and 0224a22 is 685848f plus one CAP-005 QE test commit). Head: a3308a4. Not pushed, no PR. CAP-005 and CAP-001 branches untouched; src/core/model/canonical.ts, eslint.config.js and test/lint untouched, so the rebase after the CAP-001 R1 / CAP-005 fixes stays mechanical: `git rebase --onto <new CAP-005 head> 0224a22 grugops/ticket-to-pr-CAP-006`, then re-run the gate.

Commits:
- 5da2365 feat(core): code registry, result object, calendar date check and docs/commands.md (T1, T2, T3, T7)
- 670d452 feat(cli): command registry, usage checks, required flags and JSON envelope (T4, T5)
- 260fed0 test(cli): child-process contract tests against the built dist (T6)
- a3308a4 test(determinism): fake clock covers the constructor, Intl and Temporal routes (T8)

Files (18, as planned): new src/core/codes.ts, src/core/result.ts, src/core/model/date.ts, src/cli/commands.ts, docs/commands.md, test/core/codes.test.ts, test/core/result.test.ts, test/core/model/date.test.ts, test/cli/contract.test.ts, test/fixtures/cli/probe-bin.mjs, test/helpers/build-dist.ts, test/fixtures/determinism/clock-routes.mjs; changed src/cli/main.ts, src/cli/index.ts, test/cli/main.test.ts, vitest.config.ts, test/helpers/fake-clock.mjs, test/determinism/helper.test.ts. No dependency change.

Criteria to tests: 1 contract.test.ts (frobnicate, --version --bogus); 2 contract.test.ts + main.test.ts; 3 contract.test.ts (Kiritimati 26th UTC, St_Johns 28th UTC, both as_of 2026-11-27) + main.test.ts; 4 contract.test.ts (boom); 5 codes.test.ts (33 names literal, docs table 0 differences either way, kind/exit per row, no duplicates, FLAG_MISSING row); 6 main.test.ts "required flags" block (probe-date, probe-two both orders, probe-book with a temp non-book dir, stage order). NFR-01 three assertDeterministic runs; NFR-10 temp-dir byte compare.

Deviations from the plan (each a Tech Lead default or a fit to real code):
1. Built-ins: `DEFAULT_COMMANDS` is the positional registry and is empty; `versionCommand` and `helpCommand(registry)` live beside it in src/cli/commands.ts and are reached only when there are no positionals. Reason: help must list the registry it runs with (probe-bin adds commands), and `capdesk version` as a positional is not in ADR-0007.
2. `as_of` on failure: when --as-of is given it is echoed as given, also when refused (AS_OF_INVALID, FLAG_NOT_APPLICABLE); otherwise the local date of io.now. Reason: the plan's NFR-01 case (`--as-of 2026-02-30 --json`, 12 runs identical) fails if the refusal echoes today's date, which follows the faked clock. Recorded in docs/commands.md `## Output`.
3. Stage 3 reports together: empty string values, positional arity and FLAG_MISSING (one stage). A strict-parse throw stops early with its one error. This keeps the plan's probe cases (`--bogus` -> exactly FLAG_UNKNOWN; `--as-of 2026-02-30` with no --date -> exactly FLAG_MISSING).
4. Extra stage-3 check: if a command flag's value was taken as a command word in stage 2 (`run --workflow start`), the strict positionals no longer start with the name: COMMAND_UNKNOWN, hint "put the command words before its flags".
5. The docs-table regex is `^\| \`([A-Z][A-Z0-9_]*)\` +\|` (one or more spaces), not ` \|`: prettier pads table cells, and docs/commands.md is in the prettier gate.
6. FLAG_UNKNOWN / FLAG_VALUE_INVALID take `field` from a non-strict token re-scan, not from parseArgs' message text.
7. Text output escapes every C0/C1 control character except tab and newline as `\xNN` (stdout and stderr, both modes for stderr), so echoed input cannot write ESC.
8. `--version` and `--help` accept each other (`--version --help` prints the version), as in CAP-001. With a command, they are FLAG_UNKNOWN (not in the command's option set).

For the Architect / Security-NFR (not CAP-006 scope): Temporal is a global on Node v26.12.1 (`typeof Temporal` = object), and Temporal.Now.* reads the clock; coreGlobals in eslint.config.js does not list Temporal, so src/core is not banned from it by name. The test preload now fakes Temporal.Now when present. Whether Node 24.11 has the global: UNKNOWN - verify. Belongs with L3 in the later ADR-0002 ticket.

Not checked: Node 24.11.0 and macOS (UNKNOWN - verify until CAP-004's matrix); JSON mode does not escape raw C1 characters echoed from argv (JSON.stringify leaves U+0080-U+009F), ESC itself is always escaped.
