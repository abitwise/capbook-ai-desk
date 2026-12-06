---
id: 20261130T220556Z-software-engineer-decision-19651f6d
kind: decision
by: software-engineer
at: 2026-11-30T22:05:56.022Z
verified_by: 
confidence: high
refs:
  - CAP-108
supersedes: 
seal: sha256:eeaf811f2776be3103dd8fb0c3c638daf38b6ab412ca257dd00bfce50335b1c2
---

CAP-108 E-1 (fast track, subtask cap-108-e1), software-engineer mid. Branch grugops/ticket-to-pr-CAP-108, base 569920f, head 5eb5ae0 (one commit; owner signed E-1 in advance: note 20261130T213730Z-orchestrator-decision-dddb2ed5).

## Change (criterion 4, E-1)
- test/cli/doctor.test.ts:920 at 569920f, the it() of "an unsorted list, a duplicate path, a listed .capdesk/lock and a lone surrogate escape each give INSTALL_DRIFT naming install.json only".
- Old: `it("...", () => {` (no timeout, 5000 ms default). New: `it("...", { timeout: 10_000 }, () => {`, in the form approval-qe.test.ts:159 and config-bounds.test.ts:119 use (options object, second argument).
- Prettier re-indents the call and its body (the title makes the one-line form too long); `git diff -w 569920f` is 6 added and 2 removed lines: the `it(` split, the options argument, and the closing `},\n );`. No expect, literal, list, loop, title or count moves. Only test/cli/doctor.test.ts changes; src, vitest.config.ts, package.json, .github untouched.

## Sizing (criterion 3): T = 10_000
- Alone, 5 runs (`vitest run test/cli/doctor.test.ts -t 'an unsorted list, a duplicate path' --testTimeout=60000`), host load 4.26 to 4.40 at start/end of every run (other sessions' suites were running, so just above the < 4 bar; not lower at the time): 1521, 1385, 1442, 1512, 1561 ms. Max 1561, so 4 x = 6244.
- Under load, 3 runs: 24 bounded CPU burners (`timeout 150 node -e 'for(;;){}'`; 150 not 120 because the 1-min load average needs about 100 s to reach 20 from idle), lock held, no other vitest or heavy node child at the start (host idle, load 1.5 before the burn), --testTimeout=60000. Load at run start/end: 20.04/21.49, 21.49/21.85, 21.85/22.26. Durations 3521, 3618, 3188 ms. Max 3618, so 2 x = 7236.
- max(6244, 7236) = 7236, rounded up to a multiple of 5000 = 10000, inside [10000, 60000]. T = 10_000.
- Caveat for the survey/Tech Lead: the burn ran this one file only. The recorded full-suite failures (>5000 ms at load 12 to 30, 8 heavy workers beside it) are heavier contention than this burn; its duration in that case is not burn-measured (UNKNOWN - verify). In the gate-form run below, at load 8 to 12, it took 2905 ms. If a 10 s timeout still trips in a loaded full suite, that is evidence for the survey (CAP-108 criteria 2 and 6), not a reason to raise it here.

## Hang check (criterion 7, scratch only, not committed, reverted)
With the body prefixed by `await new Promise(() => {})`, run alone: `TestTimeoutError: Test timed out in 10000ms.` The file reported 10015 ms; the process wall time was 11.2 s. So a hang fails at T + about 1 s. The edit was reverted (`git status` clean).

## Gate on head 5eb5ae0 (AGENTS.md CAP-099 form, no burn, lock held, load 8.0 start / 11.6 end)
- npm ci ok; `npm run lint` clean; `npm run typecheck` clean; `npm run build` ok; `node scripts/check-licences.mjs` ok.
- Gate test run (timeout 900 form): exit 0; 248 files, 7621 tests, 7621 passed, 0 failed, 0 skipped, 0 todo; N = 0, no guard line; `skip-integrity.js .grugops/test-skips.md --skip-count 0`: "No findings.", exit 0.
- `npm test` alone: exit 0, 248 files, 7621/7621.
- Test count vs base: the diff adds and removes no test (41 `it(` in doctor.test.ts at 569920f and at head; `vitest list` shows 41 tests). A separate full run on the bare base was not done (UNKNOWN - verify; the diff is test-neutral). The base's recorded full count is not in this note.

## Housekeeping
Lock /tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock taken for the burn and again for the gate, released both times (EXIT trap; dir absent). All burners ended; no vitest or burner process of mine runs. Never pushed, main untouched.

Not checked: full-suite behaviour of the 10 s timeout under a load of 20+ with heavy workers (survey and criterion 6 cover it); a full gate run on the bare base for the count (diff is test-neutral); alone runs were at load 4.3, just above the 4 bar. Other tests of the same shape (survey) are out of scope here.
