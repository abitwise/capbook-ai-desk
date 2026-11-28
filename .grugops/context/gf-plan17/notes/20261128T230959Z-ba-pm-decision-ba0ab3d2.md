---
id: 20261128T230959Z-ba-pm-decision-ba0ab3d2
kind: decision
by: ba-pm
at: 2026-11-28T23:09:59.739Z
verified_by: 
confidence: high
refs:
  - CAP-058
  - CAP-059
  - CAP-052
  - ADR-0002
  - 20261128T230616Z-architect-design-decision-6a5213f6
  - 20261128T230219Z-ba-pm-decision-674bc6d5
supersedes: 
seal: sha256:cde8f8cec5f539828340e0845e875bbd7436cf6cf8f232ff372d7a14ba1690b1
---

BA/PM, subtask gf-plan17, 2026-11-28. Ready -> Ready for Dev check (Definition of Ready plus the analysis and design record check, as for CAP-056 and CAP-057) on CAP-058, CAP-059 and CAP-052. All three PASS. BA/PM recommends Ready -> Ready for Dev for each. The Orchestrator moves the rows. Ready for Dev is 1/6, so it would be 4/6 after the moves.

## CAP-058: PASS (size S, P2). Scope and acceptance unchanged
- Analysis record: none needed. It is test-only hygiene with no feature behaviour for the System Analyst to map. The characters, lines and expected code point sequences are measured in the ticket and in note 20261128T230219Z-ba-pm-decision-674bc6d5.
- Design record: none needed. No ADR rule is touched. The run-time values stay as NFR-14 and ADR-0026 set them, which criterion 2 proves. The escape form, the guard shape and its file name are Tech Lead plan choices. The CAP-056 checker (test/build/src-layout.test.ts) is the precedent for a test that reads git ls-files.
- Re-measured on main 1c360d5: the same 3 lines (rows.test.ts 391 and 410, rows-qe.test.ts 209), with no raw character in src/. Every grugops/ticket-to-pr-* branch carries either 0 or those same 3 inherited lines. The CAP-007 branch does not change test/core/positions/, so either merge order keeps the cleanup.
- Edit: one re-check paragraph under Readiness, and one dated board-notes bullet.

## CAP-059: PASS (size XS, P2). The missing input is met by ADR-0002 rule 2 gf-arch23 (20261128T230616Z-architect-design-decision-6a5213f6)
- Scope: the pattern is exactly ".claude/", anchored, and is neither ".claude/**" nor "**/.claude/". The text that left the form to the Tech Lead is replaced.
- Criterion 2 adds src/.claude/x.ts and .claude-x/y.js, both measured false in gf-arch23. A "**/.claude/" or looser pattern now fails acceptance.
- Criterion 4 names the exact entry. Criterion 3's worktree count now reads "held 50 to 51 on 2026-11-28".
- The Dependencies line marks the amendment met. The Trace says "amended in gf-arch23".
- Analysis: build-internal, with no feature behaviour to map (the CAP-001 and CAP-056 precedent). Design: the gf-arch23 note.
- Dependencies: CAP-001 is Done. CAP-052 also edits eslint.config.js (rebase note).
- Edits: the above, a re-check paragraph, and one dated board-notes bullet.

## CAP-052: PASS (size M, P1). gf-arch23 confirms the B2 reading of "a subpath"
- Scope B2 now records the ruling. A subpath is yaml/ or zod/ followed by one or more /-separated segments, each non-empty and neither . nor .. . The rule reads only the specifier text, never the exports maps. The gf-plan15 condition ("B2 returns to the Architect if read otherwise") is closed.
- Acceptance aligned to the ADR's named lists:
  - criterion 17 adds zod//v4 (7 cases);
  - criterion 18 adds zod/v4/core (8 cases);
  - the size note now counts 19 synthetic cases, and the size stays M.
  - Nothing is relaxed or dropped. The criterion 16 backslash lines are untouched.
- Analysis is recorded in the BA/PM notes gf-plan6/7/8/9/15, the Security/NFR cap-001 L1-L4 note (20261127T232719Z-security-nfr-decision-3a508e9c) and the CAP-056 QE gaps (20261128T220541Z-qe-e2e-observation-557af148).
- Design is recorded in ADR-0002 rule 2: gf-arch13, gf-arch14 (20261128T002146Z-architect-design-decision-c524f8f9), gf-arch15 and gf-arch23. No open Architect question.
- Dependencies: CAP-001, CAP-005 and CAP-056 are Done. test/build/src-layout.test.ts, scripts/check-licences.mjs and the coreSyntax/modelSyntax arrays are on main 1c360d5.
- Edits: the above, a re-check paragraph, and one dated board-notes bullet.

## Checks
- A grep -P with the Orchestrator's invisible set over the three tickets: 0 matches (exit 1). Literal backslash-u-plus-4-hex text: 0 matches. C0 other than tab and LF: 0 matches.
- Not touched: board.md, memory-bank/50-decisions, CAP-010, CAP-015 and all code. git diff --stat shows only CAP-052.md, CAP-058.md and CAP-059.md.
- For the Orchestrator: the criterion additions in CAP-059 (2 paths) and CAP-052 (2 specifiers) go beyond wording. They pin the ADR-0002 gf-arch23 rulings in acceptance. Revert them if wording-only was intended. Neither verdict depends on them.
