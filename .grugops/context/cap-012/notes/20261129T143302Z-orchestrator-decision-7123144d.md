---
id: 20261129T143302Z-orchestrator-decision-7123144d
kind: decision
by: orchestrator
at: 2026-11-29T14:33:02.587Z
verified_by: 
confidence: high
refs:
  - CAP-012
supersedes: 
seal: sha256:40ea5678ee84a52a8c5a41ab04bcd5c79a587e02bb87b3bcc3e29da9c8a85d7c
---

Tech Lead re-plan accepted, 2026-11-29 (note 20261129T143135Z-tech-lead-decision-b4a04cb1; cap-012-tl2 closed). Sum 10, senior, 10 tasks, 17 files; it replaces 159ffbaa. Dependencies met on local main. No trigger match, with one judgement call: the CAP-064 path trigger ("a flag value") against `--approval-file`, read as no match because the path is only read, never written, never a book path. A match would make CAP-064 a hard prerequisite, so Security/NFR confirms it before the pull (subtask cap-012-sec1). BA/PM gf-plan35: size S -> M per the ticket's size rule, and a cross-reference between criterion 18 and CAP-065 criterion 9. Architect gf-arch37 (non-blocking): ADR-0006 lines 36-37 vs 162 on where strategy-digest and profile artifacts are stored. Merge order: CAP-066, CAP-065, CAP-015 (preferably), CAP-012, then CAP-010 and CAP-008. Stays in Ready for Dev.
