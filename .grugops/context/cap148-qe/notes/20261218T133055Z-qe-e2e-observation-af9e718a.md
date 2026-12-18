---
id: 20261218T133055Z-qe-e2e-observation-af9e718a
kind: observation
by: qe-e2e
at: 2026-12-18T13:30:55.758Z
verified_by: 
confidence: high
refs:
  - CAP-148
  - E-148-1
supersedes: 
seal: sha256:79ae8d56b7b4ac8eb248830781a9c075b5671183918a5d8208c26a7d91d8d811
---

CAP-148 QE tests: test/cli/cap148-qe-init-ref.test.ts (9 tests, light) at commit 0b2f910c on grugops/qe-CAP-148 (on top of candidate 2fe307a3). 9/9 pass at 2fe307a3 and 7/9 are red at base 0bf5db89. Commands: taskset -c 0 npx vitest run <files> --maxWorkers=1. The regression set was 14 files with 119 tests and 5 files with 132 tests, all passing. npm run lint, typecheck and build all exit 0. No heavy file was run and the suite lock was not taken. Flaky risk: low. The tests use raw git fixtures in tempDir with no timing and no network. Verdict and mutants are in note 20261218T133051Z-qe-e2e-decision-9b1be07a.
