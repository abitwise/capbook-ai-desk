---
id: 20261214T225631Z-architect-design-decision-614dca39
kind: decision
by: architect-design
at: 2026-12-14T22:56:31.330Z
verified_by: 
confidence: high
refs:
  - CAP-030
  - cap030-arch3
  - ADR-0034
  - ADR-0003
  - ADR-0002
  - ADR-0033
  - CAP-112
  - 130b89cd
  - 20261214T225112Z-software-engineer-decision-d8c74f6e
  - 20261214T225340Z-orchestrator-decision-f3953e64
  - 20261214T091654Z-tech-lead-decision-effb19b4
supersedes: 
seal: sha256:a18fe9c1ba769390378e4c6d8b054ea9eee07df1daa8b5b62f1205b38001f336
---

# Architect (cap030-arch3): rulings on the CAP-030 engineer deviations (note d8c74f6e; code 130b89cd, read only)

Routing f3953e64. I read ADR-0034 decision 2, ADR-0003 (Grammar, `block`), ADR-0002 rule 4 (`mdInline`, `mdFence`, the line rule), the CAP-030 ticket, the TL plan effb19b4 (layout, T4, T9 c16) and the CAP-112 rule (criterion 3). The code I read is `src/core/render/{blocks,command}.ts`, `src/core/compute/figures.ts`, `src/cli/{main,commands}.ts`, `docs/commands.md` §render, `test/cli/book.test.ts` :170-:201, `test/core/render/blocks.test.ts` :173-:185 and `test/cli/render-golden.test.ts`. I ran no tests. **The engineer has no required change. Each of the 6 rulings is accept. No ticket criterion conflicts with the code.**

## 1. Command and kind order: ACCEPT ADR-0003 order (weights, drift, cash-buckets, caps, concentration, coverage, unknowns)
- The decision's anchor is "in ADR-0003 order". ADR-0003 Grammar (`block`) lists `weights`, `drift`, `cash-buckets`, `caps`, `concentration`, `coverage`, `unknowns`. The following all agree with it:
  - CAP-030 Scope bullet 1;
  - TL plan T4 ("BLOCK_KINDS: the 7 kinds in ADR-0003 order");
  - `docs/commands.md` at 130b89cd.
- ADR-0034's seven-name list copies the order of ADR-0010, ADR-0017 and ADR-0033 (`caps` before `cash-buckets`). That is a slip in the list, not a decision. The order of the commands has no meaning: `--help` sorts by name (`helpCommand`, `byCodeUnit`), and no begin-line byte, ref or body depends on it.
- What depends on the order. Each item follows BLOCK_KINDS and agrees with it, so nothing changes:
  - `src/core/render/blocks.ts` `BLOCK_KINDS`, and through it `renderCommands`, and so `DEFAULT_COMMANDS` order;
  - `test/core/render/blocks.test.ts` :175, an exact `toEqual`;
  - `test/cli/book.test.ts` E-1 rows :190-:196, an exact `toEqual` on `DEFAULT_COMMANDS` (the owner-signed E-line);
  - `docs/commands.md` §render, paragraph 1;
  - the `COMMAND_UNKNOWN` hint text (`commands: ...` in registry order, src/cli/main.ts :259-:269). No test pins that text.
- The 7 goldens, criteria 1 to 19, `it.each(BLOCK_KINDS)` and the c16 matrix do not depend on the order. `test/cli/cap129-command-listings.test.ts` and the docs tests have no render order.
- ADR-0034's accepted text is in error, so a correction is drafted below for the owner's signature. It is NOT applied. It does not block CAP-030: the code follows the decision's anchor, and the correction changes no code, test or golden.
  - File: `memory-bank/50-decisions/ADR-0034-instruments-ref-shares-and-render-registration.md`, Decision 2, first bullet.
  - OLD: `- The registry gets seven \`CommandSpec\`s, \`render weights\`, \`render drift\`, \`render caps\`, \`render cash-buckets\`, \`render concentration\`, \`render coverage\` and \`render unknowns\`, in ADR-0003 order. Each takes no positional. This is the shape of \`run start\`, \`run finish\` and \`run status\`.`
  - NEW: `- The registry gets seven \`CommandSpec\`s, \`render weights\`, \`render drift\`, \`render cash-buckets\`, \`render caps\`, \`render concentration\`, \`render coverage\` and \`render unknowns\`, in ADR-0003 order. Each takes no positional. This is the shape of \`run start\`, \`run finish\` and \`run status\`. (Corrected <owner date>, cap030-arch3: the list had \`caps\` before \`cash-buckets\`, against ADR-0003's order that the sentence names.)`
  - Owner item: "ADR-0034 decision 2 list order, correction cap030-arch3". On yes, the Architect applies the NEW text word for word, with the date.

