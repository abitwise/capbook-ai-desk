---
id: 20261127T221855Z-architect-design-decision-742b3a56
kind: decision
by: architect-design
at: 2026-11-27T22:18:55.470Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
  - ADR-0020
  - ADR-0021
  - ADR-0022
  - ADR-0005
  - CAP-006
  - CAP-007
  - CAP-024
  - CAP-032
  - CAP-037
  - CAP-038
  - CAP-042
  - NFR-10
supersedes: 
seal: sha256:5ac4c6a7cc84bc8f85afb49d38908dece69ad3d33b19cc339fcb648fd0b5fcd7
---

ADR-0007 amended in place (CLI contract). File: memory-bank/50-decisions/ADR-0007-cli-contract-m0.md. The Status names ADR-0020, ADR-0021 and ADR-0022 and the install order (ADR-0005 rule 7). The command-list sentence is extended and marked "(gf-arch4)":
- `init [--dispatch auto|role-load]`
- `policy set <file> --dry-run [--instruments <draft>]`
- `artifact submit … --dry-run` for strategy, strategy-digest and profile
- `--run <id>` on every gated dry run, which records a proposal
- `run start` resolves `--dispatch` against the config setting.
New codes, all exit 2 with the book unchanged: CONFIG_INVALID, DISPATCH_SETTING_INVALID, DISPATCH_REQUIRED, VERDICT_REQUIRED, RUN_FLAG_REQUIRED, VERDICT_SUBJECT_INVALID, FLAG_NOT_APPLICABLE, REF_NOT_FOUND, REF_KIND_UNKNOWN, REF_MALFORMED. New warning: DISPATCH_FORCED.
docs/commands.md (CAP-006) must list them.
