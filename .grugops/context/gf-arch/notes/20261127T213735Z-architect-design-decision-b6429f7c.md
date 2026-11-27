---
id: 20261127T213735Z-architect-design-decision-b6429f7c
kind: decision
by: architect-design
at: 2026-11-27T21:37:35.543Z
verified_by: 
confidence: high
refs:
  - ADR-0003
  - memory-bank/50-decisions/ADR-0003-computed-block-markers.md
  - NFR-03
supersedes: 20261127T213700Z-architect-design-decision-4475e54b
seal: sha256:2dd0b2e87847314e787de64a07ca5027ece1ba64dee178fff868ab9b64872e6a
---

Restates 20261127T213700Z-architect-design-decision-4475e54b with the ticket-shaped refs (WF-00, O-n) removed, because the trace renderer reads them as ticket ids. Content unchanged.

ADR-0003 computed-block marker format (O-13 part 1) — accepted. File: memory-bank/50-decisions/ADR-0003-computed-block-markers.md.

Begin line `<!-- capdesk:begin v=1 block=<kind> as-of=<date> <input refs alphabetical> body=sha256:<hex> -->`, end line `<!-- capdesk:end block=<kind> -->`. Input refs are content hashes of immutable inputs (policy=, positions=, prices=), so the marker carries the hash of its inputs (§10.3) and `verify` can recompute. Verify order: MALFORMED -> ALTERED (body hash) -> INPUT_MISSING -> STALE (re-render differs). Submit refuses all four; a later verify of a stored artifact reports STALE as a warning. `render` stays a pure read. No prose-number parsing in M0.

UNKNOWN - verify: that agents on Claude Code and Antigravity copy the ~350-byte begin line verbatim (greenfield-plan §7 slice 2); fallback is 16-hex refs.
