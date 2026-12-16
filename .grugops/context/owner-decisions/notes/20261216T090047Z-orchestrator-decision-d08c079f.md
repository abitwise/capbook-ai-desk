---
id: 20261216T090047Z-orchestrator-decision-d08c079f
kind: decision
by: orchestrator
at: 2026-12-16T09:00:47.928Z
verified_by: human:Olger Oeselg
confidence: high
refs:
  - AGENTS.md
  - .grugops/factory.config.json
  - ADR-0001
  - 2e23f8ee
  - 5f3425e1
supersedes: 
seal: sha256:663fd454baebe5ef4348f0e15999ec96b6992c9903767f580df28a8afc66fef1
---

Owner instruction from chat, 2026-12-16, verbatim: "I think we need to change how we operate - i will reduce branch protection in Github so that it only involves force push and history rewrite protection, but you can directly push there from local main, change settings accordingly. Because this makes initial development phases easier with before-production-ready product. Later after completing all initial epics we can change this workflow."

**Decision.**
- `delivery.push_main` goes from false to true. Every other `delivery` key stays: flow local-main, merger agent, review agent, merge_style merge, target main.
- The Orchestrator pushes local `main` straight to GitHub `main`. The batch pull request of note 2e23f8ee item 3 ends. No `develop` branch is made.
- The owner edits the GitHub ruleset `protect-main` themselves. The blocks on force pushes and deletion stay; the required pull request and the required checks go.
- It holds until the initial epics are complete. Then the owner revisits it.

**Orchestrator reading, not the owner's words.** The pull request was also where the owner accepted tickets and saw approvals, risks and severity overrides. Their acceptance is still needed for Done, so the Orchestrator gives them the same list in chat, after every 10 to 15 landed tickets or when asked. Hosted CI now runs after the push instead of before it, so a red run is fixed before more tickets land.

**Unchanged.** The gates (T1, T2), the agent review, Security/NFR review, every `block` checkpoint, the approvals rule, no force push, no history rewrite, and a named human for production.
