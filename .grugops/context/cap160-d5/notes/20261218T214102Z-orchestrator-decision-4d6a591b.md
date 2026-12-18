---
id: 20261218T214102Z-orchestrator-decision-4d6a591b
kind: decision
by: orchestrator
at: 2026-12-18T21:41:02.671Z
verified_by: 
confidence: high
refs:
  - CAP-160
  - OI-160-2
  - d264533f
  - 7edb241c
supersedes: 
seal: sha256:9a1d90c1c6ee66b1b6c85cbec74ca64eb4d5be2fcf36782072880d816fd0aa8d
---

Routing: CAP-160 D5, criterion 6 (F5, the alternates leak). The owner approved OI-160-2 on 2026-12-18 (note d264533f, context `owner-decisions`, item 4), so criterion 6 is now due. It is not built at 391061a7.

**Task.** Build D5 only, as the branch's last commit, per plan 7edb241c (context `tl-160-152`) and the "D5" lines of the ticket. Read the approved wording in ca2ab72e 2-b (context `cap160-oi`), confirmed in ec3783c7 (context `cap160-arch2`).
- Worktree /tmp/capdesk-cap160, branch `grugops/ticket-to-pr-CAP-160`, start at 391061a7. Do not work in /tmp/capdesk-cap160-qe; QE merges your commit.
- Files: `test/helpers/fixture-cache.ts` and tests appended to `test/build/fixture-cache.test.ts`. No existing test line changes. If one must, stop and report it.
- Criterion 6's two unchanged cases also need to hold: an output without an alternates file is still stored, and the existing leak tests pass unedited.
- Show the new test red without the fix. Record criterion 7 counts for the file (GITHUB_ACTIONS=true and unset), lint, typecheck and build.
- No full-suite run and no heavy file. The batch T2 is the Orchestrator's.

**Out of scope:** ADR-0035 and AGENTS.md text (the Architect, after this), CAP-162's other hardening, the board.

**Hand-back.** One note in this context (`cap160-d5`), written from the main checkout, with the head commit, evidence and any gap. Then run `claim.js done cap160-d5` there. Do not push and do not merge.
