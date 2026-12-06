---
id: 20261128T224848Z-system-analyst-observation-2557a825
kind: observation
by: system-analyst
at: 2026-11-28T22:48:48.931Z
verified_by: 
confidence: medium
refs:
  - CAP-010
  - FEAT-002
  - ADR-0004
  - ADR-0006
  - ADR-0007
  - ADR-0009
  - ADR-0011
  - ADR-0012
  - ADR-0021
  - ADR-0026
  - NFR-10
  - memory-bank/plans/features/FEAT-002.md
  - memory-bank/plans/tickets/CAP-010.md
  - 20261128T224318Z-ba-pm-decision-61307837
supersedes: 
seal: sha256:20a5604b2c79136d99657176d87cd548ab6ee26cf88b06e76ad677549ee80360
---

System Analyst, CAP-010 analysis (subtask cap-010-sa), 2026-11-28. Input: the BA/PM gf-plan14 gaps for CAP-010 (note 20261128T224318Z-ba-pm-decision-61307837, section CAP-010). Read against the design (sections 9, 10.4, 10.5, invariant 2), ADR-0004 (step 3, gf-arch21 codes), ADR-0006 (Identity, gf-arch21 "What init writes"), ADR-0007 (Output, gf-arch18 cap), ADR-0009, ADR-0011, ADR-0012, ADR-0014, ADR-0015, ADR-0021, ADR-0025 and ADR-0026 (gf-arch10 read order, gf-arch13 groups, gf-arch15 reader, gf-arch20 APPROVAL_NOT_APPLICABLE). No ADR, code, ticket or board row was edited.

## What changed
memory-bank/plans/features/FEAT-002.md, section Behavior:
- a dated line in the Behavior header (context cap-010);
- a paragraph "Policy head and versions" after "Policy validation": where the head lives, what id policy set compares (the built version, defaults materialised, written through stringifyBook, not the input bytes), one stored file per policy id, and why neither NO_CHANGE nor POLICY_HEAD_NONE is under the ADR-0007 200-error cap;
- 10 case-table rows, placed after the instruments set NO_CHANGE row.

## Rows added (observable outcomes)
1. policy show, no policy head (state.yaml policy: null, every book after init): exit 2, exactly 1 POLICY_HEAD_NONE (pending SA-C10-1), hint names policy set, no file/line/field, nothing written. Config fault first; scan findings in warnings[]. With --approval: APPROVAL_NOT_APPLICABLE only (step 1, gf-arch20).
2. policy validate with no file, no head: the same, exit 2 POLICY_HEAD_NONE. Never exit 0, because setup's end state uses "policy validate exits 0" as evidence that a valid policy is stored.
3. policy validate <file>, no head: the head is not read; the file is checked as usual through the shared reader.
4. policy.yaml present but state.yaml policy: null (hand copy): FILE_UNTRACKED in a core-managed path. Reads warn OUT_OF_BAND_PENDING and still give POLICY_HEAD_NONE. Every write is refused OUT_OF_BAND_PENDING. policy.yaml is not adoptable (ADR-0011), so the way out is removing the file.
5. policy set with an approval, built version id equal to the head: warning NO_CHANGE (pending SA-C10-2), exit 0. Nothing written: no file, no ledger entry, no commit, approval recorded nowhere. Decided in group 5 after the policy check passes. Inside a run (--run R): the same, and no VERDICT_REQUIRED, because there is no item.
6. The same with no approval: APPROVAL_REQUIRED only (group 4 before group 5, gf-arch13).
7. policy set --dry-run, equal to head: exit 0, bytes and id returned, warning NO_CHANGE. With --run R: no proposal, no data.proposal, no ledger entry (pending SA-C10-2).
8. policy set with an approval, equal to an earlier stored non-head version (A, B, A): exit 0, and the head moves back to the stored file (pending SA-C10-3):
   - state.yaml policy is its full id, and policy.yaml is byte-identical to the existing policy/<NNNN>-<id16>.yaml;
   - no second file with that id16 is stored, and the existing file is not rewritten;
   - 1 ledger entry (policy.yaml and state.yaml) carrying approval item {kind: policy, id}, and 1 git commit;
   - a later new version takes the next NNNN after the highest, so the head is not always the highest NNNN.
9. Dry run of case 8: exit 0, no warning, the stored version's bytes and id. With --run R, the proposal is recorded as usual, because the apply changes the head.
10. policy show, or policy validate with no file, when the head's stored file no longer hashes to its id (out-of-band edit): the scan warns OUT_OF_BAND_PENDING (FILE_MODIFIED), the read is refused with exit 2, and nothing is shown from the changed bytes. The code is unnamed (pending SA-C10-4). policy set never reaches its comparison with such a file: step 2a stops it with OUT_OF_BAND_PENDING.

