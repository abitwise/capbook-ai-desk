---
id: 20261206T112133Z-software-engineer-observation-1b335046
kind: observation
by: software-engineer
at: 2026-12-06T11:21:33.204Z
verified_by: 
confidence: UNKNOWN - verify
refs:
  - CAP-022
supersedes: 
seal: sha256:e57fb133ac29570463fbf0d2152dcbff7237284553b99c9351ca004d01155e40
---

Software Engineer (senior), subtask cap-022-dev, 2026-12-06. CAP-022 candidate (artifact pointer, recorded as observation on a scripted host).
Branch grugops/ticket-to-pr-CAP-022, worktree /tmp/capdesk-cap022, base local main 43bc461, candidate SHA 641a23b. Not pushed; no PR opened.
Commits: 52f3c4f T1 num/date helpers; 84fd011 T2 WEIGHTS_UNAVAILABLE and the d11 excess message; d44b3a8 T3 prices listing, latest fold, buildSelection; 8c61e54 T4 pure figures; f9ed425 T5 capdesk compute, text mode, docs; c2e664b T6 goldens, breach-type fixtures, 24-run matrix; 641a23b T7 heavy child.
New source: src/core/compute/figures.ts, src/core/compute/command.ts, src/core/prices/selection.ts. Changed source: src/core/model/num.ts, src/core/model/date.ts, src/core/prices/file.ts, src/core/codes.ts, src/core/policy/check.ts, src/cli/commands.ts, docs/commands.md, vitest.config.ts (HEAVY_TEST_FILES gains test/cli/compute-heap.test.ts).
New tests: test/core/compute/figures.test.ts, test/core/prices/selection.test.ts, test/cli/compute.test.ts, test/cli/compute-golden.test.ts, test/cli/compute-heap.test.ts, test/helpers/compute-book.ts, test/fixtures/compute/{example.golden.json,example.golden.txt,cash-sleeve.golden.json,no-cash-sleeve.golden.json}; appended cases in num, date and prices/file tests.
Example book smoke matches examples/book/README.md: value 200551.67; sleeves 56.34/13.46/24.54/5.66; one breach, drift_rel on equity-em.
Criterion 18 heavy child (recorded, never asserted): exit 0, maxRSS 1574 MiB, run wall 27827 ms, 37981036 bytes stdout; 258835 cash rows, 185032 sleeves (6291450 bytes), 105240 master rows, 201366 rates, heap limit 1536 MiB. maxRSS includes non-heap memory; no heap abort.
RISK for Tech Lead and owner (criterion 26): at 43bc461 policy set (apply and dry run) never emits EXCESS_LABELS_UNAVAILABLE, although docs/commands.md says it does. Not changed here (outside the plan). The message test covers policy validate and compute only, so "policy set alike" is only partly verified. A small fix in setPolicy is an option for a later ticket or an owner-approved addition.
RISK, merge order: CAP-017 edits test/core/codes.test.ts and test/cli/book.test.ts in parallel; whichever merges second re-declares its E-1/E-4 lines on rebase.
