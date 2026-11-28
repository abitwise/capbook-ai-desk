---
id: 20261127T221855Z-architect-design-decision-d1b283e4
kind: decision
by: architect-design
at: 2026-11-27T22:18:55.422Z
verified_by: 
confidence: high
refs:
  - ADR-0006
  - memory-bank/50-decisions/ADR-0006-book-layout-m0.md
  - ADR-0020
  - ADR-0021
  - CAP-007
  - CAP-024
  - CAP-034
  - CAP-036
  - CAP-037
  - CAP-038
  - NFR-03
supersedes: 
seal: sha256:af78a525baf5c79855bde72d9df4e711d40e75a986c5acb44b9a419b6e22548c
---

ADR-0006 amended in place (book layout and M0 formats). File: memory-bank/50-decisions/ADR-0006-book-layout-m0.md. A Status paragraph names gf-arch4, and edited sentences are marked "(gf-arch4)".
- Layout: adds runs/<NNNN>-<workflow>/proposals/<kind>-<id16>.<ext> (ADR-0021). `.capdesk/config.yaml` is now "local settings, schema 1" (ADR-0020).
- Run manifest: adds `dispatch_forced` (ADR-0020) and `proposals[] {kind, id, path}` (ADR-0021). Each verdicts[] entry is now {gate, artifact, items, verdict, reasons, record}:
  - artifact: the reviewed stored path, or null;
  - items: the reviewed proposals;
  - record: the verdict artifact's own path.
- compliance-verdict front matter: exactly one of `subject` or `items`, plus `gate`.
Affected tickets: CAP-007 (init writes config schema 1), CAP-024 (manifest fields), CAP-034 and CAP-036 (verdict fields), CAP-037, CAP-038.
