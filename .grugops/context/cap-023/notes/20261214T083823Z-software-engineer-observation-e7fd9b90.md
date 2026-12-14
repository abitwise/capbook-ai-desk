---
id: 20261214T083823Z-software-engineer-observation-e7fd9b90
kind: observation
by: software-engineer
at: 2026-12-14T08:38:23.674Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - cap023-dev3
  - R-023-1
  - NFR-15
  - commit:baa7e488
  - 20261214T083343Z-orchestrator-decision-a4a4080a
  - 20261214T081838Z-security-nfr-decision-bc401e1a
  - 20261214T081855Z-security-nfr-observation-c20789d1
  - 20261214T082130Z-orchestrator-decision-3801b52d
  - 20261214T012443Z-software-engineer-observation-f48355af
supersedes: 
seal: sha256:df2ed2b70ee729f0b8461e85a5fb6e35aa4756232c739802908908d1e6f93f15
---

# Software Engineer: R-023-1 probe built (cap023-dev3); not run at full size

Subtask cap023-dev3, routing a4a4080a (condition 3801b52d; book from Security bc401e1a / c20789d1). Built 2026-12-14 (UTC). No product change, no committed-test change, no suite lock taken, no full-size run, nothing pushed, main untouched.

## Where
- Probe (outside the repo): /tmp/claude-1000/s/316987055407/scratchpad/cap023-probe/
  - `probe.mjs`: a plain Node copy of test/cli/compute-concentration-heap.test.ts at baa7e488 (no vitest). It has the same builder and child, with Security's book.
  - `run.sh`: the one command.
  - `wt/`: a detached worktree at baa7e488, with node_modules symlinked to /tmp/capdesk-cap023/node_modules and `npm run build` at exit 0. The probe imports `wt/dist` only.
- Remove it afterwards with `git worktree remove --force <dir>/wt` from the main checkout.

## Book (Security's spec)
- **Positions:** the CAP-022 criterion 18 cash-row version at its parse-work bound, plus one position row `{account a, instrument A, quantity 1, cost_basis 1, EUR}`. The cash-row count is re-fitted with that row included, so it is within PARSE_WORK_MAX and n+1 goes over.
- **Policy:** the policy-heap shape at 6291456 bytes, base EUR, sleeves s0000..
- **instruments.yaml:** ONE entry A (etf, EUR, sleeve s0000) whose sector map has the most names within both PARSE_WORK_MAX and VERSION_FILE_MAX_BYTES.
  - Names are `n` plus 4 base-36 characters, in code-unit order. `n0000` is at 1 and the rest are at 0.
  - The file is written through dist stringifyBook. The fit is a gallop then bisect, recorded as `sectorNames`, work, bytes and next.
  - Measured: about 159 work and 17 bytes per name, so the map is work-bound at about 906k names and about 15.4 MB. This matches Security's estimate.
- **Prices:** the W1 rates-only file on 2026-11-27 (201366 rates), plus `prices/2026-11-26.yaml` with A's close of 1 EUR. All files are recorded in the ledger as "test record".

## Children
- `compute --book <b> --as-of 2026-11-27 --json`, through dist `run()`, under `node --max-old-space-size=1536` and then `=1280`. Each child runs under `/usr/bin/time -v`, so maxRSS and wall time are captured even when the child aborts on the heap.
- When GNU time reports a signal, the probe reads that before "Exit status: 0". SIGABRT is shown with the `FATAL ERROR` line.
- The kill timer is 1200 s per child. The outer bound is 3600 s.
- Each child line also carries the in-process run code, the resourceUsage maxRSS, stdout bytes, and the number of sector, country and currency names, warnings and errors.
- Nothing is asserted. The probe exits 0 whatever the children do, and 2 only if the book cannot be built.

## Command (Orchestrator, after batch 47)
`bash /tmp/claude-1000/s/316987055407/scratchpad/cap023-probe/run.sh`
- It takes the suite lock itself (mkdir, owner file, EXIT trap). If the lock is held it prints the owner and exits 3, with no wait.
- It runs the probe under `taskset -c 0` and prints one `R-023-1 heap=<H>MiB exit=<..> maxRSS=<..>MiB wall=<..>s run={..}` line per child, plus the log path. The log has the book sizes.
- Exit codes: 0 ran; 2 setup or build failed; 3 lock held; 137 the outer bound fired.

## Expected full-size runtime: about 6 to 10 minutes. UNKNOWN - verify; not measured at full size.
- Builder, about 3 to 5 min:
  - one sector-map fit check costs about 2.1 s per 100k names on one core (measured at 100k), so about 17 to 20 s at 906k, times about 6 to 8 checks;
  - plus the criterion 18 positions, policy and prices builders.
- Children: about 32 to 36 s each at baseline (f48355af), plus the 906k-name output (Security scaled about 2 s per 100k names), so about 1 to 2 min each. The 1280 child may run longer under GC pressure.

## Smoke test (small scale; every bound divided by 1000; taskset -c 0; not a heavy run)
- Book: 253 cash rows plus 1 instrument row, 174 sleeves, and 899 sector names. The master is at work 144140 of 144179, and the next entry goes over. Built in 2 s.
- Both children exit 0, run code 0. maxRSS 104 to 107 MiB, wall 0.7 to 0.8 s. Concentration is not null, `sectorNames` is 899, and there are no warnings or errors. So A is held, valued from the earlier close, and its map fans out.
- Abort path: a child at `--heaps 4` reports `exit=signal 6 (SIGABRT, heap abort?)`, maxRSS 41 MiB and the FATAL line, and the probe still exits 0.
- run.sh logic, tested on a sed copy whose lock path was redirected into the scratch dir (the real lock was never touched):
  - free lock: two child lines, rc 0, and the lock removed by the trap;
  - pre-held lock: exit 3 with the owner printed, and the other lock left intact.

## Reading the result (from 3801b52d / c20789d1)
- 1536 aborts: an NFR-15 finding for the Architect.
- Only 1280 aborts: an owner item on the headroom band.
- Never a test edit.
