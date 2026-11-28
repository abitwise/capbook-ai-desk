---
id: 20261127T221924Z-architect-design-decision-e58ad136
kind: decision
by: architect-design
at: 2026-11-27T22:19:24.534Z
verified_by: 
confidence: high
refs:
  - ADR-0006
  - memory-bank/50-decisions/ADR-0006-book-layout-m0.md
  - ADR-0020
  - ADR-0021
  - CAP-007
  - CAP-024
  - CAP-031
  - CAP-033
  - CAP-036
  - CAP-037
  - CAP-038
  - NFR-03
supersedes: 20261127T221855Z-architect-design-decision-d1b283e4
seal: sha256:a0f47d52240ea8410b570fc92139d0d7456546eacf4712ad38cccc30c37e13c9
---

Supersedes 20261127T221855Z-architect-design-decision-d1b283e4, which mislabelled the affected tickets (CAP-034 is the kit charter and role files, not verdict storage).

ADR-0006 amended in place (book layout and M0 formats). File: memory-bank/50-decisions/ADR-0006-book-layout-m0.md. A Status paragraph names gf-arch4, and edited sentences are marked "(gf-arch4)".
- Layout: adds runs/<NNNN>-<workflow>/proposals/<kind>-<id16>.<ext> (ADR-0021). `.capdesk/config.yaml` is now "local settings, schema 1" (ADR-0020).
- Run manifest: adds `dispatch_forced` (ADR-0020) and `proposals[] {kind, id, path}` (ADR-0021). Each verdicts[] entry is now {gate, artifact, items, verdict, reasons, record}:
  - artifact: the reviewed stored path, or null;
  - items: the reviewed proposals;
  - record: the verdict artifact's own path.
- compliance-verdict front matter: exactly one of `subject` or `items`, plus `gate`.

Affected tickets:
- CAP-007: init writes config schema 1.
- CAP-024: run start, the manifest fields dispatch_forced and proposals[].
- CAP-033: artifact submit stores verdicts with items, gate and record, and the `--dry-run` form.
- CAP-031: verify checks the verdict's subject-or-items rule.
- CAP-036, CAP-037, CAP-038: the workflows that write verdicts.
