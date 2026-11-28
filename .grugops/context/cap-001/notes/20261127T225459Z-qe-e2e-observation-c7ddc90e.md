---
id: 20261127T225459Z-qe-e2e-observation-c7ddc90e
kind: observation
by: qe-e2e
at: 2026-11-27T22:54:59.078Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0002
  - ADR-0001
  - NFR-08
  - NFR-09
  - NFR-12
  - eslint.config.js
  - scripts/check-licences.mjs
supersedes: 
seal: sha256:8a3635e98307fb959fee05417811d6a158917eb86dfc413d3080969acea12170
---

QE/E2E verdict for CAP-001: BLOCKED_NEEDS_FIX. All five acceptance criteria hold as written, and the four mandatory gates are green. The block comes from one review item that ADR-0002 assigns to this review, and from two holes in the licence and dependency gate's fail-closed floor. All three are agent-fixable product or config changes for the Software Engineer. QE did not change product code or config. Head under test: 73fc22e, plus QE tests 7a2f0e4.

Gaps to fix (blocking):
1. ESLint ignores all of `tools/`, not only `tools/grugops/`. ADR-0002 rule 2 (gf-arch6) says this one-line correction belongs to the CAP-001 review.
   - Repro: a scratch file tools/capdesk-probe/x.js holding `Date.now()` and an undefined call gets "File ignored because of a matching ignore pattern".
   - Fix: in eslint.config.js global ignores, change `"tools/"` to `"tools/grugops/"`.
   - Verified safe without editing the repo: a scratch config that imports the real eslint.config.js and swaps only that pattern makes `eslint .` exit 0, and `--print-config tools/foo.js` returns a config.
2. The licence gate fails open on a lockfile with no `packages` map. scripts/check-licences.mjs uses `lock.packages ?? {}`.
   - Repro: `{}` as package-lock.json, or a lockfileVersion 1 file that lists a package only under `dependencies`, beside a valid package.json. Both give "check-licences: ok" and exit 0.
   - This breaks the Tech Lead floor: the gate fails closed, and a missing licence must never pass.
   - Fix: refuse, with exit 1 and a readable line, when `lockfileVersion` is below 2 or `packages` is missing or not an object. Add a test for each case.
3. The runtime-dependency check reads only `dependencies`.
   - Repro: package.json with yaml and zod in `dependencies`, plus `optionalDependencies: {fixture-extra-opt}`. The check exits 0.
   - npm installs optional dependencies for users, so this bypasses NFR-09 and the intent of criterion 4 ("a third runtime dependency").
   - Fix: also check `optionalDependencies`, `peerDependencies`, `bundleDependencies` and `bundledDependencies`. Each must be empty or absent, or its names must fall within yaml and zod. Add a test.

Residuals (non-blocking; for Security/NFR and the Architect):
4. Lint bypasses of the rule-2 bans:
   - `globalThis.Date.now()` and `globalThis.fetch` are not flagged in any src/core tier. The second is an NFR-08 fetch bypass.
   - .mts and .cts files under src/core match no config block, so `eslint .` never lints them. tsc still compiles one that a .ts file imports.
   - Dynamic import() and createRequire stay open, as the Tech Lead plan already flagged.
   - Cheap closes: add `{object: "globalThis", property: ...}` entries, and widen the tier globs to `**/*.{ts,mts,cts}`.
5. A missing lockfile, or a missing package.json beside it, gives a raw Node stack trace with exit 1. That fails closed but is not readable. Low.
6. npm ci warns that esbuild@0.28.2's postinstall is not approved by allowScripts. The tools run without it.
7. `npm pack` ships 565 files (memory-bank, tools, tests). The plan dropped the `files` field to M7 on purpose, so this is not a gap now.

Human-only gate items (not agent-fixable; the agent did not touch them):
- skip-integrity exit 2: `.grugops/test-skips.md` does not exist. The measured skip count is 0. Per Workflow 05, any result other than exit 0 is human-only, and a human creates or owns that registry.
- host-protection exit 1: branch main is unprotected on the git host.

Security/NFR: trigger it. This change brings in the whole supply chain (195 packages, the licence and dependency gate, an unapproved esbuild postinstall) and the NFR-08 network-ban lint, which still has known bypasses (items 4 and 6).

Board: QE recommends In Review -> Blocked (BLOCKED_NEEDS_FIX, back to the Software Engineer). After the fixes, it recommends In Review -> In Security/NFR. QE did not edit the board; the Orchestrator makes the move.
