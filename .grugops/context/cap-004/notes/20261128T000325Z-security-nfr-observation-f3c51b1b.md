---
id: 20261128T000325Z-security-nfr-observation-f3c51b1b
kind: observation
by: security-nfr
at: 2026-11-28T00:03:25.906Z
verified_by: 
confidence: high
refs:
  - CAP-004
  - CAP-001
  - ADR-0016
  - ADR-0001
  - NFR-01
  - NFR-12
  - NFR-13
  - .github/workflows/ci.yml
  - test/ci/workflow.test.ts
  - test/ci/workflow-hardening.test.ts
supersedes: 
seal: sha256:811cc6adaf284a9d6527df784117d9e9f3a3b0746c3adfd8035da2b96366069b
---

Security/NFR result for CAP-004: PASS_WITH_RISKS (= PASS_WITH_ACCEPTED_RISKS). No required fix. Subtask cap-004-sec, Workflow 04 step 13, 2026-11-28. Accepted risks AR1-AR6 are in the decision note that goes with this one.

Reviewed read-only: 73c3bc8..f9a6599 on grugops/ticket-to-pr-CAP-004, isolated worktree, detached at f9a6599. Files: .github/workflows/ci.yml, test/ci/workflow.test.ts, test/ci/workflow-hardening.test.ts. Config: mode lean, ASVS L1, security.block_on high, compliance_regime []. No personal, financial or payment data is touched, so there is no Compliance Officer hand-off. NFRs reviewed: NFR-12 (licence gate in CI), NFR-13 and NFR-01 (matrix structure only; the runs are pending). Built on QE notes 20261127T235857Z-qe-e2e-observation-85b6c1e1 and 20261127T235904Z-qe-e2e-observation-e13140bf; not restated.

## Measured here
- `npm ci --ignore-scripts` then `npx vitest run test/ci`: 2 files, 19 tests pass (Node 26.12.1, Linux).
- `git ls-remote` on 2026-11-28: actions/checkout refs/tags/v7.0.1 and v7 = 3d3c42e5aac5ba805825da76410c181273ba90b1; actions/setup-node refs/tags/v7.1.0 and v7 = 949feb2413d6458794dcd2491c4babbbce0c15c1. Both equal the pins in the file and are the newest tags.
- action.yml at the pinned SHAs: both use `node24`. checkout `persist-credentials` defaults to true; the file sets false. setup-node `package-manager-cache` defaults to true.
- The setup-node v7.1.0 bundle (dist/setup/index.js at the pinned SHA), read:
  - Node comes from the actions/node-versions manifest, fetched from that repo's `main` branch, or from https://nodejs.org/dist. Both are HTTPS.
  - The download has no checksum or signature check. `verifyNodeVersion` only checks the version string.
  - `check-latest: true` makes it resolve the newest version in the line and download it when the runner's tool cache is behind. Without check-latest, any version that is not in the cache (24.11.0 is likely not) is downloaded the same way.
  - Automatic npm caching turns on only when package.json has a `packageManager` or `devEngines.packageManager` field naming npm. package.json has neither (checked), so no cache is restored or saved. No other cache exists in the workflow. No cache-poisoning surface today.
- Probe of the hardening test's expression allow-list regex `/\$\{\{([^}]*)\}\}/g` (scratch script): the line `name: node ${{ matrix.node }} / ${{ matrix.os }} ${{ format('{0}', github.token) }}` yields only ["matrix.node","matrix.os"], and contains neither `secrets.` nor `GITHUB_TOKEN`. An expression containing `}` is invisible to the check. The job `name` is the only free-text field that is not compared exactly (the run commands, step names, `with` inputs, runs-on and matrix are exact). See O1.

