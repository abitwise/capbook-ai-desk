---
id: 20261207T234041Z-qe-e2e-observation-5deab58b
kind: observation
by: qe-e2e
at: 2026-12-07T23:40:41.927Z
verified_by: 
confidence: high
refs:
  - memory-bank/plans/tickets/CAP-126.md
supersedes: 
seal: sha256:1d2b502d336aad66f967e48d10f5938b7c9e40d9f74111fc7aab4c480adf20ac
---

# cap-126-qe: criteria 1-6, 8, 9 at 8b54ae42 (commands run)

QE detached worktree /tmp/capdesk-cap126-qe at 8b54ae42 (removed afterwards), base 7941ea4c. Node v26.12.1, npm 11.20.0, Linux. 2026-12-07, 22:58-23:00Z. Engineer claim bfbee477 checked independently, not copied.

- C1 PASS. `git diff --stat 7941ea4c HEAD`: 1 file, package-lock.json, 3 insertions(+), 3 deletions(-). The diff is only `node_modules/minimatch` version 11.0.9 -> 11.0.10, resolved -> minimatch-11.0.10.tgz, integrity -> sha512-L3/cjhQ5E6lft0VCp/2mO3Ic74RnutKy3rz7iGwp/6w1hKcO262g2rbfacFyw6eBig5OdI0nu5PpuA0/WQs9Tw== (same as the BA/PM probe and as `npm view minimatch@11.0.10 dist.integrity`). One commit on the base: 8b54ae42.
- C2 PASS (node -e on the head lockfile): version 11.0.10, outside >=11.0.6 <=11.0.9; dev true; license BlueOak-1.0.0; exactly one minimatch key in packages; dependencies {@isaacs/nonrecursive-glob-match ^1.1.0, brace-expansion ^5.0.12}, the same as at base; dependants eslint 10.16.0 ^11.0.5, @eslint/config-array 0.23.7 ^11.0.5, @typescript-eslint/typescript-estree 8.74.0 ^11.0.1, all dev true.
- C3 PASS. `npm view minimatch time --json` at 22:58:10Z: 11.0.10 2026-11-30T19:39:15.988Z; 11.0.11 2026-12-07T18:05:48.731Z (under 7 days, so not resolvable, R-126-4 does not fire). `npm config get min-release-age` = 7. The engineer note records run time 22:27:11Z and the exact command with no release-age flag; the commit time is 22:27:15Z. `git diff 7941ea4c HEAD -- .npmrc` empty. Independent reproduction: copies of 7941ea4c package.json, package-lock.json and .npmrc in the scratchpad, `npm update minimatch --package-lock-only --ignore-scripts` at 22:58:11Z exited 0, and the resulting lockfile is byte-identical (cmp) to the head lockfile.
- C4 PASS (network): after `npm ci --ignore-scripts`, `npm audit` exit 0 "found 0 vulnerabilities"; `npm audit --audit-level=high` exit 0 "found 0 vulnerabilities"; `npm audit --json` metadata: info 0, low 0, moderate 0, high 0, critical 0. Negative control on the base lockfile (`npm audit --package-lock-only`): exit 1, "minimatch 11.0.6 - 11.0.9 ... GHSA-3924-r96c-gp9w ... 1 low severity vulnerability"; at --audit-level=high exit 0.
- C5 PASS. `rm -rf node_modules dist coverage`, `npm ci --ignore-scripts` exit 0. `npm ls minimatch` exit 0: eslint@10.16.0 > minimatch@11.0.10; @eslint/config-array@0.23.7 > minimatch@11.0.10 deduped; typescript-eslint@8.74.0 > @typescript-eslint/typescript-estree@8.74.0 > minimatch@11.0.10 deduped. `npm ls --all --parseable` gives one install path, version 11.0.10.
- C6 PASS. `node scripts/check-licences.mjs` -> "check-licences: ok (package-lock.json)", exit 0. Licence: lockfile BlueOak-1.0.0; `npm view minimatch@11.0.10 license` BlueOak-1.0.0; installed package.json BlueOak-1.0.0.
- C8 PASS. No .claude/worktrees in the tree, so plain lint: `npm run lint` exit 0 (10 s), `npm run typecheck` exit 0 (4 s), `npm run build` exit 0 (1 s).
- C9 PASS. `git diff 7941ea4c HEAD -- .github .npmrc test vitest.config.ts package.json eslint.config.js tsconfig.json tsconfig.build.json scripts src`: 0 lines. No file under src or test mentions minimatch.
