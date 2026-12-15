---
id: 20261215T075737Z-uat-planner-observation-a51211bb
kind: observation
by: uat-planner
at: 2026-12-15T07:57:37.861Z
verified_by: 
confidence: high
refs:
  - UAT-CAP-151
  - UAT-CAP-144
  - UAT-CAP-158
  - CAP-151
  - CAP-144
  - CAP-143
  - CAP-158
  - b8cbbaa0
supersedes: 
seal: sha256:f34889a4422515953cff1575cb1121550fe0a269d113c7458686d6c01cfa41ad
---

UAT packs drafted ahead of a Ready for UAT slot (task uat-prep3, uat-planner), committed on grugops/planning at **b8cbbaa0** (b8cbbaa0831e8b6128b04432b7d7b9d5781a9701). The board and ticket columns are unchanged. Accepting human for all three: the owner, Olger Oeselg. No agent signs.

| Pack | sha256 | Candidate | Worktree |
|---|---|---|---|
| memory-bank/plans/uat/UAT-CAP-151.md | 66c4e02b1310bcd961f56708959462c78e5d7ecb65fafd740b5dbfa03a9ef73d | d32c3710 | /tmp/capdesk-cap151 |
| memory-bank/plans/uat/UAT-CAP-144.md | 869f84e3aa55109a522a4a66132c1213fe732c3e3c8a678ca9e21ae55510bbc2 | 408e8b63 | /tmp/capdesk-cap144 |
| memory-bank/plans/uat/UAT-CAP-158.md | a1cf5522c8bf0936602602ea4f9e52518ee870327c298ca622f32dd5eb703f0a | 5335f2b4 | /tmp/capdesk-cap158 |

**Rehearsal, 2026-12-15 about 07:56Z, Linux, Node v26.14.0.** The git-only and log-only blocks were extracted from each pack as written and run from /tmp in sh (dash) and in bash. They were CAP-158 U1-U3, CAP-144 U1-U3 and CAP-151 U1-U4. Each output was diffed against the expected blocks, and all lines matched except U1's lock line, which printed "suite lock held" because the lock was held. All three worktrees: git status --porcelain was 0 before and after.

**Not rehearsed: suite lock held.** These are the vitest steps: CAP-158 U4 (six files) and U5 (optional hang), CAP-144 U4 (five files) and U5 (optional hang), CAP-151 U5 (parse-work-calibration.test.ts under the lock). The lock dir was present at 07:47Z, 07:50Z and 07:56Z, owner cap154-pr3 (since 05:28Z). No vitest ran in this task. Their expected lines come from the gate JSONs (gate-cap158, gate-cap144) and QE notes ffdaf3cd and cae8b7b2, and from the m151 candidate log for CAP-151. They are marked UNKNOWN - verify in the packs. CAP-151 U5's lock wrapper was checked against a stand-in lock dir with echo in place of vitest: a free lock was taken and released, and a held lock stopped with exit 3 and was left in place. The INT/TERM trap added afterwards is not rehearsed. zsh and macOS were not run.

**Trial merges (git merge-tree --write-tree, rc 0) onto local main 0206dfcb:** d32c3710, 408e8b63 and 5335f2b4. 5335f2b4 onto 408e8b63 is also rc 0. CAP-158's base 2b6378da is code-identical to main. Since CAP-144's base f77493e4, main changed 16 src files (QE G-1), none of its 5 test files. Since CAP-151's base aadbce40, main changed 33 code and test files, none under src/core/model, and vitest.config.ts gained one heavy entry.

**Owner items.**
- CAP-158: E-1..E-6 are UNSIGNED. The owner signs "CAP-158 E-1".."E-6" on a separate line, one commit per line (Split rule). The owner may rule on R-158-1: whether red or very slow legs count.
- CAP-144 (with CAP-143 as E-6): E-1..E-6 were already signed 2026-12-14 (Orchestrator note 49163123, "signing these, Olger"). The E-6 signature also accepted R-143-1. Nothing new to sign. CAP-143 closes when CAP-144 merges.
- CAP-151: A-E1..A-E4 were already signed 2026-12-14 (note 49163123). E-QE151-1 (QE G1, M9 survivor): the Orchestrator took option (a) under delegation, and the pack asks the owner to confirm (a) or choose (b).
- Each pack ends with the decision line: accept / accept with notes / hold, with name, date and shell.

The CAP-151 pack depends on logs in the session scratchpad /tmp/claude-1000/s/316987055407/scratchpad (m151/, b46/gate-gate-cap149, b46/gate-gate-cap151). If those are cleared, U3/U4 fall back to notes 541aebd2 and 09f4ea02 (pack L8).
