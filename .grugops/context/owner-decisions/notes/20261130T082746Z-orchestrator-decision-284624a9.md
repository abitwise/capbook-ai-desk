---
id: 20261130T082746Z-orchestrator-decision-284624a9
kind: decision
by: orchestrator
at: 2026-11-30T08:27:46.288Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - K1
  - CAP-073
  - R5
  - CAP-087
supersedes: 
seal: sha256:afc6fe721ab312e72f45c3e46778f343169e0b8c98d5f5a52e3ebd3bcd812aa1
---

Owner decisions, 2026-11-30 (owner's words in quotes).
1. K1 test changes: "allow agent to change tests, approve". The 10 existing-test assertion changes on the CAP-075 branch listed by BA/PM gf-plan61 (note 45a78e2f) are signed off (test-integrity). If the Tech Lead's cap-075-tl4 list differs, the Orchestrator brings the difference back.
2. CAP-073: "go". Veto point passed; the allow-list commit stays. Standing delegation added: "next time on such tickets don't wait on me just go forward" - a ticket whose owner step is a veto point (not an approval of a rule change) proceeds once QE and Security pass; the Orchestrator reports it afterwards and the owner can revert. Proposals that change what the tool refuses or narrow a target still go to the owner.
3. R5: "fix the test or remove it, skipped test is failure yes. Maybe these tests should not be run if root". No registry row. Direction: every skipIf(isRoot) (12 files on main, about 20 tests) and the uid branch in approval-qe.test.ts are removed so the tests always run and always assert; the suite itself refuses to start as uid 0 with a clear failure (root bypasses mode bits, so the permission tests cannot test anything); a static guard keeps skip/skipIf/only/todo out of test/. A ticket is cut (BA/PM), owner told the design.
4. Mac run for CAP-064 c8: 18:00 today (recorded earlier).
