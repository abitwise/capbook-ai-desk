---
id: 20261127T212545Z-agents-md-scribe-observation-73a43962
kind: observation
by: agents-md-scribe
at: 2026-11-27T21:25:45.348Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - WF-00
  - memory-bank/greenfield-plan.md
supersedes: 
seal: sha256:ea519d6e0d46ea317cc58a378bfec738f0ad8e5ad0bc81720f6dadc07ae5c8f1
---

Flags for the Orchestrator, not acted on (out of scope or not the Scribe's call):
1. The generated guarantees-pointer in AGENTS.md links docs/GUARANTEES.md, which does not exist in this repo (no docs/ dir). It is an installer-generated grugops line, so it was left intact; re-running the installer or the kit owner decides.
2. .grugops/install.json records macOS paths (kitRoot /Users/olgeroeselg/.grugops/agent-factory) while this machine resolves the kit at /home/olger/.grugops/agent-factory; the self-heal path works, but the record is stale for this host.
3. Command slots stay UNKNOWN - verify until the scaffold slice (greenfield-plan §7 slice 3) proves them after toolchain ADR O-11; the Scribe should be re-activated then to fill them.
4. The src/cli-only clock/env/argv boundary is a plan proposal (§4, O-12), so AGENTS.md states only the design invariant (never read the clock in computation), not the module rule.
