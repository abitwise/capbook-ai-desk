---
id: 20261130T193818Z-security-nfr-decision-21c07b81
kind: decision
by: security-nfr
at: 2026-11-30T19:38:18.588Z
verified_by: 
confidence: high
refs:
  - CAP-102
  - CAP-099
supersedes: 
seal: sha256:5cbb814891ed97b87a76ad8ec4040990e36b2a076993385b9f37841ea8da1715
---

CAP-102 Security/NFR result (cap-102-sec). **Verdict: PASS_WITH_RISKS.** There is no required fix, so CAP-102 can move In Security/NFR -> Ready for UAT. Nothing reaches block_on high. All risks are INFO, except G2, which is LOW (accepted). Two things are still open before merge, and neither is a Security fix: the owner's sign-off by name on E-1..E-4, and the first CI run.

Reviewed read-only: `git diff 898d3c3..e84e87e` (12 files). The only non-test files are .github/workflows/ci.yml and scripts/check-test-totals.mjs. There is no src/ change and no new npm dependency. The probes ran in a detached scratch worktree of e84e87e, which has since been removed. Host Linux, uid 1000, Node 26.12.1, vitest 5.1.2. Every probe ran under `timeout -s KILL 300` with `--max-old-space-size=4096`.

Inputs, pulled per Workflow 16:
- the CAP-102 ticket, including the Orchestrator's stopping rule in its board notes;
- CAP-099 Security/NFR note fe3a2acf;
- the cap-102 notes: TL 767627f6, engineer b1ad9326 and QE 64baf742.

Config: lean, ASVS L1, block_on high, compliance_regime []. No personal, financial, health or payment data is involved, so there is no Compliance hand-off.

## (1) CI supply chain
- **Pins verified against upstream** (`git ls-remote --tags` and the GitHub API, read-only). Both tags are lightweight and point straight at a commit. Each is the repo's latest release (published 2026-10-07 by tunc-d, not a prerelease). Each commit is a GitHub-verified (signed) merge commit and is identical to `main` HEAD of its repo (compare status "identical", 0 ahead and 0 behind).
  - upload-artifact v7.0.2 = cf430e030ddbb5b0abf93d22962f4752f3646cd9, a merge of PR #822 "prepare v7.0.2 release". The floating tag v7 points to the same commit.
  - download-artifact v8.0.2 = 9000827ccba6bdab643e8b6fd33ac0654aef8333, a merge of PR #493. The floating tag v8 points to the same commit.
  - So the two SHAs are the official tags, not commits from a fork in the repo network.
- **Inputs, read from action.yml at each SHA.** Both actions are `node24` JS actions with bundled dist and no nested actions.
  - Upload: `path: test-total.json`, a single file. `include-hidden-files` defaults to false. `if-no-files-found: error` fails closed. `overwrite: true` only replaces the same leg's artifact within the run. `retention-days: 1` is the minimum.
  - Download: `pattern` plus `path`, `merge-multiple` false. `github-token`, `repository` and `run-id` are NOT set, so it reads only the current run's artifacts. `digest-mismatch` defaults to error.
- **Permissions: `contents: read` is enough, and no write token is exposed.**
  - Uploading and downloading within one run uses the runner's job runtime token, not GITHUB_TOKEN. GitHub's docs say a token is needed only for another repo or another run. `UNKNOWN - verify` on the first CI run, where I expect a pass.
  - The workflow token stays `{contents: read}`, pinned by workflow.test.ts:129 and test-totals-ci. There is no job-level `permissions`, which the key pins refuse.
  - The repo default workflow permission is "read" (measured via the API).
  - There are no secrets. The hardening test allows only `matrix.node` and `matrix.os` expressions.
  - The totals job checks out with `persist-credentials: false` and runs no `npm ci`, so no dependency code runs there.
