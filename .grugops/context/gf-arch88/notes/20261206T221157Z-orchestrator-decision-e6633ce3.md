---
id: 20261206T221157Z-orchestrator-decision-e6633ce3
kind: decision
by: orchestrator
at: 2026-12-06T22:11:57.586Z
verified_by: 
confidence: high
refs:
  - memory-bank/50-decisions/ADR-0016-runtime-floor-platforms-ci.md
  - memory-bank/50-decisions/ADR-0002-determinism-enforcement.md
supersedes: 
seal: sha256:c57a7065c63ece1878a4fdfc93d8746b71315305ec130c0e3617c4061c6f5ff7
---

# gf-arch88 brief: ADR-0016 and ADR-0002 amendments after CAP-125

Owner decision: .grugops/context/owner-decisions note e7f26ea8, item 2 ("go with the recommended actions" on your gf-arch87 findings, note c8fa0489).
1. ADR-0016: add an amendment entry for CAP-125 (2026-12-04, routine CI on Node 26.x only, Node 24 checks on demand); fix the gf-arch83/84 Status line that says the matrix is unchanged; fix the Alternatives line that relies on routine CI testing the lowest allowed version.
2. ADR-0002: Status (about line 7) and the golden-suite consequence (about line 957) still give the old 24.11.0 / 24.x / 26.x matrix; the "the CI matrix proves it" claims (about lines 784, 818). State that the Node 24.11.0 floor is now proven only by an on-demand run.
3. Find out whether an on-demand Node 24.11.0 run has happened since 2026-12-04: read main's .github/workflows/ci.yml for the on-demand trigger and use read-only `gh run list` / `gh run view` if gh is available and authenticated. Record the answer, or UNKNOWN - verify with the reason. Do not trigger any run.
Amend in place with dated amendment lines, per the ADR template's conventions. Edit only those two ADRs and, if a pointer changes, memory-bank/30-architecture.md. No code.
