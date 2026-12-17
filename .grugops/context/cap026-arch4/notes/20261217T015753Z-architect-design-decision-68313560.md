---
id: 20261217T015753Z-architect-design-decision-68313560
kind: decision
by: architect-design
at: 2026-12-17T01:57:53.503Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - cap026-arch4
  - ADR-0032
  - ADR-0002
  - ADR-0026
  - 20261217T015634Z-architect-design-decision-da1cf298
supersedes: 
seal: sha256:d9d29ab8a5b97be6a4efc76fc1967934920db5a3ef864c233589c7b68b85b593
---

Applied the class (a) and (b) ADR texts of note da1cf298. Insertions only (22 lines, 0 removed); no accepted sentence changed. Not committed.

- ADR-0032: a Status paragraph; decisions 6 (section check) and 7 (the run's own workflow and as-of), each marked as built by the follow-up ticket "Pack engine guards before the first builder", not by CAP-026; one Consequences line (reads are not recorded, C26-4).
- ADR-0002: a Status pointer (S26-2). It states the measured fact and points to ADR-0032 decision 6. D-26-6 is not applied and not named; the pointer reads correctly without it.
- ADR-0026: a Status pointer (review L1).
- Left to BA/PM: the FEAT-016 condition, the CAP-026 scope sentence, the new ticket and the builder ticket lines.

Where the text needs care:
1. Decision 3 says "No input reaches this guard". Under decision 6, book text can reach it, but only through a builder that breaks the rules. `INTERNAL_ERROR` stays right, because the fault is the builder's. The sentence is accepted text and was not edited.
2. The follow-up ticket had no id when this was written, so the ADR names it by title. Add the id when BA/PM has cut it.
3. ADR-0010 and the ADR-0026 code table have no pointer to decision 7. None was drafted, so none was added. The follow-up ticket can add one when it registers `AS_OF_MISMATCH`.

Not checked: no test or gate was run. `AS_OF_MISMATCH` is still not in the code registry.