## Per-item ratings
1. A2a, no dependency install script in CI: CLOSED. The install is exactly `npm ci --ignore-scripts`. The tests refuse any npm ci/install/i without the flag and any `npm rebuild`. A2b (the ADR-0001 amendment and local enforcement) stays open with architect-design. It is not CAP-004's.
2. A3, licence gate after `npm ci` in the same job: CLOSED. The licence step comes after install in the one job. Step-level and job-level `if` and `continue-on-error` are forbidden by test, so a refused install stops the job before the licence step. QE showed that the checker alone passes a refused lockfile, so the ordering is load-bearing and it is locked.
3. A4, `npm audit` in CI: CAP-004 part CLOSED. `npm audit --audit-level=high` runs after install and matches block_on high. It omits no dev dependencies, which is stricter. Still open with architect-design: the ADR-0001 amendment for V15.1.1 remediation time frames and a minimum release age.
4. Action pinning: PASS. Full 40-hex SHAs, each equal to its tag (verified above). Only two actions, both first-party (actions org). Checkout has `persist-credentials: false`. Both are locked by test. The actions' code beyond action.yml and the setup download path was not reviewed (AR2).
5. Token permissions: PASS. Workflow-level `permissions: contents: read`, so every other scope is none. A job-level `permissions` key is forbidden by test (job keys are exact). No `secrets` context, no `github.token` and no GITHUB_TOKEN in the file. The token reaches only the two actions through their default `token` inputs, read-only. O1 is a test gap, not an exposure.
6. `check-latest: true`: ACCEPTED RISK (AR1). The Node download is not integrity-checked beyond TLS. This holds for any setup-node use, and check-latest only makes the download happen more often. ADR-0016 requires the latest of each line.
7. Triggers: PASS. `pull_request` (no filter, locked) and `push` to main. No `pull_request_target`, `workflow_run` or `issue_comment`. Fork PRs get a read-only token and no secrets. A fork can edit the workflow inside its own PR, so the structure tests guard reviewed changes, not forks (AR5).
8. Script-injection surface: PASS. The only expressions are matrix.node and matrix.os. Their values are literals in the file. No `run` line holds an expression (the run commands are exact). Nothing from github.event.* is read.
9. Live-advisory audit flakiness: ACCEPTED RISK (AR4). The ticket accepts it.
10. Concurrency: no group. No security impact. Superseded runs use minutes. Dropped in the plan. Folded into AR5 (runner abuse).
11. Timeouts: PASS. `timeout-minutes: 20` per job, locked to (0, 30].
12. Cache poisoning: PASS today. No cache: no `cache` input, and no packageManager field to trigger auto-cache. Latent: adding a `packageManager` field to package.json would silently turn on npm caching (restore plus a post-step save). The impact is low, because `npm ci` checks each tarball against the lockfile sha512. See O2.
13. Artifacts and publishing: none. No upload, no release, no deploy. The CI output is pass or fail only.

## ASVS L1 (only the items this change touches)
- V15.2.1 PASS on enforcement: audit high runs in every job. The local run shows 0 vulnerabilities (QE).
- V12.2.1 PASS by code read: the npm registry, nodejs.org and GitHub downloads are all HTTPS.
- V15.1.1 still FAIL (documentation). Accepted in cap-001 note 20261127T232719Z-security-nfr-decision-3a508e9c (A4). It is not closed by CAP-004.
- V13.4.1 N/A: CI deploys nothing.

## Optional hardening (not required; none blocks)
- O1 (test, owner qe-e2e): assert the job `name` equals `node ${{ matrix.node }} / ${{ matrix.os }}` exactly. Or assert that the count of `${{` equals the number of allow-listed matches. Either closes the brace gap shown above.
- O2 (workflow, owner tech-lead): set `package-manager-cache: false` on setup-node, or add a test that package.json has no `packageManager`/`devEngines.packageManager`. Then a future package.json edit cannot turn caching on unseen. The hardening test's exact `with` check would need the same edit.
- O3 (GitHub settings, human owner): restrict allowed actions to the actions org and turn on the "require full-length commit SHA" Actions policy. Set default workflow permissions to read. Require approval for fork PRs from outside contributors. Each is UNKNOWN - verify.

## Only real CI can prove (needs a human push; checkpoints.open_pr is block)
- GitHub accepts the workflow schema (no actionlint here).
- 5 statuses with the planned names. The resolved Node per cell: 24.11.0 exact, and 24.x and 26.x the latest of each line.
- In the "Set up job" log, the GITHUB_TOKEN Permissions block shows Contents: read and nothing else.
- No cache restore or save line appears in the setup node step or its post step.
- Every gate passes after `npm ci --ignore-scripts` on macOS (esbuild without its postinstall), which is UNKNOWN - verify.
- The failure halves of criteria 2, 3, 5 and 6.
- That no install script ran is shown by structure, not by the log (QE R1).

## main is unprotected
host-protection exit 1, per the QE note. Until the owner decides on required status checks (open question), a red CI status is advisory and does not block a merge. AR6.

Board: Security/NFR result allows In Security/NFR -> Ready for UAT. The board was not edited (per instruction); the Orchestrator makes the move.