## 2. `unknownsBody(list)` beside `bodyOf(kind, data)`: ACCEPT
- These are two typed functions over two input types (`ComputeData` and `Unknown[]`). There is no union and no overload. The plan's "one `bodyOf` ... and from `Unknown[]` for `unknowns`" is met in substance.
- `unknowns` has its own read path and refs anyway (`command.ts`: `readUnknowns`, `{unknowns}`).
- Pointer for CAP-031's Tech Lead: the re-render seam is `bodyOf` for the six valuation kinds and `unknownsBody` for `unknowns`, plus `blockOf` (TL effb19b4 line "CAP-031 reuses computeRead, bodyOf, blockOf").
- `first_seen` is written with `String()` and not through `mdInline`. That is correct: the schema makes it a safe integer (`unknowns.ts` :44), not book text.

## 3. An empty line after every table (each table its own section): ACCEPT
- In GFM, a table ends at an empty line or at the start of another block. A plain label line directly after the last row would be read as one more table row. The plan's "Sections are separated by one empty line" covers this, read as "a table is a section".
- The line rule holds (ADR-0002 rule 4): an empty line holds no value.
- `docs/commands.md` §render already says "Sections are separated by one empty line", and the 7 goldens pin the bytes.
- Not checked: how any real renderer behaves (`UNKNOWN - verify`, as in ADR-0002 rule 4 and the ticket Risks).

## 4. The `weights` body keeps `- No sleeve: <id>` under WEIGHTS_UNAVAILABLE: ACCEPT
- `no_sleeve` is a list of ids, not figures. `compute` reports it whether `weights` is null or not:
  - `computeText` writes `no sleeve:` lines before the weights branch;
  - `figures.ts` :256 builds it from the valued instruments.
- So the block shows nothing `compute` did not report (ticket rule "No weight-based figure"). It matches ADR-0033 decision 2 (b), under which `concentration` keeps its gap ids.
- The ticket lists "the ids in `no_sleeve`" apart from the figures under `weights`.
- Criterion 12 holds: no valued holding gives an empty list, and an item has no `%`.
- Correction to the engineer's note. The list is empty only when nothing is valued. Under WEIGHTS_UNAVAILABLE with valued holdings whose total is not above 0 (for example a zero price or negative cash), the items do appear. This is still correct by the rule above.
- `docs/commands.md` §render already says "and `weights` its `- No sleeve:` items".

## 5. `kindWarnings` passes every unruled compute warning code through: ACCEPT
- At 130b89cd, compute emits only `WEIGHTS_UNAVAILABLE` (figures.ts :313) and `EXCESS_LABELS_UNAVAILABLE` (policy/check.ts :212). So the result equals the TL plan's "coverage and unknowns keep none of compute's own warnings".
- `unknowns` never receives compute warnings: `render()` takes its own branch.
- For a later code, passing it through shows the warning and never hides it. That is the fail-safe direction, the same as ADR-0034 1b's residual.
- Rule for later tickets, recorded here: a ticket that adds a compute warning code rules which kinds the code concerns, under ADR-0033 decision 2 (c), and adds its branch to `kindWarnings`. Until then the code shows on all six valuation kinds.
- No change to the code or the docs now. `docs/commands.md` lists the two ruled codes, and those are all the codes there are.

## 6. c16 determinism timeout 60_000 per kind: ACCEPT
- The CAP-112 rule (criterion 3) gives T = max(4 x alone, 2 x hosted), rounded up to the next 5000, clamped to [10000, 60000].
  - Alone, the largest row (cash-buckets) took 12.4 s. 4 x 12.4 s = 49.6 s, which gives 50000.
  - There is no hosted measurement yet, because the test is new: `UNKNOWN - verify`.
- The TL plan set "Expect 60_000; past 60000 it is a finding". 60000 is at least the measured term and no more than the cap, so I accept it.
- Watch item for the first hosted survey after the owner pushes. CAP-135's median macOS/Ubuntu ratio is 2.89, which puts a hosted row at about 36 s (an estimate, not measured). That is under 60 s, but 2 x hosted would then pass the 60000 cap.
  - If a hosted c16 row is over 30000 ms, that is a CAP-112 finding for the Tech Lead: reduce the matrix work per row, never raise the cap. It is not a change for the engineer now.

Outside this brief, no ruling: engineer item 6 (the trailing-LF rule in `mdFence`) is CAP-026's. Item 7 (the render-heap shapes) is the QE's and the gate's (criterion 15 is lock-blocked).

Board: no move by this role. The ticket stays In Development for the Orchestrator. The lock runs and the T2 gate are queued (queue13).
