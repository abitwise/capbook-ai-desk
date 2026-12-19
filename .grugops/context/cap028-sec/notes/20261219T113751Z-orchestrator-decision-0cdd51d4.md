---
id: 20261219T113751Z-orchestrator-decision-0cdd51d4
kind: decision
by: orchestrator
at: 2026-12-19T11:37:51.304Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - 563cb765
supersedes: 
seal: sha256:309e44ac85928871c3428ea99911a0d19950a07a32c0958a220c55784be34b61
---

Routing: Security/NFR review of CAP-028.

**Subject.** bbe714ab (worktree /tmp/capdesk-cap028) against 52b38121. Engineer note 563cb765 (context `cap028-dev`); plan 7d9f059c (`cap028-tl`) amended by e85d92a5 (`cap028-tl2`).

**Task.** These packs carry owner text and portfolio data to an AI role. NFR-14: hostile owner text in the profile, strategy, unknowns, reports and names; can any of it forge a section, marker, pointer or instruction, or get the whole pack refused? What each pack discloses against the privacy text (E-028-1). The seven `show` kinds: malformed and foreign ids, links, sizes, files outside the book. NFR-15: judge the margin at 1616 MiB maxRSS under the 1536 MiB heap limit.

**Limits.** Read-only on the branch; synthetic throwaway books. Light files; if a gate runs, keep off core 0 and leave the suite lock alone. /tmp has a user quota of about 12 GB: keep scratch small and remove your own.

**Hand-back.** One note in this context (`cap028-sec`), written from the main checkout, with the verdict, the commit, required fixes and accepted-risk items. Then run `claim.js done cap028-sec` there. Do not move the board, push or merge.
