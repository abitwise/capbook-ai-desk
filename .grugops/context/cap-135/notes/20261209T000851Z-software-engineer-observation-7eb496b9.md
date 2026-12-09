---
id: 20261209T000851Z-software-engineer-observation-7eb496b9
kind: observation
by: software-engineer
at: 2026-12-09T00:08:51.439Z
verified_by: 
confidence: high
refs:
  - CAP-135
  - CAP-131
  - CAP-112
  - ADR-0001
  - gf-arch72
  - NFR-13
  - EPIC-001
  - 20261208T213300Z-tech-lead-decision-12266ce3
  - run:48105952872
  - branch:grugops/ticket-to-pr-CAP-135@1732cf7f
  - memory-bank/plans/tickets/CAP-135.md
supersedes: 
seal: sha256:ca5a247c08b934a07e7310a7a1b1074be78322238e8d8994da95be5a6c8f1951
---

# CAP-135 Engineer (cap135-131-dev): 30 declared timeouts on 21 files, T 10_000 for 28 calls and 15_000 for E-13 and E-18; gate green 8799/8799, N = 0

Software Engineer (mid), task cap135-131-dev, 2026-12-08/09. Plan: Tech Lead 20261208T213300Z-tech-lead-decision-12266ce3 (context cap-135), built as planned, no deviation in the edits. One engineer did CAP-135 and CAP-131 together; the CAP-131 note (context cap-131) cites this one for the shared runs. Not pushed, not merged.

## Candidate
- **Branch `grugops/ticket-to-pr-CAP-135`, head 1732cf7fd6d74dee20a8ffa2c07c8d17068e9eeb**, 30 commits on f95fa7d2, one per E-line (CAP-112 Split rule), each `test(CAP-135): E-n <file>:<line> timeout <T> (owner sign-off pending)`. Worktree `/tmp/capdesk-cap135`, clean.
- Combined candidate for the gate runs: a detached scratch worktree (CAP-135 head + `git merge --no-ff` of `grugops/ticket-to-pr-CAP-131` head 39725835), removed at hand-back.
- Form: the trailing argument. `  });` becomes `  }, 10_000);` (or `15_000`); for the three `.each` calls E-6, E-15 and E-20 a line `    10_000,` goes before `  );`. E-17 got the literal, not `TIMEOUT`. Prettier and ESLint on the 21 changed files: exit 0, no reflow.

