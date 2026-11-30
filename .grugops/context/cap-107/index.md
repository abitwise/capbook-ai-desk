<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap-107

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-11-30T21:21:27.262Z | decision | tech-lead | high |  | Tech Lead plan, CAP-107, subtask cap-tl-batch1, 2026-11-30. Planned against origin/main 569920f (read with `git show`/`git grep`; no worktree, no probe, no suite run). Local main 102e203 (batch 29: CAP-102, CAP-002) was checked for the same lines: no difference in any file this plan touches except `test/cli/doctor.test.ts` (CAP-102, :711/:747, no line shift above :920). Inputs: ADR-0004 and ADR-0011 lines marked gf-arch69; Architect note c0bfff90 (gf-arch69); Security/NFR note cb12bfe9 (R-104-S1) and QE note 026bbc43 (G3), context cap-104; owner-decisions note f620ae8d item 9 (Part B E-1 to E-5 signed by name). |
| 2026-11-30T21:33:32.120Z | decision | software-engineer | high |  | Engineer note, CAP-107 (cap-107-dev), 2026-11-30. Branch grugops/ticket-to-pr-CAP-107 from base 569920f (origin/main). Head 734e6c4. Status: DONE, ready for review. Nothing pushed, main untouched. |
| 2026-11-30T21:49:09.968Z | decision | qe-e2e | high |  | QE/E2E review, CAP-107 (cap-107-qe), 2026-11-30. Branch grugops/ticket-to-pr-CAP-107, reviewed 734e6c4 on base 569920f; QE head 40c66c7 (one QE commit, new file test/cli/cap107-qe.test.ts, 7 tests, additive). Isolated worktree; nothing pushed; main untouched; board and ticket not edited. |
| 2026-11-30T21:56:04.195Z | decision | security-nfr | high |  | Security/NFR, subtask cap-107-sec, 2026-11-30. Verdict: **PASS_WITH_RISKS**. No required fix. CAP-107 may move In Security/NFR -> Ready for UAT. Part A closes R-104-S1 (the replace-ref cloak) for every git child of the CLI. |
