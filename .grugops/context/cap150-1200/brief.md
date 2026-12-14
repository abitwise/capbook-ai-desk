# CAP-150: how to reach the 1200 s target (owner decision brief)

Tech Lead, subtask `cap150-1200`, 2026-12-14. Read only: no code was edited, and no heavy file or full suite was run.

Inputs: owner answer 46ae495b (target 1200 s for a full local run); analysis 03b48cc1 (`.grugops/context/cap150-tl/runtime-analysis.md`); plan 92542267; CAP-150, CAP-151 and CAP-152; owner rulings ae6bfbfd and 9ee91abd; AGENTS.md lines 82, 83, 93 and 96; `vitest.config.ts`; vitest 5.1.2 source in `node_modules/vitest/dist/chunks/index.6pLw0FLK.js`; host topology from `/sys` and `free`.

Every time below is an estimate, `UNKNOWN - verify` until a gate run measures it. All times build on the same figures: light 429 s, heavy 1869 s (log time) and about 60 s overhead at batch 47 (2359 s wall). The S1+S2 slice (CAP-151 at about 415 s, CAP-152 at about 93 s) takes heavy to about 1361 s and the full run to about 1850 s.

## Answer in one line

> **"CAP-150: A"** (recommended), or "B", or "D", or "keep one core and accept about 1850 s".

## 1. Facts this brief rests on

1. **The one-core floor is about 1345 s** with every heap child kept (03b48cc1, section 4). So on one core, **no option reaches 1200 s for a full run without taking work out of that run** (B, D) or cutting evidence (S6, not offered).
2. **The CLI `--maxWorkers` overrides the heavy project's `maxWorkers: 2`** in vitest 5.1.2 (read from the source, not run):
   - `PROJECT_CLI_OVERRIDES` (line 6957) lists `maxWorkers`;
   - `resolveProjectEntries` (line 7011) copies every listed CLI option into `cliOverrides` for each project;
   - `TestConfigPlugin` (line 3783) `deepMerge`s them over the project's own `test` config ("CLI options should have the priority").

   So `--maxWorkers=1` makes both projects 1, and `--maxWorkers=2` makes both 2. A per-project split cannot come from the CLI flag.
3. **This explains the `groupOrder` gap** (03b48cc1, section 0.3: heavy ran first at batch 47). In `groupSpecs` (line 6390), a spec with `isolate === true`, `groupOrder === 0` and `maxWorkers === 1` goes into a trailing `sequential` group, which is pushed **after** every ordered group (line 6424). Under `--maxWorkers=1`, the light project lands there, so it runs after heavy. At `maxWorkers` 2 this does not happen, and light runs first, as ADR-0001 gf-arch72 rule (2) says. This goes to the Architect and is not an owner item.
4. **`taskset` cannot scope to the heavy files only.** It pins one process tree, the whole vitest run. Under `taskset -c 0,1`, Node's `os.availableParallelism()` returns 2 (checked), so vitest's default would be `max(2 - 1, 1) = 1` worker for a project with no `maxWorkers` setting.
5. **Host:** 12 cores and 24 threads (Ryzen AI 9 HX 370). CPUs 0 to 3 are the 5.16 GHz cores, and 4 to 11 run at 3.29 GHz. The SMT sibling of CPU 0 is 12, so **CPUs 0 and 1 are two separate fast physical cores**. 29 GiB RAM; 18 GiB was available at the time of reading.
6. **The vitest sequencer runs the longest cached file first** (line 7913). On 2 workers that balances the heavy files well: the longest after S1+S2 is positions-import-heap, about 269 s, against a sum of about 1361 s.

## 2. Options