## Environment and lock
- Node v26.14.0 first on PATH (nvm; the default node is v26.12.1), npm 11.21.3, Linux 7.0.0-42-generic x86_64 (oeselg-dev), 24 cores, 29 GB. `npm ci` in both ticket worktrees and in the scratch tree.
- Every alone, gate and npm-test run held `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` (mkdir, owner file, EXIT trap, no wait loop). Phases: A1 alone runs 2026-12-08T21:52:51Z to 22:15:49Z; base gates 22:16:04Z to 23:03:06Z; E-18 hang check 23:05:04Z; candidate gates 23:05:22Z to 23:51:25Z; npm test 23:51:25Z to 00:06:41Z. Released each time; nothing is left running.
- **Quiet-host deviation (record).** The host is shared with other Claude sessions that run `vitest` on the grugops repository (a different project, a different lock). Before the alone phase, I waited about 20 minutes for them to stop (a 45-minute baseline run was among them, and it ended at about 21:52). Then each alone run waited up to 120 s for no foreign vitest process and a load under 4, and recorded what it found. In the alone phase 2 of 115 runs began with a foreign vitest process present (`cap015-qe2 run1`, 6 processes, load 1.47; `approval-qe run3`, 1 process, load 1.00). During the base gates, the watcher saw 6 foreign vitest processes (a grugops test run) in 17 samples from 22:22:30Z to 22:30:31Z, inside base1; in 3 other samples it saw 2, 3 or 4, which were probably my own workers racing the check, and I cannot tell them apart. During the six candidate-phase gate runs the watcher saw 0 foreign vitest processes in 92 of 99 samples and 1 in 7. Extra load can only raise a measured time, so every maximum below is an upper bound of the quiet-host value, and T moves in the safe direction. The 1-minute load at the start of each alone run was 0.7 to 3.3 (under 4 in all 115).
## C1. Alone runs at the base (f95fa7d2), no coverage, 5 runs per file, ms per case (every selected row of an `.each`)
| E | case (test/…:line) | run1/2/3/4/5 | max alone |
|---|---|---|---|
| E-1 | cli/approval-qe.test.ts:683 | 369 / 349 / 355 / 385 / 353 | 385 |
| E-2 | cli/book.test.ts:230 | 390 / 378 / 389 / 379 / 387 | 390 |
| E-3 | cli/cap008-doctor-qe2.test.ts:259 | 419 / 382 / 417 / 425 / 423 | 425 |
| E-4 | cli/cap062-qe.test.ts:108 | 455 / 443 / 460 / 465 / 456 | 465 |
| E-5 | cli/cap062-qe.test.ts:352 | 166 / 168 / 171 / 178 / 179 | 179 |
| E-6 | cli/cap097-qe.test.ts:209 | 157 / 151 / 153 / 135 / 152 | 157 |
| E-7 | cli/cap097-strategy-loop.test.ts:72 | 357 / 374 / 351 / 302 / 391 | 391 |
| E-8 | cli/compute-golden.test.ts:68 | 314 / 314 / 310 / 314 / 323 | 323 |
| E-9 | cli/compute-golden.test.ts:81 | 248 / 234 / 243 / 260 / 240 | 260 |
| E-10 | cli/compute-golden.test.ts:157 | 460 / 446 / 460 / 500 / 457 | 500 |
| E-11 | cli/compute-golden.test.ts:166 | 474 / 474 / 476 / 491 / 458 | 491 |
| E-12 | cli/compute-golden.test.ts:187 | 466 / 467 / 470 / 509 / 472 | 509 |
| E-13 | cli/compute.test.ts:267 | 688 / 688 / 693 / 699 / 681 | 699 |
| E-14 | cli/compute.test.ts:295 | 421 / 401 / 425 / 428 / 406 | 428 |
| E-15.1 | cli/compute.test.ts:339 (row: a selected prices file not valid YAM) | 249 / 249 / 247 / 221 / 242 | 249 |
| E-15.2 | cli/compute.test.ts:339 (row: a selected prices file over the pars) | 510 / 541 / 540 / 479 / 579 | 579 |
| E-16 | cli/compute.test.ts:359 | 475 / 515 / 492 / 437 / 480 | 515 |
| E-17 | cli/doctor.test.ts:284 | 516 / 648 / 478 / 510 / 487 | 648 |
| E-18 | cli/out-of-band-read.test.ts:191 | 585 / 554 / 575 / 580 / 485 | 585 |
| E-19 | cli/out-of-band-write.test.ts:308 | 141 / 142 / 141 / 140 / 136 | 142 |
| E-20.1 | cli/policy.test.ts:1207 (row: state.yaml holding policy: "abc": sh) | 308 / 285 / 309 / 310 / 308 | 310 |
| E-20.2 | cli/policy.test.ts:1207 (row: state.yaml deleted: show and validat) | 315 / 281 / 308 / 316 / 309 | 316 |
| E-21 | cli/positions-import.test.ts:944 | 325 / 262 / 336 / 330 / 331 | 336 |
| E-22 | core/book/config-read.test.ts:213 | 370 / 222 / 231 / 222 / 222 | 370 |
| E-23 | core/book/git-read.test.ts:243 | 367 / 358 / 370 / 366 / 375 | 375 |
| E-24 | core/book/rule-f.test.ts:122 | 238 / 227 / 222 / 228 / 222 | 238 |
| E-25 | core/book/scan.test.ts:165 | 540 / 576 / 557 / 551 / 548 | 576 |
| E-26 | core/book/unknowns.test.ts:274 | 291 / 251 / 287 / 332 / 308 | 332 |
| E-27 | core/book/unknowns.test.ts:327 | 257 / 248 / 267 / 276 / 264 | 276 |
| E-28 | core/positions/cap015-qe2.test.ts:257 | 253 / 306 / 298 / 285 / 296 | 306 |
| E-29 | core/prices/file.test.ts:130 | 284 / 279 / 295 / 275 / 294 | 295 |
| E-30 | core/prices/set.test.ts:277 | 474 / 490 / 475 / 480 / 502 | 502 |

