---
id: 20261129T145746Z-software-engineer-decision-c9cfe4bd
kind: decision
by: software-engineer
at: 2026-11-29T14:57:46.955Z
verified_by: 
confidence: high
refs:
  - CAP-065
supersedes: 
seal: sha256:18fe1f9c8302703f9103447a79e16e66c1f79737bd05ac5040a66f6d08d53bea
---

Fixed QE gap 1 (note 20261129T144853Z-qe-e2e-observation-ca79b384): docs/commands.md line 33 now reads "one `  stack: <part>` line per stack line". The old span started and ended with a space, so Markdown dropped one space at each end and `prettier --check` failed. The new span is the exact wording of ADR-0007 gf-arch33. Nothing else changed.

Commit bded54e on grugops/ticket-to-pr-CAP-065 (parent eb01b90). Not pushed, not merged.

Checks: `npx prettier --check docs/commands.md` passes. Full gate passes: npm ci, lint, typecheck, build, vitest --coverage 75 files / 1812 tests, check-licences ok.

One flake to know about: the first full vitest run had test/cli/contract-qe-r2.test.ts time out once at 5000ms. That run overlapped a prettier run, so the machine was loaded. The file alone passed 39/39 and the full suite re-run passed 1812/1812. The timeout is not related to this change.
