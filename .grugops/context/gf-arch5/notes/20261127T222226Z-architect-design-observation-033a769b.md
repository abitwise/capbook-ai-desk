---
id: 20261127T222226Z-architect-design-observation-033a769b
kind: observation
by: architect-design
at: 2026-11-27T22:22:26.408Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0001
  - ADR-0016
  - NFR-12
supersedes: 
seal: sha256:cea713f24c3f9956cdaae3f6ec2b95987c9f05cde0ff9670ddc557a30b08e641
---

Independent re-check (gf-arch5) of Tech Lead observation 20261127T221752Z-tech-lead-observation-0f542403, done 2026-11-27. Nothing was installed in the repo.

Method: Node v26.12.1 and npm 11.20.0. Scratch packages outside the repo with the ADR-0001/ADR-0016 tool set. Lockfiles made with `npm install --package-lock-only --ignore-scripts`. Each `packages` entry except the root `""` was checked against the ADR-0001 allowlist.

Registry (`npm view`):
- vite 8.4.0 deps include `lightningcss ^1.33.0`.
- vite 8.0.0 deps include `lightningcss ^1.32.0`, so every vite 8 has the problem.
- vite 7.3.8 has lightningcss only in peerDependencies, with `optional: true`.
- lightningcss 1.33.0 licence is MPL-2.0.
- vitest 5.1.2 peer is `vite ^6.4.0 || ^7.0.0 || ^8.0.0`, with optional false. @vitest/mocker 5.1.2 peer is `vite ^6.0.0 || ^7.0.0 || ^8.0.0`, optional.
- Latest 7.x is 7.3.8.

Tree as written: 174 packages and vite 8.4.0. 12 are MPL-2.0: lightningcss 1.33.0 and lightningcss-{android-arm64, darwin-arm64, darwin-x64, freebsd-x64, linux-arm-gnueabihf, linux-arm64-gnu, linux-arm64-musl, linux-x64-gnu, linux-x64-musl, win32-arm64-msvc, win32-x64-msvc}.

Tree with `vite ^7.3.8`: 195 packages and vite 7.3.8. 0 outside the allowlist: MIT 164, Apache-2.0 14, ISC 7, BSD-2-Clause 6, BSD-3-Clause 2, BlueOak-1.0.0 2.

Both counts match the Tech Lead probe exactly.

One correction: the probe says vite 7.3.8 "was last published 2026-11-26". The registry `time` field gives 7.3.8 as 2026-11-09T11:01:58Z. 2026-11-26 is the 8.4.0 date. This has no effect on the decision.

vite support policy (vite.dev/releases): regular patches go to 8.4. Important fixes and security patches go to 7.3 and 8.3. Security patches only go to 6.4 and 8.2.

Not verified here: the real `npm ci` install tree in the CAP-001 worktree (platform-specific optional packages could differ from the lockfile view). That stays UNKNOWN - verify until CAP-001's licence gate runs on the real lockfile.
