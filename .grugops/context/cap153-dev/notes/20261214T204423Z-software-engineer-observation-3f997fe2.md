---
id: 20261214T204423Z-software-engineer-observation-3f997fe2
kind: observation
by: software-engineer
at: 2026-12-14T20:44:23.893Z
verified_by: 
confidence: high
refs:
  - CAP-153
  - CAP-150
  - ADR-0035
  - ADR-0001
  - 8db82f69
supersedes: 
seal: sha256:912846ddcdbf7a4956de2f40a6da85ed55776c17bccb379b81205a9097f22607
---

CAP-153 artifact (an observation: an artifact-ref needs a gate_run id, and no gate has run yet). Branch `grugops/ticket-to-pr-CAP-153`, head **655180f1**, one commit on local `main` ebb13165 (code-equal to the planned base 72aaea62). Worktree `/tmp/capdesk-cap153`. Not pushed, not merged.

Files (both new; no existing file edited, 0 E-lines):
- `test/helpers/fixture-cache.ts`: `KEY_INPUTS`, `cachedFixture`, `cachedFixtureWith` (guard-only seam), `optionsFromEnv`, `fixtureKey`, `builderImports`, `canonicalJson`, `ROOT`, plus the types `Json`, `FixtureSpec`, `CacheOptions`, `CacheFacts`, `FixtureResult`, `KeyInput`. Entry layout format 1: `entries/<key>/{files/, last-used, manifest.json}`, plus `tmp/` and `trash/`.
- `test/build/fixture-cache.test.ts`: a light guard with 82 tests (criteria 1 to 8).

Evidence: observation 27c212bb (probes), decision 8cd68272 (deviations), observation d6e5c8be (red/green, guards, checks, Not checked). Next: the gate run under the suite lock (criteria 10, 12), then QE (criterion 11) and the Architect's key-table check (ADR-0035 section 4).
