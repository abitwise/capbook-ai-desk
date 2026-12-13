---
id: 20261213T230634Z-software-engineer-claim-aa101d81
kind: claim
by: software-engineer
at: 2026-12-13T23:06:34.504Z
verified_by: 
confidence: UNKNOWN - verify
refs:
  - CAP-136
  - NFR-13
  - ADR-0016
  - ADR-0006
  - cap136-dev
  - 8e8cb5b9
  - e6a29227
  - branch:grugops/ticket-to-pr-CAP-136
supersedes: 
seal: sha256:e7602be5ceb50271b5f0cfe9e937aeaa6b2a3c3d6806ec009c0632383c11f41d
---

Test results as they ran. Host: Node v26.14.0, Linux, worktree /tmp/capdesk-cap136 at candidate 5b168f35. Every vitest run was under taskset -c 0. No suite lock was held, because the file is light (not on HEAVY_TEST_FILES).

- npm ci in the worktree: exit 0 (install-script warnings only, esbuild postinstall). Log: /tmp/claude-1000/s/316987055407/scratchpad/cap136-dev/npm-ci.log
- npx vitest run test/core/book/layout-names.test.ts: 3 of 3 passed, exit 0. Run before and after prettier, same result.
- npx prettier --check on the file: warned first (one wrapped line, one quote style). npx prettier --write applied. Check clean now.
- npx eslint on the file: exit 0.
- npm run typecheck (tsc --noEmit -p tsconfig.json): exit 0.
- Criterion 4, mutation a: EMPTY_DIRS line 70 "runs" to "ru:ns", in a throwaway detached worktree at 5b168f35. Result: 1 failed, 2 passed, exit 1. The character test names "ru:ns" and ".ru:ns.4242.capdesk-tmp". Log: /tmp/claude-1000/s/316987055407/scratchpad/cap136-dev/mut-a.log
- Criterion 4, mutation b: "Policy" added after "policy" in EMPTY_DIRS. Result: 1 failed, 2 passed, exit 1. The case test names "Policy", "policy", ".Policy.4242.capdesk-tmp" and ".policy.4242.capdesk-tmp". Log: /tmp/claude-1000/s/316987055407/scratchpad/cap136-dev/mut-b.log
- The throwaway worktree was reverted and removed. The candidate worktree is clean at 5b168f35.

Not run: the two candidate suite-lock runs (see the lock observation in this folder). The base counts are the batch 46 gate counts (340 files, 9084 tests, N=0; note de47744d), not re-run here.
