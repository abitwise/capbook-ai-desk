---
id: 20261128T000329Z-security-nfr-decision-62cb9311
kind: decision
by: security-nfr
at: 2026-11-28T00:03:29.990Z
verified_by: 
confidence: high
refs:
  - CAP-004
  - CAP-001
  - ADR-0016
  - ADR-0001
  - NFR-12
  - .github/workflows/ci.yml
supersedes: 
seal: sha256:fa0c2def5eeded382dfaf63b912ab47feeea93ac5a92038062f2eabe6b4bbeaf
---

Security/NFR accepted risks for CAP-004 (subtask cap-004-sec, 2026-11-28, head f9a6599). This goes with the result observation in cap-004 (PASS_WITH_RISKS).
- Each risk below names a role owner.
- The human owner confirms them at the merge decision. This note does not claim that confirmation.
- None of them is high severity under security.block_on high. None blocks CAP-004.

AR1. Node download integrity (setup-node v7.1.0 with `check-latest: true`).
- Fact (pinned bundle read): Node comes over HTTPS from the actions/node-versions manifest, fetched from that repo's mutable `main` branch, or from nodejs.org/dist. There is no checksum or signature check. check-latest makes a fresh download happen whenever the runner's tool cache is behind the line.
- Reason:
  - The trust root is GitHub (the actions org that also ships the runner images and both actions) plus TLS to nodejs.org.
  - CI holds a read-only token and no secrets.
  - CI publishes and deploys nothing, so a tampered Node could only falsify a pass or fail result. It could not ship code.
  - ADR-0016 requires the latest of each line.
- Revisit: when any workflow publishes a release or holds a secret. Then verify SHASUMS256 against the Node release keys, or use a pinned tool cache.
- Owner: architect-design (ADR-0016).

AR2. The third-party action code was not reviewed beyond action.yml and the setup download path.
- Fact: both pins are immutable SHAs equal to the newest tags (git ls-remote, 2026-11-28). Both actions are first-party (actions org).
- No update automation exists (Dependabot was dropped in the plan), so the pins age by hand.
- Owner: tech-lead (pins are bumped in a PR that records tag = SHA).

AR3. Dev-dependency code runs in CI despite `--ignore-scripts`.
- Fact: `--ignore-scripts` closes install hooks only. eslint, typescript-eslint, tsc, vitest, vite and esbuild run their code in the lint, typecheck, unit and build steps.
- Bound: contents read only, `persist-credentials: false`, no secrets, no cache, no artifact upload, no publish.
- A compromised dev dependency could read public code, use runner minutes, and falsify a result.
- Supply-chain controls: the lockfile sha512, npm audit, and the pending ADR-0001 minimum release age (cap-001 A4).
- Owner: architect-design (ADR-0001).

AR4. The live-advisory `npm audit` can go red without a code change.
- Causes: a new advisory, which is the intended signal and is accepted in the ticket test notes; or a registry or audit endpoint outage, where the step fails closed.
- A high advisory with no fix available blocks every PR until there is an override or a documented exception. The remediation rule is the open ADR-0001 V15.1.1 amendment (cap-001 A4).
- Owner: release-manager (NFR-12, CI gates).

AR5. Fork PRs and runner abuse.
- Fact: a fork PR runs its own copy of the workflow (`pull_request` uses the PR head), with a read-only token and no secrets. The structure tests guard reviewed changes. They do not guard forks.
- A fork could burn minutes, including 2 macOS jobs per push. No concurrency group cancels superseded runs.
- The mitigation is the repository's fork-PR approval setting: UNKNOWN - verify, a human GitHub setting.
- Owner: release-manager, with the human owner holding the setting.

AR6. `main` is unprotected (host-protection exit 1).
- The five statuses are advisory until required status checks are set.
- The ticket problem statement ("must block a merge") is met technically only after the owner's open branch-protection decision.
- If required checks are set later, they are named per matrix cell (`node 24.x / macos-latest` and so on), so a matrix change also renames the required checks.
- Owner: the human owner (open question). Role owner: release-manager.

Carried, not closed by CAP-004 (from cap-001 note 20261127T232719Z-security-nfr-decision-3a508e9c): A2(b), the ADR-0001 install-script rule and local enforcement; and A4's ADR-0001 amendment (V15.1.1 remediation time frames, minimum release age). Owner: architect-design.
