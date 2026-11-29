---
id: 20261129T192354Z-orchestrator-decision-c8063e19
kind: decision
by: orchestrator
at: 2026-11-29T19:23:54.982Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - CAP-010
supersedes: 
seal: sha256:6ccb28551b59fb75474843a95ec769e63e5aff2edbf4f780f0f1649852ae9a40
---

CAP-075 plan accepted, and the order with CAP-010 ruled, 2026-11-29. Tech Lead note: 20261129T192318Z-tech-lead-decision-38d5c3a4. Sum 6, mid, T1-T5. Removing the "too many aliases" catch is accepted.
Order: CAP-075 merges BEFORE CAP-010. CAP-010 (in development, commit 1546343) has built what ADR-0001 rules out: an exported parseBookNoAliases / refuseAliases seam, with parseBook still resolving aliases, and an alias check inside the surrogate pass, against the gf-arch43 order. Its yaml-alias.test.ts pins both. The running CAP-010 engineer cannot be re-briefed. So CAP-010 gets a rebase round after it reports, which it needs anyway because CAP-008 and CAP-075 land alongside it. In that round CAP-010:
- takes main's yaml.ts;
- drops the seam;
- calls plain parseBook everywhere, its instruments.yaml reader included;
- corrects its own unmerged alias tests.
Those tests are not merged, so changing them is CAP-010's own work and needs no test-integrity approval. Merging CAP-075 first avoids editing merged tests, which would need a human approval under checkpoints.test_integrity: block.
Unrelated finding carried for a later hardening ticket (BA/PM to cut at a later touch): a hand-made book file with a list or map as a map key (`[a]: 1`) makes the yaml library print a warning on stderr.
CAP-075 moves Ready -> Ready for Dev -> In Development. Engineer subtask cap-075-dev (mid), branch from local main a5ee32c.
