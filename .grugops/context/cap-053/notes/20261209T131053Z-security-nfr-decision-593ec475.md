---
id: 20261209T131053Z-security-nfr-decision-593ec475
kind: decision
by: security-nfr
at: 2026-12-09T13:10:53.654Z
verified_by: 
confidence: high
refs:
  - CAP-053
  - fbac1f50
  - 73d4a2b0
  - NFR-08
  - NFR-09
  - ADR-0001
  - V13.4.1
  - V15.2.1
  - V5.3.2
  - package.json
  - test/build/package-files.test.ts
  - 20261209T130621Z-qe-e2e-decision-c513786b
  - 20261209T094350Z-tech-lead-decision-ea2a2180
  - 20261209T122826Z-software-engineer-observation-a864ed75
  - 20261127T232719Z-security-nfr-decision-3a508e9c
  - 20261128T222909Z-security-nfr-observation-7fa203c8
  - 20261129T100240Z-orchestrator-decision-ecadf64c
supersedes: 
seal: sha256:c989ec57fdd9fb8ee3d2f8bc2845053ba1487928168a868b9eda8c797cb93079
---

# cap053-sec: CAP-053 Security/NFR result PASS_WITH_RISKS on fbac1f50 - no required fix; 2 LOW accepted risks; kill timer rated LOW, option (b) recommended

Security/NFR review (Workflow 04 step 13), task cap053-sec. Branch `grugops/ticket-to-pr-CAP-053` head fbac1f50a3bc0b0fa63d7337de9e8f85b799b71e, base 73d4a2b0. ASVS L1, block_on high, compliance_regime []. Inputs: Tech Lead plan ea2a2180, engineer notes 21313f4f and a864ed75, QE PASS c513786b (supersedes 538651be and c012d3b8), CAP-054 Security/NFR 7fa203c8, Security item A6 (cap-001, 3a508e9c), CAP-135 hosted timings (12266ce3), owner delegation ecadf64c. Review only: I changed no code or test. Nothing was pushed or merged, and `npm publish` was not run in any form. The worktree /tmp/capdesk-cap053 was not written. I used a `git archive` export and a detached scratch worktree at fbac1f50 (removed afterwards). Node v26.13.0 first on PATH, npm 11.20.0, every probe under `timeout`.

## Result: PASS_WITH_RISKS. No required fix. In Security/NFR -> Ready for UAT.
The `files` half of A6 is CLOSED when this merges. Together with CAP-054's `"private": true`, the 1062-entry (2026-11-28) / 3748-entry (2026-12-08) pack becomes 105 entries.

