---
id: 20261129T231246Z-orchestrator-decision-2b1baf00
kind: decision
by: orchestrator
at: 2026-11-29T23:12:46.708Z
verified_by: 
confidence: high
refs:
  - CAP-062
  - NFR-15
supersedes: 
seal: sha256:b0cc949a8ed68f25cc543129f293235f2af4ab98c3a9b8143801135c99d07d29
---

CAP-062 after development (engineer note 56d126b0), 2026-11-29. Head 3ed6a6a on 876970c, 9 commits. c1-c12 are met except the [scan] halves, which CAP-009 carries per the plan. The 8 deviations are recorded in the note; QE and Security rule on them.
NFR-15 (as restated by P3): T7 H1 and H2 both exit 0 under 1536 MiB. maxRSS is 1570-1637 MiB and wall time 21-30 s. The target is met (RSS counts Buffer memory outside the heap, which is not in the target), but the heap headroom is thin, so Security/NFR must note it.
git merge-tree against local main 9614e79 (CAP-008, batch 12) conflicts in src/cli/commands.ts, test/cli/book.test.ts and test/core/codes.test.ts. Main has 55 codes, so CAP-062's REF_AMBIGUOUS makes 56.
Decision: an integration round now (cap-062-dev2, senior), before QE, so QE and Security review the merged tree. Merge main 9614e79 with a merge commit and resolve the three conflicts as declared test edits (registry list, codes group and count). The full gate runs after the merge.
