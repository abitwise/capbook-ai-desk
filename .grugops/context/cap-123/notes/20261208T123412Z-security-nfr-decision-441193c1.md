---
id: 20261208T123412Z-security-nfr-decision-441193c1
kind: decision
by: security-nfr
at: 2026-12-08T12:34:12.298Z
verified_by: 
confidence: high
refs:
  - CAP-123
  - F-074-1
  - R-074-1
  - NFR-15
  - c4062267
  - R-123-1
  - R-123-2
  - ASVS-V5.2.1
supersedes: 
seal: sha256:873361a9c420efdc5a01e16aec6ce05aef81818a34d20237ba167415a6b6e081
---

Security/NFR review of CAP-123, task cap-123-sec, 2026-12-08. Candidate bda7fcb34497a26cb17fbf1fb9a4ba687a7b6b6e on grugops/ticket-to-pr-CAP-123 (/tmp/capdesk-cap123, left clean, HEAD unchanged), base local main 74731f71 (code tip 63f6f409). Node v26.12.1, Linux. Config: lean, ASVS L1, block_on high, compliance_regime [].
Inputs: ticket CAP-123 (criteria 1 and 2, Hold condition); Tech Lead 7adc1655; engineer 851c9f20; QE c4062267; my earlier notes 800cafb8 (cap-074; R-074-1, F-074-1) and d3275519 (cap-017, section 3); Orchestrator 23544e43 and d1e57964; NFR-15; .github/workflows (ci); hosted CI run history (gh).
I did not re-run the full gate. The gate evidence (8772/8772, N = 0, lint, typecheck, build, licences) is the engineer's and QE's.

## Result: PASS_WITH_RISKS
No required fix. No finding. Nothing is high, so nothing blocks under block_on: high.
- F-074-1 (MEDIUM, forward from CAP-074): CLOSED, by line review plus this ticket's evidence plus my bisection below.
- R-074-1 (LOW, accepted 23544e43): its acceptance condition is MET by criterion 2. The risk stays accepted, with a better measured margin.
- G1: rated LOW, as R-123-1. A follow-up is optional (P3), see below.
- New: R-123-2, MEDIUM, CI availability. The hosted macOS leg is projected to run close to its 45-minute job timeout. The owner should hear this before the next push of main. It does not block CAP-123.
- CAP-017 may leave In UAT once CAP-123 is on local main (see the last section).

## 1. Diff and surface
- `git diff 74731f71 bda7fcb3`: exactly test/cli/positions-import-heap.test.ts (new) and the O-11 line in vitest.config.ts. No src change (`git diff --quiet 74731f71 HEAD -- src`).
- Test hygiene:
  - synthetic data only (NFR-08);
  - children run through spawnSync with an argv array and no shell;
  - every child has a SIGKILL timer (120 s; builder 600 s);
  - the temp books are removed by the helpers' tempDir cleanup (test/helpers/book.ts:29-38);
  - no secrets, no network.
- No new runtime exposure. ASVS L1 V5.2.1 (process files of a size the app can handle without DoS) gains durable evidence on the import path: the 1 MiB input against a book at its bounds refuses or stores without a heap abort.

## 2. Criterion 2 as NFR-15 evidence at the limit, and the R-074-1 condition: MET
The R-074-1 condition (23544e43) asks for four things:
- a dense cash-only head and an accepted near-cap version, in a 1536 MiB child;
- the accepted and the refused store;
- maxRSS recorded;
- child timeouts that allow 30 to 65 s of child work.

The file meets each one:
- Head: 241258 distinct cash rows, one-character accounts, AAA..ZZZ, amount "1", 14235172 bytes, count 134388234. It is built through storeScopedVersion and is the largest head for which (a) still fits.
- (a): 15272256 bytes, count 144178656, which is PARSE_WORK_MAX - 544. That is the largest version the writer accepts.
- (b): (a) plus one row, count 144179213, over the budget. The parent asserts both with the core's counter.
- Master: 205676 canonical minimal entries, 13780292 bytes, count 144178891 (at most the budget, and one more entry is over it). It is in CAP-011's writer form, ledgered with recordHandEdit, so the apply's scan accepts it.
- Children: the dry run and apply of (b), and the apply of (a), each run in a `--max-old-space-size=1536` child. Each asserts signal null and status 0, which is stricter than "not 134". maxRSS and wall time are recorded, not asserted. KILL_MS is 120 s, against 25 to 33 s measured.
- These are the post-P4 sizes NFR-15 names ("the largest size its writer accepts").

Criterion 1's byte and P4 cases pin VERSION_TOO_LARGE on the CLI with NFR-10 byte identity. That agrees with QE's kill checks.

My margin numbers come from a heap-limit bisection. Method:
- a scratch copy of the candidate, at /tmp/claude-1000/s/303344377090/scratchpad/cap123-sec/sec-probe.test.ts;
- the same builder, master and children as the test, with the limit varied;
- each apply runs on a fresh `cp -a` copy of the book;
- load: CAP-129 QE's full gate ran concurrently, load average 5 to 31.
Results (same fixture sizes as above; builder 189 s):