Alone-run host: 115 runs (110 no-coverage file runs for 22 files x 5, plus the 5 figures coverage runs, shared with CAP-131), all rc=0 except the 5 figures coverage runs (rc=1, threshold). 1-minute load average at run start/end: min 0.71, max 3.31. Foreign vitest at a run's start: 2 of 115 runs (test_core_positions_cap015-qe2.test.ts run1 foreign_vitest_at_start=6; test_cli_approval-qe.test.ts run3 foreign_vitest_at_start=1); those runs are in the maxima above and, being slower if anything, can only raise them.

## C2. T worked through the CAP-112 criterion 3 sum
Rule: T = max(4 x alone max, 2 x under-load max), rounded up to the next multiple of 5000, at least 10000, at most 60000. Under-load max = the largest of the 3 local gate-form runs (base) and every hosted time (the ticket table, the attempt-2 macOS times of run 48105952872, and for CAP-131 the 6703 ms of QE 3d98a893).
| E | gate base run1/2/3 | alone max | local gate max | hosted max | under-load max | 4 x alone | 2 x under-load | rounded | T |
|---|---|---|---|---|---|---|---|---|---|
| E-1 | 805/1554/837 | 385 | 1554 | 2842 | 2842 | 1540 | 5684 | 10000 | 10_000 |
| E-2 | 1046/881/876 | 390 | 1046 | 2622 | 2622 | 1560 | 5244 | 10000 | 10_000 |
| E-3 | 1093/974/1311 | 425 | 1311 | 2532 | 2532 | 1700 | 5064 | 10000 | 10_000 |
| E-4 | 1107/1090/1097 | 465 | 1107 | 3894 | 3894 | 1860 | 7788 | 10000 | 10_000 |
| E-5 | 469/485/455 | 179 | 485 | 2807 | 2807 | 716 | 5614 | 10000 | 10_000 |
| E-6 | 498/434/317 | 157 | 498 | 2560 | 2560 | 628 | 5120 | 10000 | 10_000 |
| E-7 | 888/739/827 | 391 | 888 | 3911 | 3911 | 1564 | 7822 | 10000 | 10_000 |
| E-8 | 923/823/802 | 323 | 923 | 2669 | 2669 | 1292 | 5338 | 10000 | 10_000 |
| E-9 | 642/656/632 | 260 | 656 | 2563 | 2563 | 1040 | 5126 | 10000 | 10_000 |
| E-10 | 1356/1237/1283 | 500 | 1356 | 4280 | 4280 | 2000 | 8560 | 10000 | 10_000 |
| E-11 | 1411/1390/1179 | 491 | 1411 | 4093 | 4093 | 1964 | 8186 | 10000 | 10_000 |
| E-12 | 1336/1288/1296 | 509 | 1336 | 4599 | 4599 | 2036 | 9198 | 10000 | 10_000 |
| E-13 | 1798/1755/1758 | 699 | 1798 | 5096 | 5096 | 2796 | 10192 | 15000 | 15_000 |
| E-14 | 1184/1164/959 | 428 | 1184 | 2620 | 2620 | 1712 | 5240 | 10000 | 10_000 |
| E-15 | 691/630/614 ; 2343/3073/2859 | 579 | 3073 | 3409 | 3409 | 2316 | 6818 | 10000 | 10_000 |
| E-16 | 2606/2328/2712 | 515 | 2712 | 2936 | 2936 | 2060 | 5872 | 10000 | 10_000 |
| E-17 | 1202/1065/1145 | 648 | 1202 | 3194 | 3194 | 2592 | 6388 | 10000 | 10_000 |
| E-18 | 1597/1268/1693 | 585 | 1693 | 5203 | 5203 | 2340 | 10406 | 15000 | 15_000 |
| E-19 | 366/553/315 | 142 | 553 | 2582 | 2582 | 568 | 5164 | 10000 | 10_000 |
| E-20 | 937/909/805 ; 948/907/884 | 316 | 948 | 2684 | 2684 | 1264 | 5368 | 10000 | 10_000 |
| E-21 | 943/923/946 | 336 | 946 | 2590 | 2590 | 1344 | 5180 | 10000 | 10_000 |
| E-22 | 629/668/574 | 370 | 668 | 3078 | 3078 | 1480 | 6156 | 10000 | 10_000 |
| E-23 | 1121/852/1061 | 375 | 1121 | 2954 | 2954 | 1500 | 5908 | 10000 | 10_000 |
| E-24 | 545/527/553 | 238 | 553 | 2607 | 2607 | 952 | 5214 | 10000 | 10_000 |
| E-25 | 1572/1568/1392 | 576 | 1572 | 4502 | 4502 | 2304 | 9004 | 10000 | 10_000 |
| E-26 | 788/719/575 | 332 | 788 | 4322 | 4322 | 1328 | 8644 | 10000 | 10_000 |
| E-27 | 880/1245/1195 | 276 | 1245 | 2685 | 2685 | 1104 | 5370 | 10000 | 10_000 |
| E-28 | 1211/883/723 | 306 | 1211 | 3287 | 3287 | 1224 | 6574 | 10000 | 10_000 |
| E-29 | 743/772/735 | 295 | 772 | 2820 | 2820 | 1180 | 5640 | 10000 | 10_000 |
| E-30 | 1364/1297/1392 | 502 | 1392 | 3461 | 3461 | 2008 | 6922 | 10000 | 10_000 |

