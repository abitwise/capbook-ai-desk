---
id: 20261130T191809Z-security-nfr-decision-24eb4519
kind: decision
by: security-nfr
at: 2026-11-30T19:18:09.563Z
verified_by: 
confidence: high
refs:
  - CAP-105
  - ADR-0011
  - ADR-0024
  - NFR-14
supersedes: 
seal: sha256:69b7a9c7be4e7ef104540b04296f00c1c63b3fdd368ea457225ebedaa7fc5bc6
---

Security/NFR, subtask cap-105-sec, 2026-11-30. CAP-105 on branch `grugops/ticket-to-pr-CAP-105`, reviewed at b3a4e49 (7b0e5fc dev, b3a4e49 QE tests). Base local main 898d3c3. Config: mode lean, asvs_level L1, block_on high, compliance_regime []. The ticket's `## Scope` and `## Risks` are authoritative. Inputs: ADR-0011 "Remedy hints" (gf-arch58, gf-arch64, gf-arch67 H1 and G2), ADR-0024 rule 5 (gf-arch71), CAP-097 Security/NFR note a406d14a (the source of H1), and the cap-105 notes 010f393f (Tech Lead), f948ae41 (engineer) and 8eb70986 (QE). The CAP-034 kit text was read on `grugops/ticket-to-pr-CAP-034` at 9fb10a5 (`kit/roles/desk-lead.md` section 7). The comment-only Q105-1 commit was not reviewed. It changes no behaviour, so this verdict holds if it touches only comments and test titles. Board and ticket not edited. Nothing pushed or merged.

## Verdict: PASS_WITH_RISKS. CAP-105 may move to Ready for UAT.
- **Required fixes: NONE.** No finding is at or above `block_on: high`, and no L1 item fails. Each risk below is LOW or INFO, rated and owned. None is new in kind: each existed before CAP-105 or is accepted by ADR-0011 gf-arch67.
- **No Compliance hand-off.** compliance_regime is empty. The change adds two fixed strings and one path choice, with no new data flow.
- The owner already signed E-1 to E-6 (f620ae8d). QE verified that only those lines move, value only.

## Probes (bounded; detached worktree at b3a4e49 in the scratchpad, removed after; uid 1000)
- The 5 hint test files (cap105-hints, cap105-qe, cap097-hints, cap097-docs, cap097-adopt-untracked) under `timeout 300`, `--max-old-space-size=4096`: 133/133 passed.
- Literal check on `scan.ts` and `writer.ts`:
  - `MODIFIED_STRATEGY_HINT` and `MODIFIED_ADOPT_HINT` match `^[\x20-\x7e]+$` and contain none of `/`, `.md`, `.yaml`, `.capdesk`;
  - the H1 text does not contain `ledger adopt`;
  - exactly 4 string literals contain `capdesk ledger adopt` (G2, OWNER_EDIT, the strategy.md FILE_UNTRACKED hint, the step 2a warning);
  - the only backtick matches are 2 comments, so no hint is a template literal;
  - the added docs lines contain 0 non-ASCII bytes.
- `modifiedHint` has 5 call sites, all in `scan.ts` (`finding(code, fixed message or errno message, file, modifiedHint(file))`). No value read from a file reaches a hint.
- **P1, config weakening, 10 shapes. Each was written over a ledgered config, then run through doctor, the guarded test write (step 2a) and `ledger adopt` with an approval. A ledger and book snapshot was taken around adopt.**
  - Refused: `approval_mode` set to `none`, null, `'chat '` or a Cyrillic homoglyph `chat` gives `APPROVAL_MODE_UNSUPPORTED` with `file` and `field`.
  - Refused: `approval_mode` missing, a duplicate key (`chat` then `none`), a merge key `<<: {approval_mode: none}`, `!!str chat`, or an extra key each gives `CONFIG_INVALID` with `file` and a `line` or `field`.
  - For all 9 of these: doctor lists the fault beside FILE_MODIFIED/G2; step 2a lists FILE_MODIFIED/G2 alone; adopt exits 2 with the fault and `file`; the ledger and the book are unchanged.
  - Accepted: `git.autocommit: false`, a valid config. doctor lists FILE_MODIFIED/G2 alone, and adopt with an approval exits 0 and records it. The old hint offered the same adopt, so CAP-097 already behaved this way.
