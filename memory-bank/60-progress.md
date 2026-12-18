# Progress
_Updated: <date>_

<!--
  FORMAT — read before you add an entry. (clear voice; this is a technical file, not a role prompt.)

  This file is the running status log. Each status entry is a level-two heading that starts with
  an ISO date, followed by the entry's text, for example:

    ## 2026-10-21 — <summary>

  Add a new entry at the end of the file. When this file passes its budget (BUDGETS.progressBytes),
  `node tools/grugops/state-roll.js <repo-root>` moves the oldest entries, whole, to the end of
  memory-bank/plans/archive/progress.md. Only dated entries move.

  Standing directives and rulings are not status entries. Write each one as a decision record in
  memory-bank/50-decisions/, never here.

  The file ships with no entry.
-->

## 2026-12-18 — Orchestrator handoff for a fresh session

**State**
- `main` = `origin/main` = 0fe69908 (batch 53).
- `grugops/planning` is ahead with planning commits only. Push them with: ff `main`, fetch, ancestor check, then `git push origin main:main`; never force.
- Hosted run 50344829077 is green on both legs. Its timeout survey (`scripts/survey-timeouts.mjs`) has not been run; do it before the next landing.
- Done today: CAP-153, 025, 026, 030, 148 and 166.
- The owner's decisions of 2026-12-18 are in note d264533f (context owner-decisions):
  - D-31-1 option A;
  - OI-160-1, 2 and 3 approved;
  - S166-3 approved;
  - D-046-1 option A;
  - agy approved (the sign-in is still to do);
  - CAP-152 B-E1 to B-E4 signed.
- The grugops kit folder `~/.grugops` is missing; the owner reinstalls 3.1.0. Dispatch no agent until `.grugops/install.json` kitRoot resolves.

**Gate**
- `.orchestrator-local/gate5.sh <worktree> <label>` (gitignored) runs T2 on one core under the suite lock and exits 3 if the lock is held. It reads `calib.txt` from the same folder. Output goes to `$GATE_OUT` (default `/tmp/capdesk-gate`).

**Next, in order**
1. **CAP-160** (QE head 65cdfabf in /tmp/capdesk-cap160-qe): the Architect lands the ADR-0035 §2.4 text (ec3783c7 plus residuals) and the AGENTS.md CI-mode wording (OI-160-3). Then it goes in batch 54.
2. **CAP-152** (engineer head ea8050cf in /tmp/capdesk-cap152, note 60144f04):
   - code review, then QE with the product mutant;
   - BA/PM rewords criteria 1, 3, 5, 6 and 7 and A1/A2 (the base is 0bf5db89; criterion 5 should use +10000000; criterion 7's reference is batch 52's T2, 2172 s);
   - then batch 54 with CAP-160 and one T2.
3. **CAP-041:** the senior engineer, per TL plan 6e742316 (held for the kit).
4. **CAP-031:** BA/PM writes in BLOCK_OUTDATED (D-31-1 A), then re-plan.
5. **CAP-046:** Tech Lead plan (D-046-1 A unblocks criterion 13 and the goldens).
6. **S166-3:** implement before the first of CAP-027, 028 or 029 merges.
7. **BA/PM follow-up** for CAP-148 gaps G1 and G2.
8. **state-check finding:** `memory-bank/plans/tickets/CAP-026.md` is over its 64 KiB budget; trim or archive its board notes.

**Worktrees to clean up**
- After their merges: /tmp/capdesk-cap148, cap148-qe, cap166, cap166-qe and batch53 (CAP-148 and CAP-166 are Done), plus the old base-aadbce40, cap144, cap144-qe and cap158.
- Keep /tmp/capdesk-cap152, cap152-base, cap160 and cap160-qe.
- Old open claim: cap146-tl.
- The `.claude/skills/*/SKILL.md.grugops-edited-*` files are installer backups for the owner.

**Owner items still open**
- The agy interactive sign-in (CAP-110).
- Q-046-4.
- CAP-165 option 3 and the spaces risk; CAP-167; D-26-6; OI-033-1; CAP-162 OI-162-1; the ADR-0034 swap; the legal question.

## 2026-12-18 (late) — Orchestrator handoff, batch 54 in preparation

**State.** The kit is back at 3.1.0. Planning commits are on `grugops/planning` and local `main`; nothing has been pushed since 13b3a034. The timeout survey of run 50344829077 is done (note 9383e4ba).

**Batch 54 = CAP-160 and CAP-152**
- **CAP-152** (ea8050cf): review c139be65 and QE 5dc44bc3 passed. It waits for the owner's answer on the wording edits (note 92e7def0, edits 1 to 5, plus "apart from the `builder N ms` time" in criterion 3). Criterion 7 takes its figure from the batch T2.
- **CAP-160** (engineer head 40f99712, note 533d7588): QE round 5 runs (task cap160-qe5). Then the Architect updates three §2.4 passages for the new slash rule, and the final head gets a code review (the last pass was at ed709780).
- `AGENTS.md` and ADR-0035 in the main checkout hold the approved CAP-160 text, **uncommitted on purpose** (note 6d2ffaf8). Commit it with the batch.

**CAP-041** (433c2282): Security blocked it (note 57f0604c, S-1 HIGH). Next: the Architect's ruling (cap041-arch2), the fix, a Security re-check, QE (which also rules on E-041-1 to E-041-4), the code review of the final head. The ADR-0026 and ADR-0036 pointer text is drafted in note 20e4e3d3.

**Then.** CAP-046 plan (cap046-tl). BA/PM: fold note 650d0a12 into CAP-040, FEAT-034 and CAP-168, and CAP-031 (D-31-1 A). S166-3 before the first of CAP-027, 028 or 029 merges.

**Asked of the owner, not answered yet**
- **D-041-1 (blocks CAP-041, note 816fef2f):** generate refuses on a broken ledger (option A, recommended).
- The CAP-152 wording edits.
- One sentence in ADR-0035 §1.4: the cache also refuses the checkout path and the cache path.
- OQ-168-1: CAP-168 on the M0 exit list (recommended yes).
- OQ-169-1: an upgrade that turns a folder into a file (recommended no).
- OQ-170-1: count G1 as history and document G2 (recommended yes).
