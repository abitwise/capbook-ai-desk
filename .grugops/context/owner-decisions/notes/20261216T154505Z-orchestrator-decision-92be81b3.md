---
id: 20261216T154505Z-orchestrator-decision-92be81b3
kind: decision
by: orchestrator
at: 2026-12-16T15:45:05.662Z
verified_by: human:Olger Oeselg
confidence: high
refs:
  - CAP-161
  - d08c079f
supersedes: 
seal: sha256:fbcca1b9741cac05520a6ed661a93a5ef11ca4dbaa904cca22a75d6e38e43076
---

The Orchestrator showed the owner options for two CAP-161 criteria, with a recommendation for each, and asked, verbatim: "Do you approve 5A and 6B, and me merging CAP-161 into local `main` and pushing `main` to GitHub now?" The owner answered in chat, 2026-12-16, verbatim: "Criterion 5: A ; Criterion 6: B".

**Decision, criterion 5 (option A).** The one comment fix in `test/core/positions/csv-linear-qe.test.ts` (commit 79fa598d) is allowed. No other change to an existing test is.

**Decision, criterion 6 (option B).** The first hosted run must show 0 test timeouts on both legs. An UNDECLARED call at `--threshold 7500` opens a follow-up ticket and does not fail CAP-161.

**Merge and push.** The owner chose both recommended options and said nothing separate about the merge and the push. The Orchestrator reads both as covered: local merges and pushes of `main` are standing rules (note d08c079f), and the owner relaxed the GitHub ruleset for this purpose ("I relaxed protect-main ruleset on GitHub", 2026-12-16). Ruleset 29594940 now holds `deletion` and `non_fast_forward` only, read through `gh api`.

**Not decided.** The owner has not accepted CAP-161. Done needs that and a green hosted run.
