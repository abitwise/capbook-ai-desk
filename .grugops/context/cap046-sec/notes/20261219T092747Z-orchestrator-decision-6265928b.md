---
id: 20261219T092747Z-orchestrator-decision-6265928b
kind: decision
by: orchestrator
at: 2026-12-19T09:27:47.385Z
verified_by: 
confidence: high
refs:
  - CAP-046
  - 24516e38
  - 44280881
supersedes: 
seal: sha256:6d3874e4affc133682f01442c6b9586b8c1f9bc08c0c54754c02ab84ff3dcd1a
---

Routing: Security/NFR review of CAP-046.

**Subject.** 6b2f7e4c (worktree /tmp/capdesk-cap046) against 94716ae6. Code review passed (note 24516e38, context `cap046-review`); plan 56dab4a4 (`cap046-tl`); engineer note 44280881 (`cap046-dev`). QE runs at the same time (cap046-qe) and may add test commits only.

**Task.**
- NFR-14: owner text in the `changes`, `stale` and `inbox` blocks. Try text that looks like a block marker, a heading, a fence, a table cell or an instruction, and blank or invisible characters.
- `--since`: a caller input that names a version. Malformed, ambiguous and foreign refs; what the messages echo; what is read.
- NFR-15: say whether the heavy cases for criteria 16 and 22 cover the largest inputs. The figures come from QE's run or the batch gate.
- Anything the new reads open: links, sizes, files outside the book.

**Limits.** Read-only on the branch; synthetic throwaway books, removed when done (/tmp has a user quota of about 12 GB). Light files on core 0; no full suite and no heavy file.

**Hand-back.** One note in this context (`cap046-sec`), written from the main checkout, with the verdict, the commit, required fixes and accepted-risk items. Then run `claim.js done cap046-sec` there.
