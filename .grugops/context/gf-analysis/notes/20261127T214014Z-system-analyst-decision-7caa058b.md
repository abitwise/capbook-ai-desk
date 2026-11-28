---
id: 20261127T214014Z-system-analyst-decision-7caa058b
kind: decision
by: system-analyst
at: 2026-11-27T21:40:14.778Z
verified_by: 
confidence: medium
refs:
  - FEAT-002
  - FEAT-003
  - req:FR-01
  - ADR-0006
supersedes: 
seal: sha256:c1da3d8ab4e919bad2064537e4e345ddbb7625452665ad8e5f99799d9da97c0f
---

How M0 records the owner's confirmation at setup. ADR-0006 handed this behaviour question to the System Analyst. These rules come from design 11 (approval mode chat), invariant 5 and FR-01. Storage location stays with the Architect.

1. Order. Nothing an agent drafts becomes book state before the owner confirms it. Sequence: draft in .capdesk/scratch/ -> `policy validate` -> shown to the owner -> the owner's own message approves THAT item -> only then `policy set`, or `artifact submit` for strategy, strategy-digest and profile. The first position version is applied only after the owner confirms the dry-run diff.
2. Per item. Approval mode chat: the Desk Lead records an approval only when the owner's own message in the current conversation approves that specific item, and the record stores the instruction (design 11). Items at setup: policy, strategy, digest, profile, positions. An approval of one item does not cover an item that was not shown.
3. Content, per item: the id of what was approved (policy version id, artifact path, position version id), the owner's instruction verbatim, the run id, the approval mode. Written by the core and ledgered. Never typed into a book file by an agent.
4. Location: for the Architect. The candidate that needs no M1 journal is a gate entry in the setup run manifest, next to `verdicts`; another is the stored item's front matter. Not decided here.
5. Testable result: after setup, each confirmed item has exactly one confirmation record that names its id and quotes an owner message. No policy version in policy/ lacks one.
6. Reading, UNKNOWN - verify (BA/PM): design 9.1 "a policy change is a decision record" applies from M1, when the journal exists. The first policy is a creation confirmed under rule 2, not a POLICY_CHANGE. If BA/PM reads 9.1 otherwise, the journal (FEAT-009) or a minimal decision record moves into M0.
7. Approval mode terminal: not needed for the M0 exit. Whether M0 supports it is UNKNOWN - verify. Proposed: if unsupported, setting it is refused rather than ignored.
