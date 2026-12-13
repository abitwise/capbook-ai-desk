---
id: 20261213T235140Z-orchestrator-decision-0bdc6915
kind: decision
by: orchestrator
at: 2026-12-13T23:51:40Z
verified_by: 
confidence: high
refs:
  - CAP-079
  - CAP-084
  - CAP-090
  - CAP-091
  - CAP-092
  - backlog-ba-hardening
  - 4e367a7d
supersedes: 
seal: sha256:a84ea2efb3f81fd1d69d280a93e241f364035be99e1f0a1e62617822c149f8ec
---

Routing backlog-ba-hardening -> grugops-ba-pm. Re-check five small Backlog hardening tickets against main as it is now (e906931a and later): CAP-079 (INTERNAL_ERROR fixed text for Node system errors, R-076-1), CAP-084 (text-mode output spoofing by free-text values, R62-3), CAP-090 (no lock left when the book root or .capdesk cannot be listed, CAP-087 R1), CAP-091 (init names the errno when the target cannot be searched or read, CAP-087 R3), CAP-092 (init into an unwritable empty target names the fault, CAP-091 follow-up). For each: is it still a real gap on main (read the code; cite file:line), already fixed by a later ticket, or changed in scope; dependencies; size and priority; Definition of Ready. Move those that meet the DoR to Ready (Ready is 5/8: at most 3 moves; pick by priority and M0 exit path, CAP-043's list) and say which wait. Name Architect questions rather than deciding them. Do not edit CAP-025/026/030/031/033/143/144 files. Planning files only; no code, no runs, no `git stash`, no push, no main; stage only your own files; retry on index.lock. Notes in each ticket's context plus a summary in context backlog-ba-hardening; `claim.js done backlog-ba-hardening`.
