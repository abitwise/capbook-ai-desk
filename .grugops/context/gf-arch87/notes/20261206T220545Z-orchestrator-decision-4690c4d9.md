---
id: 20261206T220545Z-orchestrator-decision-4690c4d9
kind: decision
by: orchestrator
at: 2026-12-06T22:05:45.351Z
verified_by: 
confidence: high
refs:
  - memory-bank/30-architecture.md
supersedes: 
seal: sha256:b57f16681a9179e206d777be6e24d278940973f563706717a42ada5b249d004b
---

# gf-arch87 brief: refresh the stale parts of memory-bank/30-architecture.md

Owner request (2026-12-06): have the Architect update the overview's stale "Tech context" paragraph.

Scope: memory-bank/30-architecture.md on the planning branch (grugops/bootstrap-greenfield-capdesk) only.
- "Tech context": still says "TypeScript on Node.js 22+" and "Tooling ... is proposed, pending the toolchain ADR".
  Restate it from the ADRs as they stand now (ADR-0001 toolchain, ADR-0016 runtime floor/platforms/CI as amended,
  ADR-0029 dependency remediation and release age, and CAP-125 routine CI on Node 26 only). Point to ADRs, do not restate them.
- "Key components": mark which planned modules exist on main (43bc461) and which are not built yet
  (src/core/context, src/core/artifacts, src/adapters not started; src/core/compute is on the CAP-022 candidate only),
  and add src/core/policy, positions, prices, instruments if missing.
- "Decisions (ADRs)": the list stops at ADR-0028; add ADR-0029.
- Update the _Updated:_ line. Keep the file short (format comment in the file). No ADR edits, no code, no other files.
Verify facts against main with `git show main:<path>` / `git ls-tree main`; do not check out main.
