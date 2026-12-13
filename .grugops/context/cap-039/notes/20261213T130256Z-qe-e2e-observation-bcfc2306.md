---
id: 20261213T130256Z-qe-e2e-observation-bcfc2306
kind: observation
by: qe-e2e
at: 2026-12-13T13:02:56.126Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - ADR-0031
  - ADR-0005
  - ADR-0028
  - branch:grugops/qe-CAP-039
  - commit:1e36a425
  - branch:grugops/ticket-to-pr-CAP-039
  - commit:9beae704
  - 20261213T130300Z-orchestrator-decision-d1745330
  - test/core/adapters/claude-code-qe.test.ts
  - test/core/adapters/role-reader.test.ts
  - test/core/adapters/claude-code.test.ts
supersedes: 
seal: sha256:fe7eede4fe044c70bbc6625bc5676b3b3eec77d88ed1c33aca66e688fb4819f1
---

# QE/E2E: CAP-039 runs as they ran (cap039-qe, 2026-12-13, Node v26.14.0)

Every vitest run was a single file under `taskset -c 0 timeout 300`, in worktree /tmp/capdesk-cap039-qe. No full suite (CAP-140 holds the suite lock), no build, no coverage run, and no background process left.
- **Probe** (scratch file, deleted, never committed): 2 runs of one exploratory test that logged reader and generator results on edge inputs. The results are in the claim note.
- **test/core/adapters/claude-code-qe.test.ts**: first run 38/38 pass. A mutation run (kit.ts `PLAIN_VALUE` widened to accept `0x`/`.`/`+`/capitals) gave 10 failures as expected: 7 strict cases, leading-zero, octal, and the form test. kit.ts was restored with `git checkout`. After the title-order fix: 38/38 pass.
- Re-run on the QE branch: test/core/adapters/role-reader.test.ts 52/52, test/core/adapters/claude-code.test.ts 47/47, test/build/orphan-tests.test.ts 26/26, test/build/invisible-chars.test.ts 8/8. 0 skipped in every run.
- `npm run typecheck` x1: exit 0. `npx eslint test/core/adapters/claude-code-qe.test.ts` x1: exit 0. Prettier applied.
- **Coverage**: not measured. Lean mode, so no threshold is enforced, and no coverage run was allowed. `UNKNOWN - verify` at the gate run.
- **Flaky risk**: low. All tests are pure in-memory, plus `git ls-files` and file reads. Criterion 2 (engineer's file) reads `git ls-files --others --exclude-standard`, so a stray untracked `.claude/agents/capdesk-*` or `SKILL.md` in a developer's tree fails it. A symlinked `node_modules` shows as untracked (the `node_modules/` ignore rule matches directories only) but does not trip it.
- **Test data**: all fixtures are in-test strings or `=== <path> ===` records. No discoverable harness file was written.
