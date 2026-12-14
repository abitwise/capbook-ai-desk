---
id: 20261214T090140Z-orchestrator-decision-ad18f38d
kind: decision
by: orchestrator
at: 2026-12-14T09:01:40Z
verified_by: 
confidence: high
refs:
  - CAP-146
  - cap146-tl
  - 31d3c702
  - CAP-007
supersedes: 
seal: sha256:9248dfdcd0eb63c4723a8a61beedcf91296a8f6c90b16292ae19bb41fdd9e4ed
---

QE cap146-probe (31d3c702, b4b4821b) reproduced G1b at main f77493e4 and CAP-060 d6952244: in a directory holding only .git, with history on HEAD's branch and a ref naming a missing object that sorts first, `capdesk init` exits 0, creates the whole book and commits on top of the owner's branch (CAP-007 criterion 15 and ADR-0026 gf-arch21 require exit 2 INIT_TARGET_NOT_EMPTY). Cause: `hasHistory` (src/core/book/git.ts) returns false when `for-each-ref` fails and never checks HEAD. QE rates it MEDIUM (fails open, silent, history recoverable, low likelihood). It is an existing defect on main, not a CAP-060 regression. Orchestrator decisions: (1) CAP-146 priority P2 -> P1 (fails open on owner history; owner may overrule). (2) Not accepted as a risk: it gets fixed. (3) Routing cap146-tl -> grugops-tech-lead: score and plan CAP-146 now; decide whether it can be cut from main (hasHistory is untouched by CAP-060) or must wait for / build on CAP-060 (criteria 1-2 relate to CAP-060's init path), or split G1b out as its own fix ticket so it does not wait for CAP-060's merge; name the level; turn the repro (/tmp/claude-1000/s/316987055407/scratchpad/cap146-probe/repro-g1b.sh, ephemeral - quote what the plan needs) into test cases; list E-lines and lock runs. If a split is needed, say so and BA/PM cuts it. Also mark whether Security/NFR must review the fix. Stage only own paths; leave queue files to the Orchestrator.
