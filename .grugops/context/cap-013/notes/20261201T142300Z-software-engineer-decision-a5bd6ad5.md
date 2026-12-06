---
id: 20261201T142300Z-software-engineer-decision-a5bd6ad5
kind: decision
by: software-engineer
at: 2026-12-01T14:23:00.344Z
verified_by: 
confidence: high
refs:
  - CAP-013
  - ADR-0027
supersedes: 
seal: sha256:f6c7d6d92537e9f96350edbc8798cffd6159387e3ae9995625f362f477d4637e
---

CAP-013 (M0 strategy preset, passive core), software-engineer junior, subtask cap-013-dev. DONE: not pushed, not merged, in review for QE.

Branch grugops/ticket-to-pr-CAP-013 (worktree agent-a44ce1a79068bdad6). Base: local main 2f28161dedd2e460c819b495d7ecdbcc9a42eb00. Head: 2b8562c760b6e3f82f720511247d73407ec3e592.
- a8925d7 test(CAP-013): red. 19 tests, all 19 fail on base (preset files absent).
- 2b8562c feat(CAP-013): add the M0 passive-core preset. 19 of 19 pass.

Files (3, additions only): kit/presets/passive-core/policy.yaml, kit/presets/passive-core/strategy.md, test/kit/preset-passive-core.test.ts. No existing test changed. No owner item. No deviation from the Tech Lead plan (note 20261201T134720Z-tech-lead-decision-cd938cec).

Citation format (the plan names it; the ticket leaves it open): strategy.md holds S1 to S14, the ADR-0027 section 3 sentences verbatim, one `- S<n>: ` line each. policy.yaml holds the ADR-0027 section 2 values; each cited field line ends `# S<n>`; cash is in block style; schema cites none.

Gate at 2b8562c, CAP-099 form, shared suite lock held: npm ci, lint, typecheck, build and licence check all exit 0. Full run exit 0: 287 files, 8267 of 8267 passed, 0 failed, pending 0, todo 0, so N = 0. skip-integrity with --skip-count 0 exit 0. npm test alone exit 0 (287 files, 8267 of 8267).

Real binary: capdesk init on an empty directory, then policy validate on the preset, exit 0, "the policy is valid".

Mutation check: a swapped citation (S3 to S4) and a changed cap (country_max 0.50 to 0.55) each fail the test. The file was restored byte for byte.

Risk: a later schema 1 change fails criterion 1 by design; rebase the preset if CAP-010 changes.
Not checked: macOS and Node 24 (the CI matrix covers them). The country cap 0.50 is UNKNOWN - verify against the owner's funds (ADR-0027 section 4); the owner adjusts it at setup gate 1. The values are ADR-0027's and synthetic.