- **Artifact poisoning: none crosses a trust boundary today.**
  - The triggers are exactly `pull_request` and `push: [main]`, pinned by workflow.test.ts:121-125 and test-totals-ci. `pull_request_target` is refused explicitly, and there is no `workflow_run`.
  - A fork PR runs its own workflow file, with a read-only token and no secrets. Its totals job runs that same PR's check script on that same run's artifacts.
  - So a fork can fake its own total, but it could just as well delete the job. No privileged consumer trusts the artifact. The defence is diff review (see S5).
  - Re-run behaviour, measured by reading the action inputs: a second artifact name in the same run cannot collide with a leg name except through the matrix, which is pinned to 5 distinct pairs. checkTotals refuses any unexpected record directory.
- **Retention.** The content is `{"total":N}`, and the repo is public (measured), so anyone signed in can read it for 1 day. Nothing in it is sensitive. QE G7 (an expired record means a re-run of failed jobs goes red with "missing") fails closed. I agree.

## (2) The stopping rule on QE G2 and G1
- **G2 (`vitest run . -t .`): CONFIRMED.** It meets both conditions of the rule.
  - It needs a visible edit. The unit step is pinned to `npm test` (workflow.test.ts:66-74), and since e84e87e package.json `test` is pinned to `vitest run --coverage` (QE test). So the edit also breaks a test.
  - The gate's JSON count catches it. Probe P1 (planted computed skip, file filter plus `-t .`, guard plus JSON reporters, GITHUB_ACTIONS=true): exit 0, no guard line, but JSON numPendingTests 1 and total 2. The Orchestrator's gate run uses no filter (AGENTS.md:85), so N counts the skip there as well.
  - Rating: LOW, accepted, no ticket.
  - QE G3 (an empty or newline-only name under `-t .`) is the same class and needs the same `-t` edit. INFO, accepted.
- **G1 (more empty-registration forms): I agree with the outcome but not with the reason.** Accept it with a review grep, not a ticket. But G1 does NOT meet the rule's second condition.
  - These forms register nothing, so there is no skip for the JSON to count. numPendingTests is 0. The cross-leg total does not see them either, because the total is the same on every leg.
  - It is acceptable for a different reason. Each form is a literal visible in the diff, in the same class as R-3b. It is LOW, with 0 instances in test/ at e84e87e. The review grep below catches every one of the 14 planted forms.
  - The Orchestrator should not cite the JSON condition for G1. Optional, owner Tech Lead: add the QE G1 forms to test/build/no-empty-registration.test.ts the next time that file is touched. That is not a ticket.

