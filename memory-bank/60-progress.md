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

## 2026-12-18 (late) — Batch 54 in preparation

**State.** The kit is back at 3.1.0. Planning commits are on `grugops/planning` and local `main`; nothing has been pushed since 13b3a034. The timeout survey of run 50344829077 is done (note 9383e4ba). The owner answered all six open questions (note 923afe36, context owner-decisions).

**Batch 54 has landed** (CAP-160, CAP-152, CAP-041): T2 PASS at a68f202e (run 3, 10958/10958), local `main` fast-forwarded and pushed 2026-12-19T09:18Z (the gate ended 01:25Z; the session stood idle until 09:18Z, cause not known). Hosted CI run 50469913598. Hosted CI is green on both legs and the timeout survey is clean (note in gf-orch). Open: ask the owner to accept the three by name (CAP-041 with E-041-1 to E-041-4 and risks A-1 to A-4). ADR-0035 stays uncommitted until the owner approves §2.4. The /tmp user quota (about 12 GB) failed run 2: check `df -m /tmp` before a gate and remove landed worktrees.

**Batch 55 has landed** (CAP-046, CAP-172): T2 PASS at 768486d0 (11061/11061), pushed 2026-12-19T11:05Z. Hosted CI is green on both legs and the timeout survey is clean (note in gf-orch). Open: the owner's acceptance (CAP-046 with E-046-1 to E-046-8 and risks R1, R2; CAP-172 with E-172-1 and E-172-2). The macOS leg took 54 of its 75 min, 12 of them `render-heap`: plan in note cdf5a99e; its tickets are CAP-179 (Ready; dispatch when CAP-028 is on `main`, before T7 of CAP-173), CAP-180 (after CAP-155) and CAP-181 (light tests, needs a Tech Lead score). Q4 of that note (macOS as two jobs) goes to the owner only if the hosted run with CAP-173 passes 60 min; it must be in place before CAP-027 or CAP-029 lands.

