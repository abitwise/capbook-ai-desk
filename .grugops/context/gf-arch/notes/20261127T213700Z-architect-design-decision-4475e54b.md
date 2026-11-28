---
id: 20261127T213700Z-architect-design-decision-4475e54b
kind: decision
by: architect-design
at: 2026-11-27T21:37:00.848Z
verified_by: 
confidence: high
refs:
  - ADR-0003
  - O-13
  - WF-00
  - memory-bank/50-decisions/ADR-0003-computed-block-markers.md
  - NFR-03
supersedes: 
seal: sha256:ea9d042689c1a6bb5a3d57a46afa7ac4d65f2a019d7c9c3f79eadbcc3f0fe3aa
---

ADR-0003 computed-block marker format (O-13 part 1) — accepted. File: memory-bank/50-decisions/ADR-0003-computed-block-markers.md.

Begin line `<!-- capdesk:begin v=1 block=<kind> as-of=<date> <input refs alphabetical> body=sha256:<hex> -->`, end line `<!-- capdesk:end block=<kind> -->`. Input refs are content hashes of immutable inputs (policy=, positions=, prices=), so the marker carries the hash of its inputs (§10.3) and `verify` can recompute. Verify order: MALFORMED -> ALTERED (body hash) -> INPUT_MISSING -> STALE (re-render differs). Submit refuses all four; a later verify of a stored artifact reports STALE as a warning. `render` stays a pure read. No prose-number parsing in M0.

UNKNOWN - verify: that agents on Claude Code and Antigravity copy the ~350-byte begin line verbatim (greenfield-plan §7 slice 2); fallback is 16-hex refs.
