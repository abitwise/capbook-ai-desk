---
id: 20261204T194237Z-software-engineer-mid-observation-d86a1890
kind: observation
by: software-engineer-mid
at: 2026-12-04T19:42:37.023Z
verified_by: 
confidence: high
refs:
  - CAP-125
  - EPIC-001
  - ADR-0016
  - NFR-13
supersedes: 
seal: sha256:85b0f3502dbaca819256e46547d3adce69a05d08ba794cc1531a1dfd9b40fcc6
---

Candidate at 9e35f6a from 18da678. Workflow commit 6966dc3 removes three Node 24 legs and puts the totals job on 26.x. Exact existing-test commit 9e35f6a updates both workflow files and three totals suites. Each test case remains. Focused gate on the workflow change with the old test pins failed exactly 18 of 63. Candidate with the aligned cases passed all 63 across six files. Independent YAML and runtime parser comparison confirmed two Node 26.x rows on Ubuntu and macOS and totals setup on 26.x. No unknown Node 24 config in workflow. Full gate running on Node 26.12.1. Exact candidate has been presented to the owner for conditional acceptance.