| | Option | Full local run | Per-ticket gate | New tickets (size, level) | Guard weakened | Owner items | Main risk |
|---|---|---|---|---|---|---|---|
| **A** | **2 fast cores for every full-suite run**: `taskset -c 0,1` and `--maxWorkers=2`. Single-file runs stay on `taskset -c 0` | **about 1000 s** (range 955 to 1115) with S1+S2; about 1080 s with CAP-151 alone; about 1300 s without the slice (a miss) | same as full | **None for code.** An AGENTS.md text edit by the scribe, a flag change in the Orchestrator's gate script, and a BA/PM reword of CAP-150 criterion 1 ("one core") | **No test guard.** It loosens the owner's "machine quiet" ruling: 2 of 24 threads for about 17 min, in place of 1 for about 31 min. Total CPU time is about the same. | (1) a ruling that amends ae6bfbfd and 9ee91abd for full-suite runs; (2) AGENTS.md line 83; (3) AGENTS.md line 93. **No NFR or ADR text, and no E-line.** | Estimates; the RAM peak with two heavy files at once (see section 3) |
| A2 | Variant: `taskset -c 0,1` with **no** `--maxWorkers`. Light gets 1 worker (fact 4) and heavy gets its config 2 | about 1200 s (range 1170 to 1270) | same | As A | As A, on the heavy phase only | As A, plus the text must explain an implicit worker count. On macOS it still needs `--maxWorkers=1` | **About even odds of missing 1200 s.** The worker count is implicit. Not recommended. |
| **B** | **T1/T2 tiers plus S4.** The per-ticket gate runs light plus the NFR-15 command and store files. The 5 calibration files join only when trigger paths change. The batch gate (once, per 46ae495b) is the full run | **about 1715 s: misses 1200 s** | about 1120 s (1255 s without S4, a miss) | (i) tier selector plus a trigger guard test: M, mid, Architect first (F2 = 2 today, the gate form); (ii) S4, positions-import-heap head placed by hand: M, mid, 1 E-line | The per-ticket gate does not prove the P4 calibration unless the trigger fires. The skip guard does not see excluded files. | AGENTS.md line 93 ("No filter in the gate run", R-1/CAP-099) and line 96 ("runs the full suite once"); CAP-123 criteria 1 and 2 ("built at test time through `storeScopedVersion`"); E-line on positions-import-heap | Trigger list completeness. The 1200 s target then holds for the per-ticket gate only, not for the full run |
| C | S3 fixture cache plus S4 (one core) | about 1540 s warm; about 1715 s cold. A gate after the AGENTS.md full reset is cold. Floor 1345 s | same | S3: Architect design, then L, mid or senior; S4 as B | None with a complete cache key | CAP-123 criteria 1 and 2 (for S4) | **Cannot reach 1200 s.** Not a candidate; it is only an add-on to A |
| D | **Calibration off every local run**, to CI (already on every push and PR) plus a scheduled run; with S4 | about 1120 s (1255 s without S4, a miss) | same | (i) local exclusion switch: S, mid; (ii) a CI `schedule:` job in `ci.yml`: S, junior (the owner pushes it), or a local cron (owner item); (iii) S4 as B | **The strongest loss.** No local pre-merge gate ever runs the calibration. A weight change such as CAP-117 is caught only on CI after the owner pushes | AGENTS.md lines 93 and 96; CAP-123 criteria 1 and 2; whether the "Never skipped: it runs on every CI leg" headers and ADR-0001 gf-arch50 (line 129, "a yaml or Node upgrade must re-run") still read true. They do if CI keeps the full `npm test` | A red calibration found after merge |

Not offered: **S6** (fewer calibration shapes). It weakens the gf-arch65/73/75/80 evidence of record (03b48cc1 section 5).

## 3. Option A in detail (recommended)

**Wall time.** It is light/2 plus heavy/2 plus a tail and the overhead:
- light, about 429 s, becomes about 215 to 260 s;
- heavy, about 1361 s, becomes about 680 to 780 s;
- overhead about 60 s.

That gives **about 955 to 1100 s, point estimate about 1000 s**. A pessimistic 1.7x speedup on both phases still gives about 1115 s. It needs **CAP-151 at least**: without the slice it is about 1300 s. CAP-152 adds about 50 s of margin.

**Owner items: exact text proposals.** The scribe applies them after the owner's ruling; the owner signs.

- **Ruling** (new owner-decisions note, amending ae6bfbfd and 9ee91abd). Proposed: "Local full-suite runs: two fast cores, `taskset -c 0,1` and `--maxWorkers=2`. Single-file runs stay `taskset -c 0`."

