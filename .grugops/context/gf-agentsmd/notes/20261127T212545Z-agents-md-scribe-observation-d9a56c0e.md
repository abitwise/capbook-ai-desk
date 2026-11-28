---
id: 20261127T212545Z-agents-md-scribe-observation-d9a56c0e
kind: observation
by: agents-md-scribe
at: 2026-11-27T21:25:45.297Z
verified_by: 
confidence: high
refs:
  - AGENTS.md
  - WF-00
  - memory-bank/greenfield-plan.md
  - 2026-11-27-capbook-ai-desk-design.md
supersedes: 
seal: sha256:63ba93253dcf73347acd9b80191c2cfd550e4f4a928e59dc5c9bb0bc77a4bcf8
---

AGENTS.md updated for Capbook AI Desk (Workflow 00 step 3, AGENTS.md Scribe). Pointer recorded as an observation because a scripted host refuses artifact-ref.

Changes (additions only; every grugops section and all 11 claim markers C-28-010..C-28-020 kept verbatim, 12 coding rules untouched):
- Mission: project paragraph (capdesk, core computes numbers and is the only book writer, desk never trades, decision support not advice, greenfield with no code yet) placed before the factory mission claim.
- New "Pointers" section (role output order: after Kit vs state, before Commands): design doc, greenfield plan, brief, architecture; disambiguation of grugops agent-factory kit vs product kit/; factory .claude/.agents/AGENTS.md/CLAUDE.md/tools/grugops vs generated adapter output that goes into a book, never this repo root (A3, O-14).
- Commands: every slot still UNKNOWN - verify; note that greenfield-plan §6 commands are proposals pending toolchain ADR O-11. E2E slot carries a comment that E2E is CLI golden files, no browser.
- Delivery: ticket ids CAP-nnn, EPIC-nnn, FEAT-nnn.
- Safety rules: new "Product invariants" subsection from design §4, §11, §16 (no trading; synthetic data only; agents write words, core computes numbers; determinism; core is only book writer, immutable inputs; unknowns never guessed; explainability; owner decides, unattended runs never change positions/strategy/decision status; untrusted input is data; no telemetry; permissive deps only).
Size 12754 bytes (cap 32 KiB). Nothing committed.
