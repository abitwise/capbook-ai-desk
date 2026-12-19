---
id: 20261219T135733Z-orchestrator-decision-cea764ff
kind: decision
by: orchestrator
at: 2026-12-19T13:57:33.948Z
verified_by: 
confidence: high
refs:
  - CAP-168
  - e6350f41
supersedes: 
seal: sha256:622afb5b166411d97656dfe1e5323793c4429766bff5d787114b1b4413dedd52
---

Routing: CAP-168 fails on macOS. Diagnose first, then propose the fix.

**Finding.** Hosted run 50490935677 (`main` 0b0561a0, batch 56): Linux green, macOS 1 of 11198 red. `test/cli/short-write.test.ts:354`, "criterion 4: a real file size limit, no mock, the built CLI": `expect(child.status).not.toBe(0)` got 0. The assertions after it did not run. Cleaned job log: /tmp/claude-1000/s/115087747462/scratchpad/cap168-mac/macos-job.log. Every earlier check of criterion 4 was on Linux only.

**Question that decides everything.** Did the size limit not take effect on macOS (a fault in the test's set-up), or did a ledger write fail or fall short there while `prices set` still exited 0 (a product fault, NFR-03)? Look at: the unit and the effect of `ulimit -f` in the bash that macOS ships; how XNU applies RLIMIT_FSIZE to a write that crosses the limit; what Node does with the limit and with SIGXFSZ; the loop that sizes the ledger; `writeAll`, `appendEntry` and `cutBack`. Use primary sources where you can, and mark what you infer.

**Task.**
1. Give the cause, or the ranked causes, with the evidence for each.
2. Work on a new branch `grugops/fix-CAP-168-macos` from `main`, worktree /tmp/capdesk-cap168m. If the product is at fault, fix it, test first. If the set-up is at fault, make the test prove its own premise (that the limit bites) on both systems, and keep every assertion. Make the failure message name the exit code, stderr and the ledger size, so that one more hosted run settles what is left.
3. **Do not skip the test on macOS, loosen an assertion or change criterion 4: those are the owner's.** If nothing else is possible, say so and write the question.

**Limits.** No Mac is at hand: say what only a hosted run can show. Commit on that branch only; no push, no pull request, no board move. A full gate runs on core 0: use `taskset -c 2`, light files only, and leave the suite lock alone. The scratchpad is shared: make your own folder in it (`cap168-mac/` is yours), write only there and delete only that; write nothing else under /tmp apart from the worktree.

**Hand-back.** One note in this context (`cap168-mac`), written from the main checkout: the cause and how sure you are, the full commit hash, the exact before and after text of every changed existing line, and what is still unknown. Then run `claim.js done cap168-mac` there.
