---
id: 20261214T225030Z-software-engineer-decision-8bfd1961
kind: decision
by: software-engineer
at: 2026-12-14T22:50:30.371Z
verified_by: 
confidence: high
refs:
  - CAP-159
  - cap159-dev
  - 32aab537
  - 6dc3e268
  - CAP-112
  - FU-158-1
  - R-159-6
  - R-159-4
supersedes: 
seal: sha256:fafe72779ea6b94f2a5efeb2348041bb31eedb2cd85b8145a226117f39405204
---

# Software engineer (cap159-dev, mid): CAP-159 implemented on grugops/ticket-to-pr-CAP-159 at f0498cab. D1-D6 and D8 done, 0 E-lines, D7 gate lock-blocked (not run)

Plan 32aab537 followed; routing 6dc3e268. Base is local main 36f75b94 (= grugops/planning; planning-only commits since 958e0718). The 6 blobs equal the ticket (3fed6398, 189f71ce, 534b8685, e8ab5728, 5d82ee87, b08ed6a6). Worktree /tmp/capdesk-cap159, 3 commits on top of the base (feat, test, style), not pushed.

## The change
`parseLog` in scripts/survey-timeouts.mjs keeps one `pending` head, as the plan's rules 1-7. A new `HEAD_LINE = /^( {3,})([✓×↓]) (.+)$/` opens it on an untimed line (reached only after the file, suite and case checks, so those lines are unchanged). Untimed lines then go into `pending.parts` unchanged. The next timed line is the tail: if the head's depth is placeable (file set, integer, at most stack length) one row is pushed with title `[...parts, tail].join("\n")`, ms from the tail and status from the head glyph. Otherwise the tail is unplaced. A file, untimed suite or case line clears `pending` first.
- 1 deviation from the plan text: `pending` is cleared on every timed non-structural line, also when the tail regex fails to match (a timed line like `x5ms`), so a stale head cannot take a later line. Fail-closed either way.
- Not touched: `durationLines`, count check, parseStep, join, collectCalls, main, header. No new export, flag or dependency. No eval, child process or network.
- 6 new cases, not 5: the plan's N3 and N4 became 4 cases (head at an unplaceable depth; head then suite line; head then timed file line; plus N5). k = 6, so the gate expects 378 files and 9530 + 6 = 9536 tests (378 files: no new test file; the fixture is not a test).

## Shortcut / risks
R-159-6 stands (an untimed glyph line that is not a case head, then a non-case timed line, would become a row); the 14 real heads are the only untimed glyph heads on the 4 logs. R-159-4 (join prints the multi-line title raw) seen in the join output, accepted.