- **AGENTS.md line 83**, now "every full-suite run passes `--maxWorkers=1`. On Linux, every vitest run, full-suite or single-file, also runs under `taskset -c 0`". It becomes:

  > on a local host, every full-suite run passes `--maxWorkers=2`, and on Linux runs under `taskset -c 0,1`: two physical cores (here the 5.16 GHz cores 0 and 1, not SMT siblings) for the whole process tree, including the child processes the tests spawn. Every single-file vitest run stays under `taskset -c 0` with one worker. … e.g. `taskset -c 0,1 timeout -s KILL 5400 node … run --maxWorkers=2 …` and `taskset -c 0,1 npm test -- --maxWorkers=2`. … Expect about 16 to 19 minutes per run.

  The rulings cited become "ae6bfbfd and 9ee91abd, amended <date>, note <id>". The 5400 s kill bound, the suite lock and "CI and `vitest.config.ts` keep their parallelism" stay. On macOS, `--maxWorkers=2` is the cap.

- **AGENTS.md line 93.** "kill bound 5400 s and one worker, owner ruling 2026-12-09, note ae6bfbfd" becomes "kill bound 5400 s and two workers on two cores, owner rulings ae6bfbfd and <id>". `run --maxWorkers=1` becomes `run --maxWorkers=2`, with the gate run prefixed by `taskset -c 0,1` as line 83 says.

- **Line 96, NFR-15, ADR-0001 and test files:** no change. ADR-0001 gf-arch72 rule (2), heavy last and at most 2 at once, becomes true locally for the first time (fact 3). gf-arch72 itself was measured with heavy files running 2 at once.

**Follow-on work (no engineer ticket).**
- The Orchestrator changes the full-run flags in its gate script.
- BA/PM rewords CAP-150's title and criterion 1. "One core" becomes "the AGENTS.md local full-suite form". CAP-151 and CAP-152 are unchanged: their per-file measurements stay single-file on `taskset -c 0`, so base and candidate stay comparable.
- The first gate on a tree with CAP-151 records the wall time against 1200 s. That run is CAP-150's criterion 1.

**Risks.**
- **RAM.** Two heavy files at once can hold two 4096 MiB builder children plus 1536 MiB children. The worst case is roughly 12 GiB, against 18 GiB available. CI's `ubuntu-latest` (16 GiB) already runs heavy at 2 at once under `vitest.config.ts`. `UNKNOWN - verify`: the summed maxRSS from the first run's log.
- **Kill timers.** Both CPUs are 5.16 GHz, the same speed as CPU 0, so no child gets slower per core. Do not pick CPUs 4 to 11.
- **Light flakiness at 2 workers.** Low: CI runs far more workers and is green.
- **The CAP-112 "under-load maxima" note in ae6bfbfd.** Local maxima become 2-worker; the hosted maxima still carry the load term.
- **Reversible:** it is one text line.

**What it lets CAP-150 close.** Under A, S3, S4, the tiers and the light wins are no longer needed for the target. The owner can rule them out (or leave S3 and S4 as Backlog ideas), and CAP-150 closes when CAP-151 and CAP-152 are Done.

## 4. Is a light-project win needed?

- **Under A: no.** The margin is about 100 to 250 s.
- **Under A2, B or D: yes, but not enough alone.** The QE-level light wins save about 20 to 25 s (03b48cc1 section 3). B and D also need S4 (about 135 s) to get under 1200 s. Light wins plus the 23 s the plan dropped still leave about 1207 s.
- Either way, the light wins can be an optional QE ticket, off the critical path.

## 5. Recommendation: A

1. **It is the only option that meets the target as the owner wrote it**, "a full local suite run". B meets it only for a per-ticket subset, and the batch full run stays at about 1715 s. C cannot reach it (floor 1345 s). D meets it only by never running the calibration locally.
2. **No guard is weakened.** NFR-15, the gf-arch72 harness, the P4 calibration and the gate form ("No filter", one full run, N = 0) are all unchanged. A even restores the ADR's light-first order.
3. **It is the cheapest.** There is no code ticket, no E-line and no NFR or ADR text: three owner-signed text items, against two M tickets plus CAP-123 text for B or D.
4. **It answers the owner's own reason for one core** (heat and noise) as well as any two-core form can. It uses two physical cores of twelve, at the same total CPU time, for half as long.
5. **Margin and reversibility:** about 1000 s against 1200 s, and one line to undo.

**If the owner keeps one core:** 1200 s is not reachable for a full run. The best alternative is **B** (per-ticket gate about 1120 s, batch about 1715 s). Choosing it means accepting that the 1200 s target applies to the per-ticket gate only.
