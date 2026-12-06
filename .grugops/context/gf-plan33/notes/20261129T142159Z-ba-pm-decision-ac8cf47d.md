---
id: 20261129T142159Z-ba-pm-decision-ac8cf47d
kind: decision
by: ba-pm
at: 2026-11-29T14:21:59.856Z
verified_by: 
confidence: high
refs:
  - CAP-065
  - CAP-007
  - ADR-0007
supersedes: 
seal: sha256:a3a2234ca82cd75152589d3d6fc372fcc7d5f8d3a38c9e44548073c0fd37a8b3
---

gf-plan33, BA/PM, 2026-11-29: CAP-065 amended per gf-arch36 and taken to the Definition of Ready; CAP-007 criterion 2 amended. Inputs: owner note 20261129T141506Z-orchestrator-decision-06e86e8b item 3 (yes to gf-arch31 option (b) and gf-arch33 together); Architect note 20261129T141721Z-architect-design-decision-1037332d (context gf-arch36), whose quoted edits I applied word for word. Edited only memory-bank/plans/tickets/CAP-065.md and memory-bank/plans/tickets/CAP-007.md. Old text is struck with ~~ ~~ and kept visible. No board, queue, ADR or code edit; no commit.

## CAP-065 changes
- Sources and "Waits for the owner" (renamed "Owner answers (given 2026-11-29)"): the S1 bullet is replaced with the gf-arch33 bullet, with "owner-approved 2026-11-29" in place of "proposal; the owner answers it together with gf-arch31 (b)". The stale "owner has not approved" and "if the owner says no" sentences are struck, including the trigger-2 fallback and the re-ask clause under the hard-prerequisite rule.
- Scope: the S1 bullet is replaced with the gf-arch33 bullet (stack split at LF, each part `  stack: <part>` value-escaped after every other stderr line; the `--json` fallback line `  error: result could not be serialised: <value-escaped message>`). docs/commands.md line 33 "The stack goes to stderr." becomes "The stack goes to stderr after the problem line, one `  stack: ` line per stack line."; line 45 "A stack trace goes through this pass only." becomes "Every stderr line starts with fixed text (`capdesk:` or two spaces and a label)." Both lines checked at a2211f7 and at local main 63dfea3.
- Criterion 5: the "three fix directions" sentence is struck, and a bullet is added: line 1 is `capdesk: INTERNAL_ERROR: `, every later line starts with `  stack: `. Criterion 6: bullet added, every stderr line starts with `  stack: `. Criterion 7: the last bullet is replaced with the three gf-arch36 bullets. Criterion 8: the test-pin example is now `/\n {4}at /` -> `/\n  stack: {5}at /` (test/cli/escape.test.ts line 130, checked at a2211f7). New criterion 9: every stderr line matches `^(capdesk: [A-Z_]+: |  [a-z]+: )`, plus the data-getter fallback probe, with its UNKNOWN - verify on canonicalJson wrapping.
- Dependencies: both owner answers are marked Met; CAP-007 is on local main 63dfea3 (batch 5). Criteria 1 to 4 (G3) are unchanged.
- Size stays S. Priority P2 -> P1 (front matter and Size and priority).

## CAP-007 criterion 2
The text-mode half now reads: after the problem line and its hint line, `  entry: a.csv` then `  entry: notes.txt` (two leading spaces; ADR-0007 gf-arch21, gf-arch31), and no stderr line other than the problem line starts with `capdesk:`. Byte effect: stderr tail `a.csv\nnotes.txt\n` -> `  entry: a.csv\n  entry: notes.txt\n`. The `--json` half is unchanged. It is marked "Amended 2026-11-29, gf-plan33; carried by CAP-065". It is not a change to CAP-007's accepted scope: the owner accepted a2211f7 with the struck text, and CAP-065 delivers the change and updates the test expectation. Board notes bullet added; no column change.

## Definition of Ready, CAP-065: READY
problem, scope, INVEST, 9 measurable Given/When/Then criteria, known dependencies (both met), NFR targets (0 forged lines, exactly 1 `capdesk:` line or 0 with --json, every stderr line matching the fixed-prefix regex, --json stdout byte-identical), test notes, size S, priority P1, no major blocker. Not blockers: criterion 9's UNKNOWN - verify (the fallback probe is already written into the criterion); and criterion 8 checks only the entry doc sentence, not the two stack doc sentences in Scope (the QE checks those against Scope).

## Column and priority
Recommended column: Ready (Analysis can be skipped). The board at 5305e42 shows Ready 7/8, after CAP-066 moved to Ready for Dev, so one slot is free. CAP-065 should take it ahead of CAP-069, which is P2 and also waits for CAP-068 and CAP-015. If Ready is full at the time of the move, CAP-065 stays in Backlog and takes the next free slot. Priority P1: it is a hard prerequisite of CAP-017 (P1, named in trigger 2) and of cutting the M0 release (trigger 1), and with the owner answers in, nothing else holds it back. The risk stays LOW. I did not move the board row; the Orchestrator moves it.