**Batch 56 has landed** (CAP-170, CAP-168, CAP-050): T2 PASS at 0b0561a0 (11198/11198), pushed 2026-12-19T13:05Z. **Hosted run 50490935677 is red on macOS**: 1 of 11198, CAP-168 criterion 4 (`short-write.test.ts:354`, exit 0 under `ulimit -f`); cause (cap168-mac, note c781c7d7, from Apple's source, not run on a Mac): the test set-up, because macOS checks the limit against the descriptor's offset, which is 0 after an append-mode open. 714336d7 on grugops/fix-CAP-168-macos makes the test prove its premise, so macOS stays red until the owner answers decision 25. No push until then, batch 57 included. The survey shows no other time limit in reach. Then: the owner's acceptance (CAP-168 with risks 168-A-1 and 168-A-2 of 664b624e; CAP-050 with E-050-1 to E-050-3 and risks 050-A-1 and 050-A-2 of aa293510).

**Now:** CAP-028 (5dba5379, merged with batch 56) and CAP-051 (489342c0) are In Review. CAP-028: code review passed (1fe0c0a3); QE (7881bebb, head 0b6f7909) and Security (b17350c0) passed. The batch 57 T2 must record `render-heap` for its criterion 10. CAP-173 T4 to T6 are built at ed79050d (note c51793fd); QE approved E-173-2, E-173-3 and E-173-5 (d758c002); CAP-173 T1 to T6 are In Review at 8e6a346f (cap173-review and cap173-sec run; cap173-qe routed; then merge `main` in, `docs/commands.md` conflicts); the final E-173-1 (17 lines, note c97295ad) is put to the owner. arch028 answered (note 4f011f1b, decision 24); CAP-028 can merge as it is. CAP-051: code review passed (7dd2d27e), the memory probe passed (note in cap051-dev2), Security (c510817e) and QE (7671cd20, head 87dd693e) passed, cap051-review2 passed (665e6130). Until CAP-033 lands, every gated apply in an open run is refused (`run abandon` is the way on). CAP-173 T1 to T3 are built at a9af7817 (note 310f52e4); T4 to T7 stack on CAP-028; its kit edit E-173-1 (d32fe715) is put to the owner. **Batch 57 has landed on local `main`** (CAP-051, CAP-028): T2 PASS at a638360b (11389/11389), **not pushed**: the push waits for decision 25 and the CAP-168 fix. cap179-dev builds CAP-179. CAP-179 is Ready and starts when CAP-028 is on `main`, before T7 of CAP-173; CAP-181 is built at 7ce0483f and waits for decision 26; the CAP-179 plan is checked (both in note 2eeec1f7, draft patches in `tl181/` in the scratchpad). CAP-031 waits for the owner's decision 2. CAP-175 to CAP-178 and CAP-180 are in Backlog. Scratch: agents share one scratchpad, so every routing note names an own folder.

**Pace.** The window the owner asked for (2026-12-18T23:05Z to 2026-12-19T02:45Z) is over. Normal pace: the started work goes on within `queue.wip_limit`.

**Asked of the owner, not answered yet** (the numbers are the ones used in chat; yes recommended to all; a yes is valid only from the owner)
1. OI-033-1: no verdict by path on `strategy.md` (ADR-0021, a CAP-033 criterion).
2. CAP-031: at most 8 render keys in a draft; criteria 10, 17 and 19 (note 20200f42; ADR-0033 decision 6).
3. CAP-029 criteria 1 to 3 (note 50d4e73f; still fits, note 5201fff9), and the mapping checks move to CAP-018 (5201fff9).
4. D-171-1, CAP-171 option A (note 8d470eb9).
5. The new ADR-0035 §2.4 text (note 4c8340c4).
6. CAP-168 criterion 8 (corrected wording in ad053cdd) and OQ-168-2, CAP-174 (note 3f34ebd0; ADR-0004).
7. CAP-040: OQ-040-1 option A and criterion 8 (note 0f8c6f14).
8. QE runs the Claude Code half of CAP-003 (note 6ef67c37).
9. OQ-165-1 option 3, with the trailing-spaces risk (note 416737f8).
10. O-142-1, the `ledger adopt` line in NFR-15 (note 35047c8e).
11. The CAP-142 test file on `HEAVY_TEST_FILES`.
12. CAP-043 starts when CAP-036, 037 and 042 are merged; CAP-069, 164 and 165 come first.
13. OQ-0030, `changes` skips a finished status run without a report (note 3f34ebd0).
14. OI-033-2, the `VERDICT_REQUIRED` criterion for `artifact submit` (note cd8534e8).
15. ADR-0032 decision 8 (note 6b6c2aa7), the ADR-0021 pointer (note 0277a432) and the subject forms (note a0765b04).
16. The evidence checklist, 11 new lines (note b71eb550), and the stored strategy or policy as reference text in the Compliance pack (note 5201fff9).
17. OQ-027-1, not urgent (note a0765b04).
18. OQ-176-1 (CAP-176, note 5032b82e): M0 does not need CAP-176 (hints after an `init` that stopped halfway); BA/PM then narrows the sentence in CAP-043 to a damaged git repository. Recommended: yes.
19. ADR draft 1 of note ad8afa70 (ADR-0026, 0004, 0011): after an `init` that stopped halfway, the hint says to move everything except `.git` out and run `init` again; capdesk deletes nothing. Recommended: yes.
20. ADR draft 2 of note ad8afa70 (ADR-0004, an exception to NFR-03): accept that a ledger file swapped during a write can lose an entry while the command reports success, and that `doctor` misses it in one case; revisit before M2 `monitor`. Recommended: yes.
21. Q1 of note cdf5a99e: raise the hosted CI job limit from 75 to 80 min when CAP-028 merges (`ci.yml`, `test/ci/workflow.test.ts`, ADR-0016, whose own rule gives 80). Recommended: yes.
22. Q2 of note cdf5a99e: `positions-import-heap` places its starting book by hand (CAP-123 criteria 1 and 2; the owner left this out on 2026-12-14). Saves about 2.3 min on macOS. Recommended: yes.
23. Q3 of note cdf5a99e: one `show` child stands for all record kinds that read the same files (CAP-173 criterion 8, possibly CAP-027 criterion 16 and CAP-029 criterion 7). Saves about 0.8 min; a memory fault in the text step of one kind would go unmeasured. The Tech Lead gives no recommendation; the Orchestrator recommends no. Due before the heavy case of CAP-173.
24. The Desk Lead pack always shows the two inbox counts, placed before the digest (ADR-0008 fill order, draft in note 4f011f1b; at most 230 bytes). Recommended: yes. After a yes: the Architect amends ADR-0008, BA/PM cuts one XS ticket (it restates CAP-028 criterion 2), to land after CAP-028 and before CAP-043.
25. **First: it holds every push.** CAP-168 criterion 4 on macOS (note c781c7d7): `ulimit -f` does not stop an append there. A (recommended): the real limit counts on Linux only, and on macOS the test asserts that the limit does not stop the append; criteria 1 to 3 cover short writes there with a mocked disk. B: a small disk image that is really full on macOS (untried, more set-up).
26. CAP-181 criterion 1: raise the limit for `cap129-command-listings` from 50 to 60 per cent of the base time (measured 54.2, note db7df898); the other two files keep 50. Recommended: yes.
Also: the owner signs in to the Antigravity CLI (CAP-110); E-173-1 when its diff exists; D-26-6 and the older items.

**M0 critical path (note 6ef67c37).** CAP-046 > 031 > 033 > 048 > 037 > 043 once CAP-050 is split (agreed, note 4684d8d4; split50-ba applies it). CAP-050 needs no unmerged code and is planned next, then CAP-051 after CAP-041. The split is applied (note cd8534e8): CAP-050 is planned (note 13ebc0e3) and routed as cap050-dev; when batch 54 has landed and a development slot is free, cut /tmp/capdesk-cap050 from `main`, run `npm ci` and dispatch it. CAP-051 is planned (note 47bef408): senior, M, its core half can start when CAP-041 is on `main`; it needs a Security review. The `id` of an `artifact` proposal is settled (note 0277a432; OI-033-3 is closed). The charter and preset of CAP-028 come from the kit that `kit_version` names; the plan is amended (note e85d92a5). CAP-173 is planned (note 498cf99f): senior, merges after CAP-028; T1 to T3 can start when CAP-046 is on `main`. In the routing of cap028-dev, ask for the record-name prefix as a parameter of `bookSection` and `reportSection`. Beside it: CAP-046 > 028 > 173 > 027 > 037, and Antigravity sign-in > CAP-110 > 040. In split50-ba too: `capdesk show` also in `bookkeeper.md` and `compliance-checker.md` (CAP-173); CAP-036, 037, 040 and 041 as dependencies of CAP-042.

**Uncommitted on purpose.** `AGENTS.md` and ADR-0035 in the main checkout hold the approved CAP-160 text (note 6d2ffaf8). Commit them with batch 54, never before. Stage files by name until then.

**Batch 54 = CAP-160 and CAP-152, one T2**
- **CAP-152** (ea8050cf): review c139be65 and QE 5dc44bc3 passed. The approved wording edits 1 to 6 are in the ticket. Criterion 7 takes its figure from the batch T2.
- **CAP-160:** QE passed at 7ba7f2e7 (note 09d76734). cap160-review2 passed (note cda6f298); arch-batch54 is done (note 4c8340c4; its part 2 is committed). **Asked of the owner:** the new §2.4 text. Without an answer the code lands and ADR-0035 §2.4 stays uncommitted. **Batch 54 is cut:** branch `grugops/batch-54`, worktree /tmp/capdesk-batch54 (CAP-160 7ba7f2e7 + CAP-152 ea8050cf); its T2 runs alongside the review (`GATE_OUT` default, label `batch54`). Until it lands, commit planning on `grugops/planning` but do not fast-forward `main`. To land: review pass, T2 pass, ADR-0035 and AGENTS.md text committed, merge, push, watch hosted CI.
- The gate runs on Node 26.15.1, new since the last T2.

**CAP-041** (c3ef3039; In Review). S-1 and S-2 are fixed; Security passed (note 640749b3, risks A-1 to A-4 for the acceptance list). QE passed, head 182aa503 on `grugops/qe-CAP-041` (note 95c772ac; E-041-1 to E-041-4 approved). Code review passed at 182aa503 (note dc3fe9b6). It goes into the recut batch 54 (the ADR text 009c60a7 must be on `main` by then). F3 is ruled: CAP-040 holds the fix (note 0f8c6f14). QE gap 3 (a kill leaves an empty lock file) goes to CAP-168 through BA/PM. The ADR text (009c60a7) and the scope lines are in. Accepted risks A-1 to A-4 (57f0604c) go on the acceptance list.

**Then**
- Owner answers are in the tickets (approved-ba, note 6ace6f1e). Left: CAP-031 criterion 10 says 7 block kinds and needs 10 when it is planned; CAP-170 is built at dc2fb38f (note edfdfd29) and waits for an In Review slot, after CAP-046; CAP-028 is planned (note 7d9f059c): senior, dispatch it when CAP-041 and CAP-046 are on `main`; read the plan with its amendment e85d92a5. It uses the rule of note 6b6c2aa7 (the last stored digest or profile is current; its ADR-0032 decision 8 draft is not applied yet). Before the Portfolio Analyst builder is planned, the Architect says which previous status pack its pack takes; S166-3 is CAP-172 (planned, note f883699b; built at f0bb7c54, note c3154e7d; every pack builder waits for it); CAP-173 is the Portfolio Analyst builder with all six kit lines (Ready, after CAP-046), CAP-027 keeps the Compliance builder (note ad3a459f). D-168-2 and the previous status pack are answered (note 3f34ebd0), so CAP-173 can be planned; the kill case is CAP-174 (Backlog, not needed for M0 exit: no data is lost); the design pass of CAP-027 is done (note a0765b04) and applied (note b71eb550); its evidence checklist has 11 new lines for the owner (yes recommended); arch-m0gaps is answered (note 5201fff9) and m0gaps-ba applies what needs no owner; CAP-037 takes the edit of step 2 in `kit/roles/compliance-checker.md` (not in the ticket yet); the Tech Lead adds the `checkArtifact` line when the CAP-031 plan is amended; OQ-027-1 (equal mapping bytes of two brokers) is an owner question, not urgent; `BLOCK_STALE` still stands in FEAT-004, FEAT-006 and ADR-0002, 0003, 0010, 0015, 0017, 0036.
- **Architect, before CAP-031 is planned:** option A into ADR-0033 decision 4, ADR-0003 step 4 and ADR-0010. The System Analyst fixes the same name in FEAT-006.
- **CAP-046:** built at 6b2f7e4c (note 44280881), worktree /tmp/capdesk-cap046. It waits in In Development for an In Review slot; when batch 54 lands, dispatch its code review and QE (E-046-1 to E-046-8, the three Tech Lead choices, the two gaps). It lands before CAP-031. Q-046-4 stays on the owner list. **CAP-031:** Ready; planned (note 33e40f32), senior, after CAP-046 lands. The cap question is with the owner (note 20200f42). BA/PM still has to add a `context --run --json` step to the Portfolio Analyst and Compliance Checker kit files (plan choice 1). **CAP-168:** planned (note ad053cdd), mid, dispatch when CAP-041 is on `main`, before the core half of CAP-051.
- S166-3 before the first of CAP-027, 028 or 029 merges.
- `cap146-tl` in `pending/` is a leftover of a Done ticket; do not dispatch it.
