---
id: 20261127T213735Z-architect-design-decision-c546e473
kind: decision
by: architect-design
at: 2026-11-27T21:37:35.863Z
verified_by: 
confidence: high
refs:
  - memory-bank/greenfield-plan.md
  - ADR-0001
  - ADR-0002
  - ADR-0003
  - ADR-0004
  - ADR-0005
  - ADR-0006
  - ADR-0007
  - ADR-0008
supersedes: 20261127T213707Z-architect-design-decision-676c2418
seal: sha256:84953a724e415ddc95593037819297d280734dee3f9d814ad6d1fbb5a6fa7e07
---

Restates 20261127T213707Z-architect-design-decision-676c2418 with the ticket-shaped refs (WF-00, O-n) removed, because the trace renderer reads them as ticket ids. Content unchanged.

M0 design summary (Workflow 00 step 8). Chosen approach is design §5 B; this note adds the module map, seams, sequence and test/migration impact; details live in ADR-0001..0008.

Module map and seams (refines greenfield-plan §4):
- src/cli — the only reader of clock/env/argv/cwd/stdin; parses, injects, prints, maps to exit codes (ADR-0002, ADR-0007).
- src/core/model — pure maths (compute: weights, drift, cash buckets, caps, concentration, coverage); num.ts the only rounding point.
- src/core/book — the only module with fs and git: layout, readers, guarded writer, ledger, lock, doctor, adapter-output writer (ADR-0004, ADR-0005, ADR-0006).
- src/core/positions, src/core/prices — schemas, CSV reader, mapping, price selection; produce change sets, never write.
- src/core/context — pack builders, one per role, budget fill (ADR-0008).
- src/core/artifacts — render, marker parse, verify (ADR-0003); pure given inputs.
- src/core/runs — manifests (profiles beyond interactive/readonly arrive M2).
- src/adapters — pure kit -> file set per harness.
Seams placed where change is likeliest: harness adapters (pure generators), price source (prices module; provider in M2), importers (mapper per source), pack builders per role, block kinds per renderer, profile table in the guarded writer.

Sequence, M0 status (§8, §10.3): run start --workflow status -> context portfolio-analyst --workflow status --run R (pack stored, id in manifest) -> agent reads pack, runs render <block> for computed sections, drafts in .capdesk/scratch/ -> artifact submit --kind status-pack (verify; refused on MALFORMED/ALTERED/INPUT_MISSING/STALE) -> context compliance-checker --run R (pack = artifact + verify result + limits + checklist) -> artifact submit --kind compliance-verdict (appends verdict to manifest) -> run finish R. Every write via the guarded writer: ledger entry + git commit.

Test-strategy impact: golden files on examples/book (compute, render, packs, adapter golden text files); determinism child-process test (TZ/locale/clock); profile tests (readonly refuses every mutating command); NFR-10 tests (exit 2 + unchanged book hashes); property tests (input shuffle, pack budget, CSV round trip); licence gate in CI. E2E = CLI golden files; acceptance run on a copy of the book outside the repo.

Migration impact: none (greenfield). Book format may change freely until M7; after M7 every change is a versioned migration (ADR-0006).

Board: no CAP tickets exist yet (BA/PM owns them), so no In Design -> Ready for Dev move was made. Tickets touching these areas should name the ADR and NFR ids in refs.