## C3. Final old and new text of each declared line
Form: the trailing argument. For a plain `it`, the call line is unchanged and its close line changes. For an `.each`, a line is inserted before the close `  );`. No Prettier reflow was needed (`prettier --check` and `eslint` exit 0 on all changed files).
- **E-1** `test/cli/approval-qe.test.ts` call line 683, close line 700. Old: `  });`. New: `  }, 10_000);` (line 700).
- **E-2** `test/cli/book.test.ts` call line 230, close line 255. Old: `  });`. New: `  }, 10_000);` (line 255).
- **E-3** `test/cli/cap008-doctor-qe2.test.ts` call line 259, close line 285. Old: `  });`. New: `  }, 10_000);` (line 285).
- **E-4** `test/cli/cap062-qe.test.ts` call line 108, close line 148. Old: `  });`. New: `  }, 10_000);` (line 148).
- **E-5** `test/cli/cap062-qe.test.ts` call line 352, close line 377. Old: `  });`. New: `  }, 10_000);` (line 377).
- **E-6** `test/cli/cap097-qe.test.ts` call line 209, close line 238 (`.each`). Old: `  );`. New: `    10_000,` inserted before `  );` (new line 238, close now 239).
- **E-7** `test/cli/cap097-strategy-loop.test.ts` call line 72, close line 162. Old: `  });`. New: `  }, 10_000);` (line 162).
- **E-8** `test/cli/compute-golden.test.ts` call line 68, close line 79. Old: `  });`. New: `  }, 10_000);` (line 79).
- **E-9** `test/cli/compute-golden.test.ts` call line 81, close line 113. Old: `  });`. New: `  }, 10_000);` (line 113).
- **E-10** `test/cli/compute-golden.test.ts` call line 157, close line 164. Old: `  });`. New: `  }, 10_000);` (line 164).
- **E-11** `test/cli/compute-golden.test.ts` call line 166, close line 185. Old: `  });`. New: `  }, 10_000);` (line 185).
- **E-12** `test/cli/compute-golden.test.ts` call line 187, close line 197. Old: `  });`. New: `  }, 10_000);` (line 197).
- **E-13** `test/cli/compute.test.ts` call line 267, close line 281. Old: `  });`. New: `  }, 15_000);` (line 281).
- **E-14** `test/cli/compute.test.ts` call line 295, close line 312. Old: `  });`. New: `  }, 10_000);` (line 312).
- **E-15** `test/cli/compute.test.ts` call line 339, close line 357 (`.each`). Old: `  );`. New: `    10_000,` inserted before `  );` (new line 357, close now 358).
- **E-16** `test/cli/compute.test.ts` call line 359, close line 374. Old: `  });`. New: `  }, 10_000);` (line 375).
- **E-17** `test/cli/doctor.test.ts` call line 284, close line 297. Old: `  });`. New: `  }, 10_000);` (line 297).
- **E-18** `test/cli/out-of-band-read.test.ts` call line 191, close line 207. Old: `  });`. New: `  }, 15_000);` (line 207).
- **E-19** `test/cli/out-of-band-write.test.ts` call line 308, close line 319. Old: `  });`. New: `  }, 10_000);` (line 319).
- **E-20** `test/cli/policy.test.ts` call line 1207, close line 1234 (`.each`). Old: `  );`. New: `    10_000,` inserted before `  );` (new line 1234, close now 1235).
- **E-21** `test/cli/positions-import.test.ts` call line 944, close line 964. Old: `  });`. New: `  }, 10_000);` (line 964).
- **E-22** `test/core/book/config-read.test.ts` call line 213, close line 225. Old: `  });`. New: `  }, 10_000);` (line 225).
- **E-23** `test/core/book/git-read.test.ts` call line 243, close line 260. Old: `  });`. New: `  }, 10_000);` (line 260).
- **E-24** `test/core/book/rule-f.test.ts` call line 122, close line 136. Old: `  });`. New: `  }, 10_000);` (line 136).
- **E-25** `test/core/book/scan.test.ts` call line 165, close line 188. Old: `  });`. New: `  }, 10_000);` (line 188).
- **E-26** `test/core/book/unknowns.test.ts` call line 274, close line 310. Old: `  });`. New: `  }, 10_000);` (line 310).
- **E-27** `test/core/book/unknowns.test.ts` call line 327, close line 341. Old: `  });`. New: `  }, 10_000);` (line 341).
- **E-28** `test/core/positions/cap015-qe2.test.ts` call line 257, close line 270. Old: `  });`. New: `  }, 10_000);` (line 270).
- **E-29** `test/core/prices/file.test.ts` call line 130, close line 154. Old: `  });`. New: `  }, 10_000);` (line 154).
- **E-30** `test/core/prices/set.test.ts` call line 277, close line 318. Old: `  });`. New: `  }, 10_000);` (line 318).