**Review greps.** Run them at review, in the PR checkout, with `BASE=main`. Every hit is read by a human. Each was checked against 18 planted `+` lines and 7 negatives: every planted line is hit and no negative is.
- **RG1 (G1, empty or aliased registration).** On the whole test/ tree at e84e87e, read as added lines, it gives 1 hit: the planted string at test/build/orphan-tests.test.ts, which is expected.
  ```
  git diff -U0 "$BASE"...HEAD -- test | grep -nE '^\+.*(\b(it|test|describe|suite|bench)(\s*\.\s*\w+)*\s*\.\s*(each|for)\s*\(\s*\[\s*\](\s*as\b[^)]*)?\s*\)|\bsuite(\s*\.\s*\w+)*\s*\(|\bdescribe(\s*\.\s*(concurrent|sequential|shuffle))*\s*\(\s*("([^"\\]|\\.)*"|'"'"'([^'"'"'\\]|\\.)*'"'"'|`[^`]*`|[A-Za-z_$][A-Za-z0-9_$.]*)\s*(,\s*(\{\s*\}|null|undefined)\s*)?,?\s*\)|import\s*\{[^}]*\b(it|test|describe|suite)\s+as\b|for\s*\(\s*(const|let|var)\s+\w+\s+of\s+\[\s*\]\s*\))'
  ```
- **RG2 (G2, a filter or reporter edit to the CI test command):**
  ```
  git diff -U0 "$BASE"...HEAD -- package.json .github | grep -nE '^\+.*(vitest|"test"\s*:|\s-t(\s|=|$)|--testNamePattern|--reporter|--project|--config)'
  ```
- **RG3 (G3, an empty test name).** On the tree at e84e87e it gives 0 hits.
  ```
  git diff -U0 "$BASE"...HEAD -- test | grep -nE '^\+.*\b(it|test)(\s*\.\s*\w+)*\s*\(\s*(""|'"''"'|``|"\\n")'
  ```
- **RG4 (G4, a total tamper).** Any hit outside the CAP-102 files test/helpers/skip-guard.ts, scripts/check-test-totals.mjs and test/build/test-totals*.test.ts needs a reason.
  ```
  git diff -U0 "$BASE"...HEAD -- test scripts | grep -nE '^\+.*(test-total|detached\s*:|\.unref\s*\(|GITHUB_ACTIONS)'
  ```
- **RG5 (artifact trust and CI token).** Any hit, or any new workflow file, needs Security/NFR.
  ```
  git diff --name-status "$BASE"...HEAD -- .github/workflows; git diff -U0 "$BASE"...HEAD -- .github | grep -nE '^\+.*(workflow_run|pull_request_target|download-artifact|upload-artifact|actions/cache|cache:|github-token|run-id|permissions|retention-days|secrets)'
  ```

## (3) QE G4: a detached process fakes its leg's total
**Rating: INFO. Accepted with RG4 and no ticket. Owner: the human owner, as the reviewer at merge.**
- The stopping rule's JSON clause does not apply here, because the local gate makes no cross-leg comparison.
- QE's measurement carries over to CI. A GitHub-hosted runner kills orphan processes only at job end, so a detached child that a test spawns outlives `npm test` and can rewrite test-total.json before the upload step.
- Why INFO:
  - it is adversarial only, and needs a deliberate visible edit (spawn, detached, and the file name);
  - an author able to write it could edit ci.yml or the script directly, and both are reviewed;
  - the control exists to catch an *accidental* platform-conditioned registration, which a detached rewrite cannot be.
- Checked for an accidental clobber: every child vitest run in test/ (root-guard, skip-guard, skip-guard-qe, planted-vitest) passes env {PATH, HOME} only, so it writes no total. Child runs that use a temp root write to that root. The parent's onTestRunEnd writes last.
- The totals job is a fresh checkout, so tampering in a gates job cannot touch the comparison script.

## (4) QE G6: branch protection (exact recommendation for the owner)
Measured via the read-only API today: `main` is NOT protected (GET branches/main/protection returns 404 "Branch not protected"), the repo has 0 rulesets, it is public, and fork-PR approval is set to first_time_contributors.

GitHub's docs say a job skipped because a job it `needs` failed "is skipped and may not block merging". A required "test totals" alone would therefore pass when a leg fails. Recommendation, owner the human owner:
- Add one branch ruleset on the default branch, enforcement Active, with an empty bypass list.
- Required status checks: these 6, each restricted to the GitHub Actions app as source, so that a commit status with the same name from another source cannot satisfy it. They are the job `name:` values as GitHub renders them, and must be typed exactly:
  1. `node 24.11.0 / ubuntu-latest`
  2. `node 24.x / ubuntu-latest`
  3. `node 24.x / macos-latest`
  4. `node 26.x / ubuntu-latest`
  5. `node 26.x / macos-latest`
  6. `test totals`
- Turn on "require branches to be up to date" (strict), so the totals compared are those of the merge result.
- Block force pushes and deletions.
- API form: `gh api -X POST repos/<owner>/<repo>/rulesets --input <file>`, with this body:
  ```json
  {"name":"main","target":"branch","enforcement":"active","conditions":{"ref_name":{"include":["~DEFAULT_BRANCH"],"exclude":[]}},"rules":[{"type":"deletion"},{"type":"non_fast_forward"},{"type":"required_status_checks","parameters":{"strict_required_status_checks_policy":true,"required_status_checks":[{"context":"node 24.11.0 / ubuntu-latest","integration_id":15368},{"context":"node 24.x / ubuntu-latest","integration_id":15368},{"context":"node 24.x / macos-latest","integration_id":15368},{"context":"node 26.x / ubuntu-latest","integration_id":15368},{"context":"node 26.x / macos-latest","integration_id":15368},{"context":"test totals","integration_id":15368}]}}]}
  ```
  - 15368 is the GitHub Actions app id: `UNKNOWN - verify`. In the UI, choose "GitHub Actions" as the source instead.
- Consequences:
  - With required checks on, a direct push of local main is refused unless that commit already has the 6 green checks. The landing path becomes push branch -> PR -> green -> merge.
  - Adding a "require a pull request" rule is the owner's choice.
  - If a matrix leg or a job name ever changes, this list must change in the same PR. Otherwise the old name stays "expected" and blocks every merge, which fails closed.
- Do NOT fix G6 with `if: always()` or `!cancelled()` on totals. It breaks the hardening expression rule, and requiring the 5 legs is the correct fix.
- This gap predates CAP-102 and is not caused by it. AGENTS.md:129 names branch protection as the hard floor, and it is not in place.

## (5) E-1..E-4: my view for the owner's sign-off
**I recommend signing all four.**
- Each one still pins an exact list and adds exactly one named item. None widens to a pattern.
- The 40-hex check (workflow.test.ts:111-113) and the 6-line `uses:` count in test-totals-ci cover the new action. The permissions pin, the trigger pin and the expression rule are untouched.
- E-3 removes "no `uses` after step 2". Its own comment says that pin was about setup ordering, not a security floor, and the ordering claim is kept.
  - The security effect: an action now runs after repo code and devDependencies have run in the gates job (`npm test`), and that code could rewrite the action's on-disk dist, which holds the job runtime token.
  - That is no new capability. On a hosted runner, any step can already reach the runtime token through passwordless sudo and the worker process.
  - The worst impact is faking this run's own artifact (G4). The workflow uses no cache to poison and no secrets.
  - Keep it that way. No `actions/cache` and no setup-node `cache:` in gates; both are pinned today by E-2's exact action list and the exact setup-node inputs in the hardening test.
  - The totals job's setup-node `with` is not pinned exactly (INFO, S6).
- If the owner declines, drop 2657e1d whole. R-3a then needs criterion 8B, which is not built, so the ticket cannot pass UAT on R-3a until it is.

## Required fixes
None.

## Risks (accepted, with owners)
- S1 INFO, the human owner: `main` is unprotected, and G6 means the totals job alone would not block a merge. Apply the (4) ruleset. It predates CAP-102.
- S2 INFO, Tech Lead: G1 forms. Use RG1. Optionally extend the R-3b regex when that file is next touched. Not covered by the JSON clause (see (2)).
- S3 LOW for G2 and INFO for G3, accepted under the stopping rule. Owner: the Orchestrator (gate form unchanged), using RG2 and RG3.
- S4 INFO, the human owner as reviewer: G4, using RG4.
- S5 INFO, the human owner: no test pins the set of workflow files. A future `workflow_run` or `pull_request_target` workflow that downloads these artifacts would let a fork poison a privileged job. Use RG5, and send any new workflow to Security/NFR.
- S6 INFO, Tech Lead:
  - the totals job's setup-node inputs are not pinned exactly;
  - the upload step's input set is not pinned exactly (QE G8);
  - a `.gitignore` entry for test-total.json is recommended (QE G5).
- S7 INFO, Tech Lead: SHA pins get no automatic security updates, and no Dependabot config exists. This predates CAP-102 and also covers checkout and setup-node. Re-resolve the pins when GitHub publishes an advisory.
- S8 `UNKNOWN - verify`, owner Orchestrator/QE on the first CI run after the owner pushes. The open questions:
  - whether the artifact actions run under `contents: read` (expected yes);
  - whether all 5 legs report the same total;
  - whether the required-check names match (4).

  If an artifact step fails on permissions, the fix needs Security/NFR review. The candidate is `actions: read` on the totals job only. Do not widen the workflow token.
- QE G10 (false positives in R-3b) and the engineer's residuals 1-8: INFO. I agree with QE's ratings. Each fails red or is visible in the diff.

ASVS L1: the change has no authentication, session, access-control, user-input, crypto, data or logging surface, so those items are N/A. The evidence is the file list above. Supply-chain and configuration items are covered by (1).

No board or ticket edit. The scratch worktree is removed, and none of my processes is running.
