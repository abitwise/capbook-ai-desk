---
id: 20261213T172500Z-orchestrator-decision-ce8b5296
kind: decision
by: orchestrator
at: 2026-12-13T17:25:00Z
verified_by: 
confidence: high
refs:
  - CAP-039
  - CAP-140
  - AGENTS.md
  - 20261213T171200Z-orchestrator-decision-e9a87b87
  - 20261213T133502Z-agents-md-scribe-decision-a26d740d
  - 20261213T172000Z-orchestrator-decision-25399a14
supersedes: 
seal: sha256:2348dd13a03c795cb53dab8a2799d61583b18ae2ad4ee16815f6f39eaf5d2a49
---

# Owner decisions 2026-12-13 (second set): CAP-039 accepted; two AGENTS.md rules approved

Owner, verbatim: "CAP-039 accept – Olger; AGENTS.md - ok add these rules ; CAP-068 explain ; Test-edit sign-offs - explain". Earlier the same day: "CAP-140 E-1..E-2 – Olger" (25399a14).

1. **CAP-039 accepted** by Olger Oeselg at candidate 1e36a425 (`grugops/qe-CAP-039`; product 9beae704), per UAT-CAP-039 (U1 to U6, limitations L1 to L10). Answer "accept"; shell not stated. No test edit needs a name. It joins integration batch 46 with CAP-140.
2. **AGENTS.md rules approved by the owner** (the two the Orchestrator asked about):
   - (a) **Suite lock:** every local full-suite run and every heavy-file run holds `/tmp/claude-1000/-home-olger-projects-public-capbook-ai-desk/capdesk-suite.lock` (mkdir plus an EXIT trap). If it is taken, stop and report; no wait loop. One full-suite user at a time. Text proposed by the scribe in a26d740d.
   - (b) **No `git stash`** in any worktree of this repository (all worktrees share one stash list; incident e9a87b87). For a base run, restore a file with `git show <base>:<path>` or use a throwaway worktree. Use a per-task scratch subdirectory.
3. CAP-068 (O-068-1, criterion 6) and the pending test-edit sign-offs: the owner asked for explanations; no ruling yet.