## C4. Gate-form runs: every one of the 31 calls (every selected row) at the base (b1-b3, /tmp/capdesk-cap135 at f95fa7d2) and at the combined candidate (c1-c3, scratch worktree = CAP-135 head + CAP-131 head), ms, status passed in all
| E | base b1 / b2 / b3 | candidate c1 / c2 / c3 | candidate max | T |
|---|---|---|---|---|
| E-1 | 805 / 1554 / 837 | 785 / 875 / 1368 | 1368 | 10_000 |
| E-2 | 1046 / 881 / 876 | 898 / 994 / 972 | 994 | 10_000 |
| E-3 | 1093 / 974 / 1311 | 927 / 1378 / 991 | 1378 | 10_000 |
| E-4 | 1107 / 1090 / 1097 | 889 / 1031 / 1113 | 1113 | 10_000 |
| E-5 | 469 / 485 / 455 | 439 / 440 / 464 | 464 | 10_000 |
| E-6 | 498 / 434 / 317 | 388 / 503 / 393 | 503 | 10_000 |
| E-7 | 888 / 739 / 827 | 772 / 909 / 1002 | 1002 | 10_000 |
| E-8 | 923 / 823 / 802 | 856 / 797 / 740 | 856 | 10_000 |
| E-9 | 642 / 656 / 632 | 686 / 684 / 625 | 686 | 10_000 |
| E-10 | 1356 / 1237 / 1283 | 1396 / 1119 / 1219 | 1396 | 10_000 |
| E-11 | 1411 / 1390 / 1179 | 1397 / 1126 / 1170 | 1397 | 10_000 |
| E-12 | 1336 / 1288 / 1296 | 1244 / 1318 / 1326 | 1326 | 10_000 |
| E-13 | 1798 / 1755 / 1758 | 1549 / 1717 / 1718 | 1718 | 15_000 |
| E-14 | 1184 / 1164 / 959 | 956 / 1034 / 1026 | 1034 | 10_000 |
| E-15.1 | 691 / 630 / 614 | 596 / 641 / 637 | 641 | 10_000 |
| E-15.2 | 2343 / 3073 / 2859 | 2873 / 2414 / 2781 | 2873 | 10_000 |
| E-16 | 2606 / 2328 / 2712 | 2460 / 2855 / 2598 | 2855 | 10_000 |
| E-17 | 1202 / 1065 / 1145 | 1016 / 1090 / 1046 | 1090 | 10_000 |
| E-18 | 1597 / 1268 / 1693 | 1694 / 1587 / 1490 | 1694 | 15_000 |
| E-19 | 366 / 553 / 315 | 284 / 248 / 634 | 634 | 10_000 |
| E-20.1 | 937 / 909 / 805 | 873 / 889 / 1078 | 1078 | 10_000 |
| E-20.2 | 948 / 907 / 884 | 849 / 840 / 1253 | 1253 | 10_000 |
| E-21 | 943 / 923 / 946 | 845 / 853 / 911 | 911 | 10_000 |
| E-22 | 629 / 668 / 574 | 585 / 545 / 615 | 615 | 10_000 |
| E-23 | 1121 / 852 / 1061 | 877 / 786 / 969 | 969 | 10_000 |
| E-24 | 545 / 527 / 553 | 586 / 557 / 575 | 586 | 10_000 |
| E-25 | 1572 / 1568 / 1392 | 1339 / 1532 / 1665 | 1665 | 10_000 |
| E-26 | 788 / 719 / 575 | 702 / 681 / 550 | 702 | 10_000 |
| E-27 | 880 / 1245 / 1195 | 772 / 984 / 1048 | 1048 | 10_000 |
| E-28 | 1211 / 883 / 723 | 1327 / 680 / 778 | 1327 | 10_000 |
| E-29 | 743 / 772 / 735 | 604 / 725 / 780 | 780 | 10_000 |
| E-30 | 1364 / 1297 / 1392 | 1259 / 1227 / 1189 | 1259 | 10_000 |

