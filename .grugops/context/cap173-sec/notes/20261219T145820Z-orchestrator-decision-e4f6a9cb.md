---
id: 20261219T145820Z-orchestrator-decision-e4f6a9cb
kind: decision
by: orchestrator
at: 2026-12-19T14:58:20.819Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - c97295ad
supersedes: 
seal: sha256:e003691b841c52da7b3fd28b2f9b4f46139e4041c0641395c3f3eb2b3f94f332
---

Routing: Security/NFR review of CAP-173.

**Subject.** 8e6a346f (worktree /tmp/capdesk-cap173), T1 to T6. It holds CAP-028 5dba5379, which is reviewed: the diff of this ticket is what local `main` does not have. Notes 310f52e4, c51793fd and c97295ad (contexts `cap173-dev`, `cap173-dev2`, `cap173-dev3`); plan 498cf99f (`cap173-tl`); Tech Lead 6f9449d7 (`tl173b`). T7, the heavy case (criterion 8), comes later as a test-only commit with its own review. The owner signs E-173-1, the kit lines.

**Task.** The pack gives portfolio figures and owner text to an AI role. NFR-14: hostile account ids, names, reasons and report text. What the pack discloses against the privacy text (E-173-3). The 8 `pa-` kinds and the previous-report lookup: malformed and foreign ids, links, sizes, a path in a run manifest. The kit lines: does `show` open anything beyond reading? NFR-15: judge by scaled evidence; T7 measures it later.

**Limits.** Read-only on the branch; synthetic throwaway books. Light files; if a gate or a heavy run holds the suite lock, keep off its core and leave the lock alone. The scratchpad is shared: make your own folder in it (`cap173-sec/`), write only there and delete only that; write nothing else under /tmp, apart from a QE worktree that this note names.

**Hand-back.** One note in this context (`cap173-sec`), written from the main checkout, with the verdict, the commit, required fixes and accepted-risk items. Then run `claim.js done cap173-sec` there. Do not move the board, push or merge.
