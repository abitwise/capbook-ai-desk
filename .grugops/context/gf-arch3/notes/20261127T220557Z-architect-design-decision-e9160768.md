---
id: 20261127T220557Z-architect-design-decision-e9160768
kind: decision
by: architect-design
at: 2026-11-27T22:05:57.223Z
verified_by: 
confidence: high
refs:
  - ADR-0004
  - memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md
  - ADR-0006
  - ADR-0014
  - ADR-0016
  - NFR-10
  - CAP-017
supersedes: 
seal: sha256:f781a297e3c0e7a4ba642e5f58953520a0e5aab357936d545a3041c704376e99
---

ADR-0004 example corrected (ledger and guarded writer). File: memory-bank/50-decisions/ADR-0004-ledger-and-guarded-writer.md. Owner decision 8, as BA/PM flagged in gf-tickets note 20261127T215414Z-ba-pm-decision-01d1e866.

- The example ledger entry for `positions import` listed unknowns.yaml among the files written. Under decision 8 a refused import writes nothing, and a successful import does not touch unknowns.yaml.
- The example now shows what a successful import writes: .capdesk/state.yaml, imports/<id16>.csv, imports/mappings/generic.yaml and positions/<NNNN>-<id16>.yaml, sorted by path.
- The Status section notes the correction and that every stored path is POSIX (ADR-0016). No rule changed.
