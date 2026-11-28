---
id: 20261127T221752Z-tech-lead-observation-0f542403
kind: observation
by: tech-lead
at: 2026-11-27T22:17:52.585Z
verified_by: 
confidence: high
refs:
  - CAP-001
  - ADR-0001
  - ADR-0016
  - NFR-12
supersedes: 
seal: sha256:84e73f31a30e3ec20bc1d9f2ab725a10caca56921c2d041ec2bbd7e3bcc889da
---

Licence-tree probe for CAP-001 (Tech Lead, 2026-11-27). Measured, not assumed. Nothing was installed in the repo.

Method: a scratch package outside the repo, with the ADR-0001 / ADR-0016 tool set (yaml ^2.9.1, zod ^4.6.7; dev: typescript ~6.0.3, vitest ^5.1.2, @vitest/coverage-v8 ^5.1.2, fast-check ^4.11.0, eslint ^10.16.0, @eslint/js ^10.0.1, typescript-eslint ^8.74.0, prettier ^3.10.1, @types/node ^24.19.4). `npm install --package-lock-only --ignore-scripts` (npm 11.20.0, Node v26.12.1). Then every `packages` entry of the lockfile (v3) was checked against the ADR-0001 allowlist.

Result 1, the stack as written: 174 packages. 12 are MPL-2.0: `lightningcss` 1.33.0 and its 11 platform binaries. `vite` 8.4.0 (the version vitest 5 resolves, the one ADR-0016's table lists) has `lightningcss ^1.33.0` as a hard `dependencies` entry. So the ADR-0001 licence gate fails on the real lockfile, and CAP-001 criterion 3 ("on the real lockfile it exits 0") cannot pass with that tree. ADR-0016's table and the NFR-12 evidence line show vite as MIT, but they do not cover vite's own dependencies. ADR-0016 predicted this ("the transitive tree is still unchecked").

Result 2, with `vite` pinned `^7.3.8` as a direct devDependency: 195 packages, 0 outside the allowlist (MIT 164, Apache-2.0 14, ISC 7, BSD-2-Clause 6, BSD-3-Clause 2, BlueOak-1.0.0 2). vitest 5.1.2 and @vitest/mocker 5.1.2 accept peer `vite ^6.4.0 || ^7.0.0 || ^8.0.0`. vite 7.3.8 has `lightningcss` only as an optional peer, so npm does not install it. vite 7.3.8 engines are `^20.19.0 || >=22.12.0`, which covers the ADR-0016 floor. It was last published 2026-11-26.

Neither tree has a package without a `license` field or an SPDX expression. Every entry is a single id.

Open for the Architect (ADR-0001 owner): the route that keeps ADR-0001 and NFR-12 unchanged is option A, the dev pin of vite 7. The alternatives are B: an ADR exception for MPL-2.0 in dev-only packages, which changes the NFR-12 target and so needs a human; or D: drop vitest for node:test, which ADR-0001 already rejected. Re-verify against the real install in CAP-001.
