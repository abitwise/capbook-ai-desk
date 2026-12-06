---
id: 20261204T134124Z-tech-lead-decision-1c25f18b
kind: decision
by: tech-lead
at: 2026-12-04T13:41:24.244Z
verified_by: 
confidence: high
refs:
  - CAP-121
  - ADR-0029
  - EPIC-001
supersedes: 
seal: sha256:f65c8bebfefa8383657249aa21b94bb16a36f84a6d6c6d44797ad28844600c50
---

Dev tasks. Add repository-root .npmrc containing just min-release-age=7 and a final newline. The setting is self-explanatory and the ticket links the ADR. Keep CI, engines, dependencies, tests and docs outside the patch. Given the file in a clean checkout, verify npm 11.20.0 reads 7, both npm ci forms succeed, npm audit and ls are equivalent, and the lockfile is unchanged. Given scratch lockfiles and public publish times, verify the hold, urgent exception and no-config control with supported npm. Reproduce the accepted warning and successful locked install with Node 24.11.0/npm 11.6.1. Run the unfiltered CAP-099 gate, npm test and other mandatory gates, then leave hosted proof for the owner push. Maintain the exact config-only diff and the owner ruling 337166e3.
F1=0 one file; F2=0 exact config and acceptance cases; F3=1 repository npm configuration; F4=2 first repository .npmrc and no precedent for the release-age configuration; F5=2 clean install, isolated version controls and matrix verification; F6=1 affects dependency resolution for repository callers on supported npm. Sum 6; level mid; adapter grugops-software-engineer-mid.
