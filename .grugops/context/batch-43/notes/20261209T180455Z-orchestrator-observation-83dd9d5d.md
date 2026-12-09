---
id: 20261209T180455Z-orchestrator-observation-83dd9d5d
kind: observation
by: orchestrator
at: 2026-12-09T18:04:55.537Z
verified_by: 
confidence: high
refs:
  - CAP-137
  - CAP-053
supersedes: 
seal: sha256:16aec4f82fe11f89085711410d92caedcb46f0f9fd536d85e9aabfc1ab69511a
---

Integration batch 43 at d6bfa3af on grugops/integration-batch-43, cut from main 88d7f6eb: CAP-137 (b945f618) merged first, then CAP-053 (fbac1f50), both --no-ff, both owner-accepted (note 8304e6bf, context cap-137).
Code diff against 88d7f6eb: package.json +4 (files allowlist), test/build/package-files.test.ts new, and the three signed one-line timeouts (CAP-137 E-1..E-3). Nothing else.
Gate run twice under the suite lock, Node 26.14.0, each: lint, typecheck, vitest gate form (exit 0, 323 files, 8804/8804, N = 0, no skip-guard line, 0 TestTimeoutError, coverage 98.16%), skip-integrity, build, licence check, npm test alone (323 files, 8804/8804). Both PASS. Local times for the CAP-137 cases stayed under 3100 ms.
Local main fast-forwarded to d6bfa3af. Next: owner push; then CAP-137 criterion 6 and the S-053-2 check (npm pack case under 3500 ms on hosted macOS, no ETIMEDOUT) from the first hosted run.