## State transitions (policy head)
- none -> V1: policy set (first creation; criterion 4).
- Vn -> Vn: policy set of the head's bytes = NO_CHANGE, no transition (case 5).
- Vn -> Vk (k earlier, stored): policy set of Vk's bytes = head move with no new file (case 8).
- Vn -> Vnew: policy set of new bytes = new policy/<next NNNN>-<id16>.yaml (criterion 4).
- There is no transition back to none in M0: there is no delete (ADR-0004 gf-arch21 item 3, ADR-0009).
The dry run and every read leave the head unchanged.

## Open questions for the Architect (no code or storage rule invented in FEAT-002)
- SA-C10-1. Which code covers policy show, and policy validate with no file, when there is no policy head? And where is "no head" read from?
  Recommended:
  - reuse POLICY_HEAD_NONE (exit 2, hint "policy set") and extend the commands column of its ADR-0026 row to "policy show; policy validate without <file>". It is the first of the read's own checks, after the scan and the config check (gf-arch10). docs/commands.md and the CAP-006 registry row widen with it.
  - "No head" means state.yaml policy: null. The presence of policy.yaml never decides it.
  Why: the ADR-0026 rule is "a command needs the policy head and there is none". Both commands need it, as compute does. An exit 0 would make setup's end-state check vacuous. Rejected alternative: exit 0 with data.policy null and a fixed "no policy version yet" line. That line is the gf-arch8 rule for a non-required pack section, and here the policy is the whole output.
- SA-C10-2. Does policy set give NO_CHANGE when the built version id equals the head id?
  Recommended:
  - yes: warning NO_CHANGE, exit 0, nothing written (no file, no ledger entry, no commit). It is decided in group 5 after the policy check passes. Add policy set to the NO_CHANGE commands, beside ADR-0009, ADR-0014 and ADR-0015.
  - The comparison uses the built bytes (the id), not the input bytes.
  - Inside a run, NO_CHANGE ends the command at group 5, so group 6 (VERDICT_REQUIRED) is not reached.
  - The dry run returns the id and bytes plus the NO_CHANGE warning. With --run it records no proposal, because ADR-0021 rule 1 says a proposal is what the apply would store, and ADR-0004 gf-arch21 item 3 rejects recorded no-ops.
  The same group-6 and dry-run questions are open today for instruments set and positions import NO_CHANGE. One ruling for all three would keep them aligned.
- SA-C10-3. What does ADR-0006 Identity say for policy bytes equal to an earlier non-head version?
  Recommended:
  - a head move to the stored file. The change set is policy.yaml (the stored bytes) plus state.yaml: one ledger entry carrying the approval item {kind: policy, id}, and one commit.
  - Amend ADR-0006 Identity: one file per id under policy/. <NNNN> is the order of first storage. The head is read only from state.yaml, never inferred from the highest <NNNN>.
  - Amend ADR-0012 "Checking it": every entry that moves the policy head carries an approval naming the version id, even when it writes no file under policy/. As written, the replay rule keys on "writes a file under policy/", so a head-move entry would escape it.
  Why: invariant 2 (stored once, never rewritten; ADR-0011 counts policy/* under it). Prefix resolution of a full id stays unambiguous. A second NNNN file with the same id16 would make the ADR-0006 prefix rule ambiguous and duplicate an immutable input. Rejected: refusing the re-set. Going back to an earlier policy is a legitimate owner change, and it needs its own approval.
- SA-C10-4. Which code does a policy read give when the head's stored file no longer matches its id? And which bytes do policy show and policy validate with no file read when policy.yaml and the head file differ?
  - ADR-0006 says the hash is checked on read but names no code. BA/PM listed the same gap for the CAP-015 position version read.
  - Recommended: one code for every version kind (policy, positions), exit 2, with file naming the version path. The read keeps the scan's FILE_MODIFIED warning.
  - Recommended: reads resolve the head id from state.yaml to policy/<NNNN>-<id16>.yaml and hash-check it. A differing policy.yaml is already reported by the scan.
  - The ticket scope says policy validate with no file "reads the book's own ledgered policy.yaml". With the files equal, both readings give the same result. They differ only under an out-of-band edit, which the Architect rules.
  - This is not reachable on policy set: step 2a blocks the write first.

## Edge cases checked, already covered elsewhere
- policy set without --dry-run on a no-head book is the first creation (criterion 4, NNNN 0001).
- --approval on policy show, policy validate or policy set --dry-run is APPROVAL_NOT_APPLICABLE in step 1, before any head or file is read (criterion 15).
- policy validate --instruments with no file on a no-head book follows SA-C10-1. It belongs to CAP-011, so no row was added.

## For BA/PM after the Architect rules
Each pending row maps to one CAP-010 criterion:
- no-head show/validate: rows 1 and 2;
- NO_CHANGE apply and dry run: rows 5 to 7;
- head move: rows 8 and 9;
- hash mismatch on read: row 10, which may sit with CAP-015's criterion if one code is chosen.
Size impact, my estimate (UNKNOWN - verify, Tech Lead): small. That is one head check, one comparison, and a change set without a version file.

Board: the ticket stays In Analysis. SA-C10-1 to SA-C10-4 need Architect rulings before the rows lose "pending". Per the brief, the board and the ticket were not edited.
