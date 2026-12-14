---
id: 20261214T231743Z-software-engineer-observation-3efa06e9
kind: observation
by: software-engineer
at: 2026-12-14T23:17:43.287Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - c0910502
  - 97cda017
  - a89733b7
  - 4264ee5e
supersedes: 
seal: sha256:ca3c0a5863fa95410b10a5197f94b0f8a6a8c46d1fe44cdfdbed8d29bb92201f
---

(Published as an observation: an artifact-ref needs a gate_run, and no gate has run at this head yet; the Orchestrator re-gates.) CAP-154 F1 fix (cap154-fix). Branch grugops/ticket-to-pr-CAP-154, new head c0910502 (parent 97cda017). Worktree /tmp/capdesk-cap154, clean, not pushed.

The diff touches one file, test/build/gate-tier.test.ts: 10 lines added and 10 removed, with prettier reflow.
- c3, c5 and c6 now pass `""` as githubActions. `""` means "not CI"; an explicit `undefined` takes the default, process.env.GITHUB_ACTIONS.
- c4 also passes `""`. It now asserts the non-CI message `names "<name>", which is not on T1_GATED_FILES`, not just the bare name, so it passes for the right reason.
- A 2-line comment at the top of the describe gives the why.
- c2, c7, c8 and c9 are unchanged. vitest.config.ts (E-1) and scripts/gate-tier.mjs are unchanged, as the Orchestrator's option (a) requires (note 4264ee5e).
