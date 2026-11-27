# NFR-02 Portability across harnesses
_Source: design §14 NFR-02, §12, §15. Added 2026-11-27 by architect-design (gf-arch)._

- **Category:** portability
- **Target:** the conformance scenarios pass on every supported harness, judged on the book state afterwards, never on prose wording; up to three attempts, count recorded. M0: Claude Code and Antigravity CLI, plus Claude Code in forced role-load mode (§12.5). M6: all five.
- **Applies to:** generated adapters (ADR-0005), kit roles and workflows, the M0 acceptance run.
- **Verified by:** M0 acceptance run on a fresh book outside the repo, built by `capdesk init` and `adapter generate` and then setup from the example inputs (ADR-0005 rule 4, owner decision 9). The forced run's book is created with `capdesk init --dispatch role-load`, and its manifests record `dispatch_mode: role-load` and `dispatch_forced: true` (ADR-0020). From M6, the conformance suite and the published table. Runs on the maintainer's machine, not public CI (§15). Scenario format is O-10 (M6).
- **Owner:** qe-e2e.
- **Milestone:** M0 (two harnesses), M6 (five).
- **Evidence:** none yet. Harness facts in §12 are `UNKNOWN - verify` until the spike.
