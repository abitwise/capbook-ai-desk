---
id: 20261214T203319Z-software-engineer-observation-24d1a79d
kind: observation
by: software-engineer
at: 2026-12-14T20:33:19.848Z
verified_by: 
confidence: high
refs:
  - CAP-154
  - CAP-150
  - ADR-0035
  - NFR-15
  - 41d78475
supersedes: 
seal: sha256:665fffdffdc0c907349b83962f00f41d5a50e20965fb055e29c9709794787314
---

CAP-154 (ADR-0035 P1) is implemented.
- Branch: `grugops/ticket-to-pr-CAP-154`, head **97cda017**, one commit on main 72aaea62. Worktree `/tmp/capdesk-cap154`. It is not pushed and not merged.
- Files:
  - `vitest.config.ts` (E-1, +45);
  - new `scripts/gate-tier.mjs` (+282);
  - new `test/build/gate-tier.test.ts` (+426, 19 tests: c1 to c14, with a fast-check property in c10).
- No other file changed: no package.json, no ci.yml, no AGENTS.md, and no existing test.
- Evidence: notes 9e9ddd85 (PR-1 probe), f6b61e38 (green, red, E-1 diff and PR-2) and 7591c4be (deviations).
- Open: PR-3 is the Orchestrator's (T1 and T2 measurement runs under the suite lock; criteria 1, 4 and 10). The ticket's gate is one full run in the AGENTS.md line 93 form, also the Orchestrator's. Owner items: E-1 sign-off and OI-1 before any T1 gate.
- The artifact-ref form needs a §14 gate-run id. This branch has none until the Orchestrator's gate, so this is published as an observation.

Not checked:
- The full suite, any heavy file, and PR-3.
- Whether the scanner misses a module reached by a form it does not look for at all (`require(`, `createRequire`, a `dist` path built without a quoted `…/dist/<p>.js` literal). None is in today's 37-path closure, but a future gated-file edit could add one. That risk is for a human. The fixed trigger on every gated file itself means the change that adds such a form runs that file.