| Run | 1536 | 1408 | 1344 | 1280 | 1216 | 1152 |
|---|---|---|---|---|---|---|
| (a) apply, real code | ok, maxRSS 1509 | ok, 1494 | ok, 1405 | ok, 1394 | ok, 1355 | SIGABRT (heap OOM) |
| (a) apply, master kept live (`globalThis.__secKept = master` after readMaster, as QE P6) | ok, 1498 | ok, 1482 | ok, 1471 | ok, 1393 | ok, 1376 | not run |
| (b) dry run, real code | - | - | - | refused, 1371 | refused, 1318 | refused, 1320 |
| (b) dry run, master kept | - | - | - | refused, 1393 | refused, 1317 | - |

Wall times: 29 to 33 s per (a) apply and 20 to 26 s per (b) dry run.

Retained size of readMaster's result for this master (child with --expose-gc, heapUsed after gc): 27 MiB for 205676 entries.

Readings:
- **Real heap margin:** the accepted store's peak live heap is between 1152 and 1216 MiB. That is 20.8 to 25 per cent headroom under 1536, wider than R-074-1's 12.5 to 16.7 per cent (that was the pre-P4 16592790-byte head).
- **maxRSS:** the 1494 to 1521 MiB maxRSS is not heap pressure. With a larger limit, V8 lets the heap and young generation grow lazily, and RSS adds code, Buffers and GC slack. Under a 1216 MiB limit the same run completes at 1355 MiB maxRSS. So maxRSS near 1536 is not a flakiness signal.
- **Refused path:** its peak is lower (it completes at 1152).

## 3. F-074-1: CLOSED
The ask (800cafb8, routed by 23544e43) had three parts:
1. measure the accepted and the refused store at 1536 MiB with a dense head: done, section 2;
2. with the master at its bound: done, ledgered, in the writer shape;
3. drop the master reference before the store: done in code, confirmed by review at the candidate (src identical to 63f6f409):
   - import.ts:335 `const master = readMaster(root);` and :345 `resolveRows(held, master.entries)`: master, resolved and entryOf are checkRows locals, and no escaping closure captures them;
   - :439 returns only {bytes, positions, cash, warnings}, where positions carry entry.id strings. d3275519 showed that the ids do not pin the master text;
   - planImport :466 checkRows returns before :472 planScoped, which reads the head at store.ts :77/:81/:87;
   - `git grep readMaster`: no other call on the import or store path.

F-074-1's premise ("a master live during the store would likely break NFR-15") is not borne out for the writer-shape master:
- its retained form costs 27 MiB;
- a kept master still completes at 1216 MiB.

d3275519's negative control was a different master shape: 56000 fatter entries, 16105780 bytes. There a kept master did abort at 1280 and 1344. So the retention cost depends on the shape, and the code's drop is what keeps it out of the store peak.

## 4. G1 (the 1536 MiB child is not a master-retention detector): LOW, recorded as R-123-1
- **What it means:** regression protection for the drop rests on review, not on this test. The test asserts the NFR-15 outcome (no abort at 1536), which is what NFR-15 requires.
- **Why LOW:**
  - The real code is correct today (section 3).
  - A retention in the writer shape costs about 27 MiB against more than 300 MiB of real headroom.
  - The worst outcome of a retention that did break the limit is an availability-only heap abort with the book byte-identical (NFR-10; R-074-1 impact).
  - The file would catch any retention large enough to abort at 1536 (engineer M3c, SIGABRT).
- **Why a heap-limit detector does not work:** a lower-limit child would not detect the retention either. The kept variant completed at 1216 exactly as the real code did, so 27 MiB is under one bisection step, and a limit tuned that tight would be brittle across V8 versions and platforms. Do not change this test.
- **Recommendation to BA/PM:** an OPTIONAL P3 follow-up, not required. If a durable detector is wanted, make it structural:
  - a light core test that holds a WeakRef to readMaster's result (or to the `entries` array) through a test seam;
  - it runs planImport's row check, then the gc available under --expose-gc;
  - it asserts the referent is collected before planScoped's head read.
  - That is deterministic, cheap, independent of the platform, and covers the fat-master shape that 1536 does not exercise.
- **If no ticket is cut:** forward condition for Security/NFR: any later diff to import.ts checkRows or planImport, or to readMaster's return shape, gets a Security/NFR delta check of master lifetime.

