---
id: 20261214T091221Z-software-engineer-observation-453df515
kind: observation
by: software-engineer
at: 2026-12-14T09:12:21.806Z
verified_by: 
confidence: high
refs:
  - CAP-146
  - cap146-dev
  - 20261214T090714Z-tech-lead-decision-a92510d2
  - 20261214T090810Z-orchestrator-decision-8d856f68
  - NFR-10
  - ADR-0026
  - branch:grugops/ticket-to-pr-CAP-146@e0bd4cbd
supersedes: 
seal: sha256:ae41d56670ddd833b497b2185e678746cbedaa22cbf8b2b4e02e139e357b74de
---

CAP-146 implemented per plan a92510d2 (task cap146-dev, level mid). Branch grugops/ticket-to-pr-CAP-146, head e0bd4cbd, cut from local main f77493e4, worktree /tmp/capdesk-cap146. Not pushed, main untouched.

Files (2, one commit):
- src/core/book/git.ts (hasHistory): in the for-each-ref catch, return false only when `rev-parse --git-dir` fails, otherwise fall through to the existing HEAD check; doc comment gains one clause. +5 -2 lines. No change to init.ts, gitInit, messages, hints, codes or docs.
- test/cli/cap146-init-ref.test.ts (new, 6 tests): criterion 1 loose and packed, criterion 2 (incl. delete-ref re-run gives a whole book, 1 commit, clean status), criterion 3 loose and packed (QE g1b fixtures), and a hasHistory unit pin (true rows for the c1, c2, c3 fixtures; false rows for no .git, empty .git dir, .git file of garbage, HEAD garbage). Each refusal asserts exit 2, exactly 1 error INIT_TARGET_NOT_EMPTY, message holds the dir and "the git repository already has commits", exact hint, data.entries [], no MISSING id in stdout or stderr, 0 book paths, HEAD and the damaged ref/packed-refs byte-identical.

Plan mapping: T1 and T2 done, T3 done (see observation note). Criteria 1 and 2 pinned to INIT_TARGET_NOT_EMPTY exit 2 as planned. No E-lines; no existing test edited.