## 1. What ships (measured at fbac1f50, after `npm ci --ignore-scripts` and `npm run build` in a clean export)
- `npm pack --dry-run --json --ignore-scripts --no-update-notifier` exits 0. It lists **105 entries: dist/ 96 (48 .js, 48 .d.ts), kit/ 8, package.json 1**. `bundled` is []; size 143840 B, unpacked 503750 B. The kit/ entries are charter.md, presets/passive-core/{policy.yaml,strategy.md} and 5 roles/*.md. These are the same counts as QE.
- 0 entries under .claude, .grugops, .github, .agents, memory-bank, test, evals, scripts, tools, src, coverage, docs, examples or node_modules. 0 `.npmrc` entries and 0 env-style files. AGENTS.md, CLAUDE.md, the design doc and package-lock.json are not packed.
- No home paths: 0 hits for `/(home|Users)/[A-Za-z0-9._-]`. 0 hits for /tmp/, /var/, /opt/, /root/, `C:\\` and file://.
- No owner identity: 0 hits for the owner's first name, surname, "daedra" or any e-mail address pattern.
- No secrets: 0 hits for api key, secret, password, private-key header, ghp_, npm_ token, AKIA or xox patterns. The only "token" hits are parseArgs tokens in dist/cli/main.js. 0 URLs, 0 sourceMappingURL, and no .map files (tsconfig sets no sourceMap or declarationMap).
- The kit preset is the generic ADR-0027 passive-core values (EUR, sleeve targets, limits), with no account, ISIN or amount. That is synthetic, as NFR-08 and the product invariant require.
- No network: the same pack with `--offline` and the registry set to 127.0.0.1:9 lists 105 entries and exits 0.
- NFR-09: `dependencies` are still exactly yaml and zod. The package-lock.json diff 73d4a2b0..fbac1f50 is empty, so `files` changes nothing at runtime.
- Single-file run, Node 26.13.0: `vitest run test/build/package-files.test.ts test/build/package-private.test.ts` gave 2 files, 9/9 passed. The package-files cases took 224, 149, 208, 130 and 128 ms. Afterwards `git status --porcelain` was empty and 0 `/tmp/cap053-*` dirs were left.

## 2. Checklist (L1, filtered to what the change touches)
- V13.4.1 (no source-control metadata deployed): PASS, 0 .git and now 0 .grugops/.claude entries (section 1).
- V15.2.1 (components within remediation time frames): PASS, no dependency or lockfile change.
- V5.3.2 (file paths from trusted data): PASS for the test. Every path it reads or writes is `fileURLToPath(import.meta.url)`, an mkdtemp result, or a packed path npm listed under that root.
- Not touched: authentication, sessions, access control, input validation of user data, rate limits and logging. No src/ or kit/ file changed.
- No personal, financial or payment data is handled, and the change reduces exposure. No Compliance Officer hand-off is needed.

## 3. Test child processes and temp dirs (test-only code, never packed)
- Both calls use `execFileSync` with an argv array and no `shell` option, so no shell runs and no string is interpolated. The arguments are fixed literals: `npm pack --dry-run --json --ignore-scripts --no-update-notifier` and `git ls-files -z kit`.
- `--ignore-scripts` stops lifecycle hooks, and `--dry-run` writes no tarball. Both commands are resolved from PATH, with the same trust as running `npm test`. The nvm `npm` links straight to npm-cli.js through `env node`, so SIGKILL reaches the npm process itself. QE's fake-binary kill checks (7008-7014 ms and 2228 ms) stand.
- cwd is the repository root or an mkdtemp dir, never user input.
- The child inherits the test's env. That is acceptable here: the pack makes no network call (offline proof in section 1), so no token in the env can leave the machine. The CI workflow is `permissions: contents: read` and sets no secret env.
- Informational, no fix: npm_config_* and GIT_* variables pass through. A GIT_DIR set by a git hook could change case 1's tracked-kit list. That case could then go red, and in an unlikely setup green, but `packProblems` does not depend on git. This is the same pattern as K2 (CAP-007/CAP-061), here in a test only.
- Temp dirs: `mkdtempSync(join(tmpdir(), "cap053-"))` gives a random suffix and mode 0700. The dir is pushed to `temps` right after creation, so `afterEach` removes it even when a case fails. `rmSync(dir, { recursive: true })` deletes only that mkdtemp path and does not follow symlinks. It has no `force`, which is fine because the dir always exists. The planted `/Users/someone` and `memory-bank/owner.md` are synthetic. `maxBuffer` is 64 MiB. Error text carries only npm's stdout (a file list).

## 4. Accepted risks (each needs acceptance; LOW is in the Orchestrator's delegation ecadf64c)
- **S-053-1 (was QE G5), LOW. Working-tree files under dist/ or kit/ ship if present.**
  - tsc never cleans dist/, and `test/helpers/build-dist.ts` (globalSetup) rebuilds over it without cleaning. npm pack reads the working tree, not git.
  - Measured: a planted `dist/old/removed.js` holding `/home/someone/x` is packed (106 entries). An untracked `kit/zz-untracked-probe.md` is packed too (106 entries).
  - The test catches such a file only if it holds a home path (case 3) or lies outside dist/ and kit/. A stale dist/ file with no home path passes.
  - Today: the main checkout's dist/ has 0 files a fresh build would not make, and CI starts from an empty checkout.
  - Why LOW: `"private": true` (CAP-054, guarded) makes npm refuse publish (EPRIVATE). The pack can reach a registry only through the first-publish change that removes `private`, and that is a human decision (production_requires_human_confirmation).
  - Deferred to the first-publish work under O-7, with this requirement: pack only from a clean checkout. Either run `rm -rf dist && npm run build` and require `git status --porcelain -- kit dist` to be empty before pack, or publish from CI.
  - Risk owner: release-manager, the same owner as A6. Acceptance: Orchestrator (delegation ecadf64c).
- **S-053-2 (QE R-053-QE1), my rating LOW (QE: MEDIUM). The npm kill timer is 7_000 ms on hosted macOS.**
  - I agree with QE's projection table: local npm-call worst 1.07 s. x2.89 gives 3.1 s (2.3x headroom), x3.6 gives 3.9 s (1.8x), x6.2 gives 6.6 s (1.06x). My own 10 solo runs on the built tree took 208-252 ms, which matches QE.
  - Reasons for lowering the severity:
    - (i) The failure is fail-closed: a false red (`spawnSync npm ETIMEDOUT` names the call), never a false green. Neither the security control nor any criterion depends on it.
    - (ii) The CAP-112 rule, applied to measured data, gives T = 5000 before the 10000 floor. So 7000 already exceeds the rule's computed budget. The repo's practice (CAP-135) adds hosted times when they exist, and none exist yet for this file.
    - (iii) 7 s covers the median and the per-case x3.6 spread. Only the single worst pair of 114 (6.2x) comes near it.
    - (iv) The cost is a rerun of one CI leg. There is no security or data effect.
  - The CAP-112/CAP-135/CAP-131 history shows macOS timing does bite. That is why I attach a concrete trigger rather than dismissing it.
  - **Recommendation: option (b).** Keep 7_000 and read the first hosted macOS run after merge. If any package-files case takes 3500 ms or more (half the kill), BA/PM cuts a follow-up. It sizes T and the kill timer from 2 x the hosted max, the CAP-135 way. Any ETIMEDOUT on that leg is the same trigger.
  - Option (a), 9_000, is acceptable but not required. It would cost a dev round and a QE re-run for a P2 ticket that is private and not urgent.
  - Risk owner and acceptance: Orchestrator (delegation ecadf64c, LOW), who reads the first hosted run. If the owner prefers QE's MEDIUM, the owner accepts or picks (a).
- Override of QE's severity: the reasons are (i)-(iv) above, and the named owner is the Orchestrator under ecadf64c (Workflow 15 step 3).

## 5. Carried, not new
- G4 (no README or LICENSE in the root, so the pack carries no licence text): owner, FEAT-038, before the first publish. This is not a security finding.
- G6, LOW, cosmetic: the comment says the timeout is "declared on the describe below", but it is declared on each `it`. No fix is required. It can be fixed when the file is next edited.

## Not run by me
I did not run the full suite or the gate. QE ran it twice: 323 files, 8804 tests, N = 0. Hosted macOS and ubuntu timings for this file do not exist yet (UNKNOWN - verify, the S-053-2 trigger). Windows was not checked: `execFileSync("npm")` without a shell would not find npm.cmd there, but ADR-0016 CI runs only ubuntu and macOS. A non-private pack or publish was not run.

NFRs reviewed: NFR-08 (met: 0 dev-dir files, 0 home paths, 0 owner identity in the pack) and NFR-09 (met: dependencies unchanged).