## 5. Heap margin on CI and macOS: not a flakiness signal on Linux; macOS and hosted runs UNKNOWN - verify
- Linux, Node 26.12.1: 20.8 to 25 per cent real heap headroom. Heap use for the same input is deterministic to within GC timing, so a 1536 MiB failure here would be a real regression, not a flake. Per the ticket, an abort is an NFR-15 finding and the test is never loosened.
- macOS (macos-latest, arm64) and Node 26.14 (the hosted legs' resolved version): not measured. Both are 64-bit V8 with the same heap layout, so a 20 per cent margin is unlikely to vanish. The first hosted run after main is pushed is the measurement, because CI runs this heavy file on both legs. Runner RAM (7 GB on macos-latest), with the 4096 MiB builder and 2 heavy files at once, stays under R-074-2's precedent (positions-diff-heap and compute-heap use the same builder pattern). If the hosted run aborts, apply the ticket's finding rule, never a skip.
- Node 24.x: no longer on the CI matrix (ADR-0016 Node 26 matrix), so NFR-15's Node 24.11 line is moot for CI.

## 6. Gate wall time: local is fine; the hosted macOS leg is a real CI risk (R-123-2, MEDIUM)
- **Local gate:** engineer 925 s (light load), QE 1149 s (heavy concurrent load), against the 1500 s kill bound and the 1300 s flag. Batch 40 (local main without CAP-123) measured 783 to 800 s. Unloaded, CAP-123 adds about 100 to 140 s, so about 900 to 940 s. No local action.
- **Hosted CI** (gh run view), unit step (= `npm test`):

| Run | Commit | macOS unit | ubuntu unit | Notes |
|---|---|---|---|---|
| 47569299649 | 43bc4611 | 30m34s | 31m15s | |
| 47930669100 | 7941ea4c | 33m10s | 32m05s | |
| 48012110110 | 09081839 | 36m00s | 26m16s | |
| 48014660116 | 6507a411 | 37m21s | 31m36s | job 38m21s |

  - The job limit is `timeout-minutes: 45` in .github/workflows/ci.yml.
  - None of these runs includes CAP-022's compute-heap file (local main since batch 40) or CAP-123.
  - The local npm test at that code was about 761 s, so hosted macOS runs at about 2.4 to 2.9 times local.
- **Projection:** adding CAP-022 and CAP-123 (about +15 to 20 per cent locally) gives a macOS unit step of roughly 35 to 44 min, and a job close to or over 45 min. That is UNKNOWN - verify until the first hosted run.
- **Impact:** a red or cancelled hosted CI on main after the owner's push. There is no product or data impact. But Done for CAP-017, CAP-022 and CAP-123 waits on green hosted CI (d1e57964), so a timeout holds all three.
- **Ask (owner item, outside CAP-123's scope):**
  - Before the next push of main, the owner decides either to raise `timeout-minutes` on the gates job (for example to 60) or to accept that the first hosted run is the check.
  - A .github change is a Tech Lead plan plus an owner item.
  - Never skip, shard away or loosen the heavy tests to fit the time.

## Accepted risks (each needs the owner's name)
- **R-074-1, LOW (unchanged, condition now met):**
  - margin 20.8 to 25 per cent on Linux, Node 26.12.1;
  - macOS and Node 26.14 hosted: UNKNOWN - verify, and the first hosted run is the check.
  - Risk owner: Olger Oeselg (already accepted under the LOW delegation, 23544e43).
  - Watch: Tech Lead.
- **R-123-1, LOW (G1):**
  - F-074-1 regression protection rests on code review. The 1536 child does not detect a retained master (27 MiB in the writer shape).
  - Risk owner: Olger Oeselg, under the LOW delegation.
  - Proposed action owners: BA/PM decides on the optional P3 structural-detector ticket. Otherwise Security/NFR runs a delta check on any change to master lifetime in import.ts.
- **R-123-2, MEDIUM (CI availability, projected):**
  - the hosted macOS leg may exceed the 45-minute job timeout once CAP-022 and CAP-123 are on pushed main.
  - MEDIUM is above the LOW delegation, so the owner must name it, or decide on the timeout, by name.
  - Proposed owners: Tech Lead (plan the ci.yml change), Orchestrator (raise it with the owner before the push).
  - It does not block CAP-123's merge to local main.
- QE G2 and G3: LOW, test-coverage items, no security or NFR impact. I agree with QE's ratings.

## Required fixes
None.

## CAP-017 release (Hold condition, gf-plan92)
- **Yes:** once CAP-123 at bda7fcb3 (or its merge) is on local main, with O-11 signed by the owner by name and the integration gate green there, the Security/NFR side of the Hold is satisfied. R-074-1's condition is met and F-074-1 is closed, so CAP-017 may leave In UAT.
- Its move to Done still follows d1e57964: the owner's push and green hosted CI, which R-123-2 could delay.
- For the Architect: NFR-15's "Evidence" line can now cite CAP-123 criterion 2 as ticket evidence for the store path. I edit no NFR file.

## Board
No edit by me. Recommendation: In Security/NFR -> Ready for UAT (the Orchestrator moves it). No Compliance hand-off: tests only, synthetic data, no new handling of financial data.

Evidence (scratch, not committed): /tmp/claude-1000/s/303344377090/scratchpad/cap123-sec/ (sec-probe.test.ts, probe-results.txt, probe.log).
