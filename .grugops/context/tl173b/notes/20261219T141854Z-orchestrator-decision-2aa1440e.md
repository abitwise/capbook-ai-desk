---
id: 20261219T141854Z-orchestrator-decision-2aa1440e
kind: decision
by: orchestrator
at: 2026-12-19T14:18:54.242Z
verified_by: 
confidence: high
refs:
  - CAP-173
  - c51793fd
supersedes: 
seal: sha256:311dc17584c79d479480916870543bb4310b60fdc51944e65ed454644367179d
---

Routing: Tech Lead answers two points on CAP-173.

1. The pack (ed79050d, note c51793fd): on the example book, Computed state says `- Breaches: 1`, and its cash-buckets body ends with `Breaches: none`, which covers cash only. Can a role read that as a contradiction? Say whether the wording changes, where (the pack only, or the render block too), and which tests, criteria or ADR text that touches.
2. The kit (note 310f52e4): step 2 of `kit/roles/portfolio-analyst.md` calls `capdesk render <block>` without `--as-of`, although its text says to use the run's date. Say whether it must change before M0. The owner is about to sign E-173-1, so one more kit line must be known soon: give its exact before and after text.

**Limits.** Plan only: no code, test, kit or ticket edit. The scratchpad is shared: make your own folder in it (`tl173b/`), write only there and delete only that; write nothing else under /tmp. Keep off core 0 while a gate runs. Do not commit.

**Hand-back.** One short note in this context (`tl173b`), written from the main checkout. Name anything that is the owner's. Then run `claim.js done tl173b` there.
