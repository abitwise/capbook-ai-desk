---
id: 20261215T012035Z-qe-e2e-decision-bbc7f6ed
kind: decision
by: qe-e2e
at: 2026-12-15T01:20:35.203Z
verified_by: 
confidence: high
refs:
  - CAP-158
  - CAP-112
  - 5335f2b4
  - grugops/ticket-to-pr-CAP-158
  - 20261215T012032Z-qe-e2e-observation-ffdaf3cd
  - 594d6c65
supersedes: 
seal: sha256:be072d5b1688b2f47c16285043490e2c663acdddc5c5310b98c097e78a1b2a76
---

**cap158-qe verdict: PASS_WITH_GAPS.** Candidate 5335f2b4. No QE branch and no test added, because no gap needed one. The evidence is in observation (this context, the note published just before this one).

Checks:
1. **T matches the CAP-112 rule for all 6 E-lines: 10000 each.** The alone terms (4 x max at base 2b6378da) are 372 to 1036. The hosted terms (2 x macOS max of runs 49354768609 and 49391720817) are 5012 to 6440. Every other hosted leg on disk and every local in-suite time is lower. There is no hosted run on main after 49391720817.
2. **Hang checks pass on every E-line.**
   - E-1, E-2, E-4, E-5 and E-6, each hung: TestTimeoutError at 10003 to 10030 ms. All other cases in each file pass with 0 skipped. Each file was restored to its HEAD blob and the tree is clean.
   - E-3 (gate-run lock chain): 10019 ms.
   - All six are within T +/- 2 s.
3. **The diff is only the 6 closes, one commit per E-line.** Each commit changes one `  });` to `  }, 10_000);`. The AST shows one call per commit gaining a trailing `10_000`, the body byte-identical and nothing else changed. Nothing outside test/. Each commit is in a different file, so the Split rule can drop any unsigned line without a conflict.
4. **Trial merges are clean** onto local main 891e5e59 (code-identical to the gate base 2b6378da, so gate-cap158's PASS stands for main), CAP-144 408e8b63 (run.test.ts merges with both timeouts), qe-CI47 c06023dc and CAP-159 f0498cab. The full stack of all five is also clean. run.test.ts on the stack passes 26/26.

Gaps:
- **G-1 INFO:** E-5's body is synchronous. A synchronous hang (a blocked event loop) is caught by no vitest timeout, so the check made it `async`. This was there before CAP-158, and CAP-158 does not change it. It is the same as CAP-144 G-4.
- **G-2 INFO:** local Node is v26.14.0 and hosted is v26.15.0. The CAP-144 alone runs had the same mismatch. The hosted terms decide T on all 6.
- **G-3 INFO:** run 2's Ubuntu rows are now known (E-1..E-6: 650, 533, 676, 418, 364, 709 ms). This resolves the ticket's `UNKNOWN - verify`. Record them at criterion 6.
- **G-4 OPEN (criterion 6):** the hosted check needs the owner's push. It is `UNKNOWN - verify` until the first hosted run on main that includes this change. If CAP-159 has merged by then, criterion 6's third bullet needs a clean parse count. Otherwise only the cap086-qe:223 title may go unplaced.
- **Merge item, not a QE gap:** the owner signs "CAP-158 E-1".."E-6" by name before merge (ADR-0001 gf-arch72). None is signed yet.

E-lines needed: none.

Board: Security/NFR is not triggered (ticket), so the move is In Review -> Ready for UAT. This QE did not edit the board or the ticket, because grugops/planning is off-limits to this task. The Orchestrator applies the move.
