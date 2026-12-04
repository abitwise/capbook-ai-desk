---
id: 20261204T194022Z-tech-lead-decision-7b51d26b
kind: decision
by: tech-lead
at: 2026-12-04T19:40:22.971Z
verified_by: 
confidence: high
refs:
  - CAP-125
  - EPIC-001
  - ADR-0016
  - NFR-13
supersedes: 
seal: sha256:881b007763d5f977ff0dfed8f2d42b4ca53251cc14b6127557fd44b85d8067b5
---

Dev tasks: remove the three Node 24 rows in .github/workflows/ci.yml, set the comparison runner to 26.x, align test/ci/workflow.test.ts and test/ci/workflow-hardening.test.ts descriptions and pins, and align test/build/test-totals-ci.test.ts, test-totals.test.ts and test-totals-qe.test.ts with real two-leg records. Preserve the existing mismatch, malformed, missing, unexpected and skip cases without changing the compare script. Run a focused red/green check and both full local gates. F1=2 six files; F2=0 exact approach and cases; F3=2 existing CI test pins; F4=0 reuse current workflow and comparator; F5=1 same test layer; F6=1 workflow used across repository. Sum 6, mid, grugops-software-engineer-mid.
