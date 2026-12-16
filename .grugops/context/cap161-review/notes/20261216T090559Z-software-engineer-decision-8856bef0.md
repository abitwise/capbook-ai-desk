---
id: 20261216T090559Z-software-engineer-decision-8856bef0
kind: decision
by: software-engineer
at: 2026-12-16T09:05:59.643Z
verified_by: 
confidence: high
refs:
  - CAP-161
  - 79fa598d
supersedes: 
seal: sha256:8f5213b97cea96aa48ab32d2ae5f979b24f815133244c4df3e96ad8a1320fd86
---

Review: pass

Commit: 79fa598d33b19747d99a7806cf8814f4ed923bbd

Agent code review of CAP-161, `git diff f2630311..79fa598d` (4 commits, 7 files), by a context that did not write it. By reading only: no test was run and no suite lock taken. Timings below are the engineer's (note ec44362a).

**Changes asked for:** none.

**Checked**
- **Config.** `vitest.config.ts:92` sets `testTimeout: 15_000` inside the `light` project's `test`. `heavy` has `extends: false` and the root sets no timeout, so it reaches `light` only. The engineer's planted hang ended at 15016 ms, so the value takes effect.
- **Structural test.** `test/build/light-timeout.test.ts` finds each project by name in the real config. Removing, changing or moving the `light` value turns it red, and so does adding the key to `heavy`. `heavy-files.test.ts:72` and `:77` already pin `extends`. No test script, workflow or test file sets `testTimeout` another way.
- **Pins.** All 9 are the per-test timeout argument at today's 5000 ms. No body or assertion changed. They land (e50ed50f) before the default (afc20926).
- **Missed pins.** I searched test comments and titles for time, linear-cost and hang words, and tickets and ADRs for "default test timeout". I found no further speed check that relies on the default. The FIFO tests I opened (`out-of-band-write`, the `runDoctor` helper) are bounded by a 10 s child kill. QE's independent search still stands (R-161-3).
- **Other checklist items.** No test is removed or skipped, `.grugops/test-skips.md` is untouched, and there is no product code, secret or unrelated refactor.

**ADR-0001 line 143**
- Sentences 1 and 2 (the default, `heavy`, the 7500 ms threshold) are accurate and are scope item 4.
- Sentences 3 and 4 go beyond the text of scope item 4 and were not put to the owner in 48e9ee2a. They come from plan task T4 (31308bd5). I do not ask for their removal, because they loosen nothing:
  - "A declared `5_000` marks a speed check, so raising it loosens an assertion" applies the ruling already on line 138. It is true of the tree: the pins are the only tests that declare 5000 ms, and the older `timeout: 5_000` options are child kill timers. Effect to know: raising a pin is then a weakened assertion, which AGENTS.md sends to the owner, even if the survey rule would size it higher.
  - "The default test timeout" meaning 5000 ms keeps the bound that CAP-057 criterion 1, CAP-017 criterion 17 and ADR-0026 line 865 had when accepted. Without it they would silently move to 15 s.
- The Orchestrator should name both sentences to the owner in the acceptance list, as additions to scope item 4.

**Remarks, LOW, not blocking**
1. `test/build/light-timeout.test.ts:3-4`: "since heavy does not extend the root" is not the reason `heavy` stays at 5000 ms. The root sets no timeout, so `heavy` would stay there either way. If the file is edited again, delete that clause.
2. ADR-0001 line 143 is tagged `gf-arch72`, the Architect context of the older ruling, which did not write this line. "(CAP-161, 2026-12-16)" would be exact.

The other comments are true and useful. The `csv-linear-qe.test.ts:8` header fix is correct: without it the header would be false.

**Not covered:** criterion 5's wording against the header fix and criterion 6's hosted run are with the owner. The full gate has not run on this commit. A new commit needs a new review note.