## C5. Gate results (AGENTS.md gate form, no filter; `timeout -s KILL 1500`, `--max-old-space-size=4096`, Node v26.14.0, npm 11.21.3, Linux 7.0.0-42-generic x86_64, 24 cores, 29 GB)
| run | tree | exit | wall s | files | tests passed/total | failed | skipped+todo (N) | guard line | skip registry check | load start / middle / end |
|---|---|---|---|---|---|---|---|---|---|---|
| base1 | base f95fa7d2 | 0 | 990 | 322 | 8799/8799 | 0 | 0 | none | exit 0 (No findings) | 1.97 / 4.36 / 3.19 (max 22.42, 33 samples at 30 s) |
| base2 | base f95fa7d2 | 0 | 920 | 322 | 8799/8799 | 0 | 0 | none | exit 0 (No findings) | 2.52 / 2.9 / 2.42 (max 24.99, 31 samples at 30 s) |
| base3 | base f95fa7d2 | 0 | 912 | 322 | 8799/8799 | 0 | 0 | none | exit 0 (No findings) | 2.59 / 2.53 / 2.71 (max 23.34, 31 samples at 30 s) |
| cand1 | candidate | 0 | 932 | 322 | 8799/8799 | 0 | 0 | none | exit 0 (No findings) | 0.59 / 2.54 / 1.89 (max 21.83, 32 samples at 30 s) |
| cand2 | candidate | 0 | 914 | 322 | 8799/8799 | 0 | 0 | none | exit 0 (No findings) | 1.89 / 2.58 / 2.69 (max 21.25, 31 samples at 30 s) |
| cand3 | candidate | 0 | 917 | 322 | 8799/8799 | 0 | 0 | none | exit 0 (No findings) | 2.58 / 2.61 / 3.58 (max 24.78, 31 samples at 30 s) |
| npm test alone | candidate | 0 | 916 | 322 | 8799/8799 | 0 | 0 (guard reporter in vitest.config.ts; no guard line) | none | - | 2.98 / 2.41 / 2.8  |