- **P2, H1 at a directory.** A ledgered `strategy.md` was replaced by a directory holding `notes.txt`:
  - doctor lists FILE_MODIFIED/NOT_REGULAR/H1 and a non-blocking FILE_UNTRACKED at `strategy.md/notes.txt` ("move it out of the book, or leave it");
  - step 2a lists only the H1 finding;
  - adopt refuses with the not-regular row (R-105-1, unchanged).

## (1) H1, the new strategy.md hint
- **It never steers toward a silent discard.**
  - It leads with the remedy that keeps the edit: "make it a readable regular file and run capdesk doctor again".
  - The discarding remedy says what it costs: "restore it from git, which discards any unrecorded edit". This fixes the H1 finding I raised on CAP-097.
- **It cannot lead to adopting something unreadable.**
  - The H1 text names no adopt, so neither the gf-arch58 rule nor the Desk Lead offers adopt on it (ADR-0024 rule 5; `kit/roles/desk-lead.md` section 7 step 3). Adopt itself still refuses a FILE_MODIFIED `strategy.md` (rule 5, not-regular row).
  - Once the file is readable, doctor gives OWNER_EDIT. Adopt then needs the owner's approval and passes rule 6: a no-follow bounded read, the 1 MiB cap and strict UTF-8, as probed on CAP-097.
  - If the owner's fix leaves the file still unreadable or still not regular, doctor gives H1 again and adopt refuses again.
- **NFR-14 passes.** The text is fixed ASCII with no path and no file byte. QE's marker test (cap105-qe) shows that no symlink target and no file byte reaches doctor's JSON or text output.
- The path choice is the exact match `adoptClass(p) === "strategy"`. QE's near-miss paths (case variants, `.bak` and the same name in subdirectories) keep T4. A finding's `file` is the ledger path, so a case-folding file system cannot change which hint is chosen.

## (2) G2, "fix any fault listed for the file, then record it with capdesk ledger adopt"
- **It cannot lead to adopting a config with a fault the core detects.**
  - `onLocked` in adopt mode always runs `readConfig` after the scan and before the path check (`writer.ts` 360-363), and refuses on any config fault.
  - `checkAdoptPaths` records exactly `configBytes`, the bytes the config check read and validated (`adopt.ts` 196-199), so no window opens between check and record.
  - `approval_mode` accepts only `chat` (`config.ts` 26, a strict object). No valid config can weaken it. P1 shows every weakening shape refused, with the book unchanged.
- **The one adoptable change that weakens behaviour is a valid config, such as `git.autocommit: false`.** It is not a "fault", so nothing is listed, and the owner's approval is the gate. The old hint offered the same adopt. This is CAP-097 R-S5 (the approval does not bind the bytes the owner reviewed; doctor shows no diff), and CAP-105 does not change it. See R-105-S3.
- **QE Q105-2 is LOW, not a defect (R-105-S1).** On step 2a's errors[], and so in the Desk Lead's mid-run path, G2 says "fix any fault listed for the file" with no fault listed, because step 2a refuses before the config check runs (ADR-0011 gf-arch67 Alternatives: the scan does not run the config check).
  - Worst case: the Desk Lead offers adopt, the owner approves, and adopt refuses with the fault and `file` (exit 2, book unchanged).
  - Cost: one wasted approval round, and an agent may say "no faults are listed" about a config that has one.
  - No unsafe write is possible.

