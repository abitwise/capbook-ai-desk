---
id: 20261214T174426Z-ba-pm-observation-4208cc6c
kind: observation
by: ba-pm
at: 2026-12-14T17:44:26.731Z
verified_by: 
confidence: high
refs:
  - CAP-150
  - CAP-151
  - CAP-152
  - EPIC-001
  - NFR-15
  - ADR-0001
  - CAP-085
  - 92542267
  - b2e41cd1
supersedes: 
seal: sha256:40b0808ed52373f9b2d406ecd15165eb72ca9e0d536ac83439ecd87eb75bb6be
---

BA/PM cap150-split, 2026-12-14: CAP-150 split per Tech Lead plan 92542267 and Orchestrator decision b2e41cd1. Both children P1, size M, mid, base local main aadbce40 (code tree equals batch 47's eb430dec; the 8 files, test/helpers, vitest.config.ts and src/core/model are unchanged since the plan's base f77493e4, so its line numbers hold).

- CAP-151, Part A (calibration): p4b-2, p4b, p4b-qe, parse-work-calibration. About 415 s. E-lines A-E1..A-E4. Speed criterion: each file faster alone than at base; summed saving at least 207 s (half the estimate), else back to the Tech Lead; counting-child wall under 25 s. Test counts 33, 29, 15, 4. Column: Ready for Dev (5/6). Branch grugops/ticket-to-pr-CAP-151.
- CAP-152, Part B (NFR-15 command files): instruments-heap, prices-heap, positions-diff-heap, positions-import-heap (S1 only). About 93 s. E-lines B-E1..B-E4. Speed criterion: each file faster alone; summed saving at least 46 s, else back to the Tech Lead. Test counts 4, 2, 1, 2; 1536 MiB child count per file equal at base and candidate. Column: Ready (8/8). Branch grugops/ticket-to-pr-CAP-152.
- Both keep NFR-15, the ADR-0001 heavy-child harness (no shared helper under test/helpers, no timeout change, heavy-files tests unedited) and the same test counts and pass conditions. The owner signs every E-line before merge (28e33095).
- CAP-150 stays in Ready as the parent with OQ-150-1..3, S3, S4, the tiers, 2 cores, the light wins and the dropped files. The slice may start before OQ-150-1 (b2e41cd1).
- Correction to plan 92542267: CAP-085 does not edit test/cli/positions-diff-heap.test.ts (CAP-085 criterion 5: no file under src/ or test/ changes). The collision is on the T7 fixture it measures and on the suite lock; B-E3 leaves the fixture bytes unchanged. The Orchestrator sequences CAP-152 against CAP-085 before Ready for Dev.
