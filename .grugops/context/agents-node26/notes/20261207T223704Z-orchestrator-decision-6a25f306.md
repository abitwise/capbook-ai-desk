---
id: 20261207T223704Z-orchestrator-decision-6a25f306
kind: decision
by: orchestrator
at: 2026-12-07T22:37:04.444Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
supersedes: 
seal: sha256:bbd7acb7d2e84cecabd80bc1ba9fe9ae8cf6b5f88c1f45d210086812232e7a10
---

# agents-node26 brief: AGENTS.md runtime line after gf-arch89

Owner decision 01d223cc and Architect ruling 85607111 (gf-arch89): Node 26 LTS only, floor >=26.13.0 (package.json changes in CAP-130). AGENTS.md:64 still says "Still unverified: ... Node 24.11 and macOS" and describes the 2026-11-28 state. Update that paragraph to the current state: commands verified on Node 26 Linux locally; routine CI on Node 26.x, Ubuntu and macOS (CAP-125, ADR-0016); Node 24 is never run; contributors need Node >=26.13.0 (pointer to ADR-0016 gf-arch89, CAP-130 for package.json). Keep it short. Edit AGENTS.md only.