## (3) G2 and the Desk Lead adopt rule (ADR-0024 rule 5, gf-arch71; CAP-034 desk-lead.md section 7)
- G2 contains `capdesk ledger adopt`, so the Desk Lead offers adopt for a config FILE_MODIFIED whether or not the config is valid. The core is the control: adopt refuses any config the check rejects (P1). An offer for an invalid config therefore cannot become a write.
- "Fix any fault" is a file remedy. Section 7 says the owner takes file remedies by hand and the Desk Lead never edits a book file. So G2 does not invite the agent to edit `.capdesk/config.yaml`.
- Section 7 does not say what to do when adopt itself refuses: CONFIG_INVALID has no hint, so there is no remedy to quote. Section 7 step 3 already says to run `capdesk doctor` once the owner reports the remedy done, and doctor lists the fault. Recommended, not required (R-105-S1): for a config FILE_MODIFIED finding, run `capdesk doctor` first and quote any finding at `.capdesk/config.yaml` before offering adopt.

## (4) Rest of the diff
- `docs/commands.md:136` matches the code. Both texts are verbatim, and the parenthetical notes are true:
  - adopt refuses an invalid config, and doctor lists the fault (P1);
  - once readable, doctor gives OWNER_EDIT (QE Q105-4 sets out the limits).
- `test/helpers/cap097.ts`: value only plus the additive T7. Test integrity is as QE found: nothing is loosened.
- No new code, finding, exit, message or stored format (NFR-10 passes). No skip, only, todo, runIf, skipIf or retry in the diff.

## Risks (accepted; none blocks)
- **R-105-S1, LOW. G2 with no fault listed on step 2a errors[] (QE Q105-2), as seen in the Desk Lead's mid-run path.** No unsafe write; adopt refuses. Owner: ba-pm, as an optional CAP-034 kit line ("for a config finding, run capdesk doctor and quote its config faults before offering adopt"). The hint text itself is by design: owner architect-design (ADR-0011 gf-arch67 Alternatives).
- **R-105-S2, INFO. H1 at a directory `strategy.md` (P2).**
  - "Make it a readable regular file" means removing the directory. Any file inside it is discarded unless moved first.
  - doctor lists those files with their own hint, but step 2a does not (they do not block).
  - The old T4 ("restore it from git") had the same cost. This is the CAP-097 G3 class.
  - Owner: ba-pm (the strategy artifact ticket, as G3).
- **R-105-S3, INFO, carried. A valid but behaviour-changing config can be adopted on the owner's approval** (P1, `git.autocommit: false`). doctor shows no diff, and "fix any fault listed" can read as if the core vetted the content. This is unchanged from CAP-097 R-S5. Owner: architect-design (ADR-0012; an expected-sha argument on adopt remains the optional future step).
- **R-105-1 (adopt not-regular row leads with restore): confirmed unchanged.** Accepted by owner architect-design.
- **R-105-2 (CAP-086/CAP-089 class refusals must carry `file` for G2 to hold): UNKNOWN - verify, in those tickets.** Owner: ba-pm.

## L1 checklist (evidence above)
- V1.2.3: the hints are fixed literals placed in JSON by the output layer, and no file byte is echoed (QE marker test). Pass.
- V2.2.1 and V2.2.2: the config allow list (`approval_mode` `chat` only; a strict object) is enforced in the core on every adopt (P1). Pass.
- V2.3.1: the order profile, lock, scan, config check, approval, path check is unchanged. Pass.
- V5.3.2: the hint is chosen from the ledger path by exact match; no path is created from input. Pass.
- V5.2.1 and V5.2.2: the strategy rule 6 bounds are unchanged (CAP-097 probes). Pass.

NFRs reviewed: NFR-14 (pass) and NFR-10 (pass).

## Not done
- No full suite run here. QE ran it at b3a4e49: 6450/6450, N = 0, registry clean.
- No macOS run.
- The Q105-1 comment commit was not reviewed.