In the six gate-form runs, no TestTimeoutError appears in any log (grep of 'TestTimeoutError' and 'timed out': 0 lines in each), and every one of the 32 cases has status passed. Coverage threshold: the gate-form runs exit 0, so the 80% lines threshold held.

## C6. T4: hosted times, run 48105952872 attempt 2 (macOS job), read with `gh run view 48105952872 --attempt 2 --log`
Attempt 2 finished before the sizing step: macOS job conclusion success, 322 files, 8799/8799 tests, Duration 2575 s (attempt 1: 2948 s; the green run before it: 2352 s). The ubuntu job was not rerun (its log is attempt 1's, the times already in the ticket table). Run 48105952872 is the 7th hosted run in the sizing. Parsed with a script over the vitest default-reporter tree (cases of 300 ms or more only; a case under 300 ms is not listed).
| E | macOS attempt 2 (ms) | previous hosted macOS max (ticket table) | raises the hosted max? |
|---|---|---|---|
| E-1 | 1458 | 2842 | no |
| E-2 | 2220 | 2622 | no |
| E-3 | 2390 | 2532 | no |
| E-4 | 2611 | 3894 | no |
| E-5 | 728 | 2807 | no |
| E-6 | 490 / 812 | 2560 | no |
| E-7 | 2546 | 3911 | no |
| E-8 | 1510 | 2669 | no |
| E-9 | 1381 | 2563 | no |
| E-10 | 2328 | 4280 | no |
| E-11 | 2667 | 4093 | no |
| E-12 | 2206 | 4599 | no |
| E-13 | 3129 | 5096 | no |
| E-14 | 2430 | 2620 | no |
| E-15 | 1166 / 2419 | 3409 | no |
| E-16 | 2936 | 2865 | YES (2936) |
| E-17 | 1407 | 3194 | no |
| E-18 | 4510 | 5203 | no |
| E-19 | 554 | 2582 | no |
| E-20 | 1191 / 1239 | 2684 | no |
| E-21 | 1592 | 2590 | no |
| E-22 | 1589 | 3078 | no |
| E-23 | 1712 | 2954 | no |
| E-24 | 1535 | 2607 | no |
| E-25 | 2603 | 4502 | no |
| E-26 | 1222 | 4322 | no |
| E-27 | 1162 | 2685 | no |
| E-28 | 1144 | 3287 | no |
| E-29 | 2081 | 2820 | no |
| E-30 | 2484 | 3461 | no |

- Folded in per T4: it raises one maximum, E-16 from 2865 to 2936 ms (macOS), and the rule's result stays 10_000. E-5, E-19, E-22, E-24 and E-27 are under 300 ms on ubuntu and a few on macOS, so they print only on some legs. E-6 has two rows with the same text (the `.each` at line 160 and the selected one at line 209) and the reporter does not say which is which, so both values are shown. The file-level macOS times are in the log, not repeated here.
- E-13 took 3129 ms and E-18 4510 ms on macOS in attempt 2 (against 5096 and 5203 in attempt 1): both passed under the 5000 ms default this time, which is the spread the ticket describes.

## C7. Diff checks (criterion 3), at head 1732cf7f against f95fa7d2
- `git diff f95fa7d2 --shortstat`: 21 files changed, 30 insertions(+), 27 deletions(-). Hunks (`-U0`): 30, one per E-line, each in the file and call listed.
- `git diff f95fa7d2 -w -U0 -- test`, every added or removed line: 27 x `-  });`, 25 x `+  }, 10_000);`, 2 x `+  }, 15_000);`, 3 x `+    10_000,` (the 3 `.each` insertions). No other line. Lines matching `expect|skip|retry|.only|runIf|skipIf|testTimeout` among them: 0.
- Added timeouts: 30 (25 + 2 trailing arguments, 3 inserted arguments) = the 30 owner-signed lines to come.
- `git diff f95fa7d2 -- src vitest.config.ts package.json .github`: empty (0 bytes).
- `git status --short` in `/tmp/capdesk-cap135`: clean.
- `npm run lint`, `npm run typecheck`, `npm run build` on this head: exit 0, 0 and 0.

## C8. Hang check on E-18 (criterion 5, CAP-112 criterion 8)
- Temporary uncommitted edit in `/tmp/capdesk-cap135/test/cli/out-of-band-read.test.ts`: `    await new Promise(() => {});` inserted as the first line of E-18's body (after line 191). Run: `timeout 300 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run test/cli/out-of-band-read.test.ts --reporter=json`, load 0.86, lock held.
- Result: 1 failed, 7 passed of 8. E-18 `failed`, duration **15009 ms**, message `TestTimeoutError: Test timed out in 15000ms.` at `out-of-band-read.test.ts:191:3`. T = 15000, so the case fails after T ms (+9 ms). Wall of the whole run 17.3 s.
- Reverted with `git checkout -- test/cli/out-of-band-read.test.ts`. `git status --short` is empty.
- Evidence kept in `/tmp/capdesk-cap135-runs/` (hang.json, hang.log, hang-edit.diff).

## C9. Findings for the Orchestrator (not added here)
- **Three light cases without a declared timeout reached 2500 ms or more on hosted macOS in attempt 2 of run 48105952872** and are in neither ticket (they were under 2500 ms in the six runs of the survey):
  - `test/cli/out-of-band-read.test.ts:209` "a clean book gives no scan warning" (close at line 216 is `  });`): 3636 ms (73% of the default).
  - `test/cli/cap105-hints.test.ts:130` "a symbolic link and a directory: T7" (close at line 151): 2919 ms (58%).
  - `test/cli/compute.test.ts:529` "criterion 24: stored strings are shown byte for byte in text and --json" (close at line 557): 2717 ms (54%).
  - By criterion 6 and the plan this is a finding, and BA/PM can cut a new ticket by the same threshold and rule. In my 3 base and 3 candidate gate-form runs no light case outside the two tickets reached 2500 ms (the scan covered every case of 2500 ms or more and checked each for a declared timeout in its call, its `describe`, or a `timeout(n)` helper; heavy-lane cases declare theirs). The detection of "declared" is an AST heuristic for the local runs and I confirmed the three cases above by reading the source: UNKNOWN - verify for any further case it reports.
- Not a finding but worth the owner's eye: the E-15 `.each` has 2 rows. The ticket names the "over the parse-work budget" row; I recorded both (the YAML row is the lighter, 249 ms alone). One T covers both, as the ticket says an `.each` gets one T.

## C10. Owner list (sign by name before merge, ADR-0001 gf-arch72)
CAP-135 E-1 to E-30, always with the ticket prefix because CAP-131 also has an "E-1". T values: CAP-135 E-13 and E-18 are 15_000, the other 28 are 10_000. Lines (file:call line): E-1 approval-qe:683, E-2 book:230, E-3 cap008-doctor-qe2:259, E-4 cap062-qe:108, E-5 cap062-qe:352, E-6 cap097-qe:209 (`.each`), E-7 cap097-strategy-loop:72, E-8 compute-golden:68, E-9 compute-golden:81, E-10 compute-golden:157, E-11 compute-golden:166, E-12 compute-golden:187, E-13 compute:267, E-14 compute:295, E-15 compute:339 (`.each`), E-16 compute:359, E-17 doctor:284, E-18 out-of-band-read:191, E-19 out-of-band-write:308, E-20 policy:1207 (`.each`), E-21 positions-import:944, E-22 config-read:213, E-23 git-read:243, E-24 rule-f:122, E-25 scan:165, E-26 unknowns:274, E-27 unknowns:327, E-28 cap015-qe2:257, E-29 file:130, E-30 set:277. One commit per line on the branch, so an unsigned line is dropped by removing its commit (the Split rule). The three `.each` timeouts (E-6, E-15, E-20) apply to all rows of that `.each`, not only the selected rows; that is the owner's to accept.

## Not checked
- Criterion 6 (the hosted run after the owner pushes) and the CAP-135 kill check by QE on any other line; the 40-50% band (R-135-1); macOS runs of my own (only the hosted attempt-2 times). The hosted attempt-2 parse is a log scrape (300 ms floor).
- Quiet host: the alone and gate runs were not on a fully idle machine (see the deviation above); the maxima are upper bounds, T can only be at least what a quiet host would give.
