---
id: 20261129T114511Z-architect-design-decision-baee9f49
kind: decision
by: architect-design
at: 2026-11-29T11:45:11.137Z
verified_by: 
confidence: high
refs:
  - CAP-066
  - CAP-007
  - CAP-015
supersedes: 
seal: sha256:d83be80e1a0fba9ea628ad32f0359b1c02a58404aba14b42ef7d0b3c6ea37440
---

Architect gf-arch32, 2026-11-29: the ruling on CAP-066 Q1 to Q3 (BA/PM note 20261129T113710Z-ba-pm-decision-c71852b6). Inputs: CAP-007 Security/NFR S2 (note 20261129T112757Z-security-nfr-decision-0d856c4a) and CAP-015 Security/NFR N4 (note 20261129T113332Z-security-nfr-decision-de1895b0). Code read with git show at a2211f7 (CAP-007) and 9ad00c7 (CAP-015). The owner is not needed: no owner decision changes, every value is a constant, and no book data depends on it.

## One rule for S2 and N4
It covers the two fixed-schema core files, `.capdesk/config.yaml` and `.capdesk/state.yaml`:
- a key read from the file is cut at 64 code points;
- the check lists at most 200 problems plus one count problem;
- the read is bounded at 65536 bytes, with one constant for both files.

Stored versions get only a read bound, 16777216 bytes (16 MiB). They echo no keys, and gf-arch25 already gives one FILE_MODIFIED per candidate. N4 is covered, but it is NOT CAP-066 scope; see Placement.

## Q1, the cut: YES
- The gf-arch15 cut is in ADR-0007 Output, "Echoed input text in field is capped". The gf-arch25 pointer widened it to every unknown-key path. CAP-057 (`input-file.ts`) is the 1 MiB bounded read, not the cut. No cut helper exists in src at a2211f7. CAP-015 already cuts state.yaml keys inline (`versions.ts`, FIELD_CUT = 64).
- Now ruled (ADR-0007 gf-arch32): a key from a book file is cut the same way. Only the key segment is cut (`git.` is kept). Equal cut values are all listed. `file` paths are not cut.
- config message when cut: `unknown key (key cut to 64 code points)`. A key of 64 code points or fewer keeps `field` = key and `unknown key`, unchanged from a2211f7.
- The cut happens when the problem is built, before the sort by field (byCodeUnit, stable, so NFR-01 holds).

## Q2, the cap: N = 200, the gf-arch17 constant; the total goes in a count problem, not in data.errors_total
- After the sort, the config check keeps at most 200 problems. The cap counts the whole check list. When the check found more, a 201st problem follows: `CONFIG_INVALID`, `file: .capdesk/config.yaml`, no field, line or hint, and the message `the config file has <T> faults; only the first 200 are listed`. With 200 or fewer faults there is no count problem.
- Why not data.errors_total: bookGate and applyChanges return errors[] only. CAP-007 criterion 13 asserts data is `{}` on a config refusal, and in doctor a total would have to count uncapped findings. A count problem travels unchanged through bookGate, the writer, ledger adopt and doctor's list. It needs no plumbing and no new code.
- doctor (consistent with gf-arch24): doctor lists the config check's output as returned, with no extra cap and no removal. Its own findings stay uncapped. NFR-04 holds, because the out-of-band change (the edit of the ledgered config.yaml) is reported at its path as FILE_MODIFIED whatever the config check lists. The config findings are one file's schema faults.
- state.yaml (N4): same cap, with the count problem as FILE_MODIFIED, the FILE_MODIFIED hint, and `the heads file has <T> faults; only the first 200 are listed`.

## Q3, the bound: B = 65536 bytes; the code is CONFIG_INVALID
- loadConfig reads at most 65536 bytes and holds no more than 65537, as readInputFile step 3. The lstat refusal stays first.
- A larger file: one `CONFIG_INVALID`, `file: .capdesk/config.yaml`, no field, `the config file is larger than 65536 bytes`. Nothing is decoded or parsed.
- state.yaml: the same constant. A larger file is `FILE_MODIFIED`, `file: .capdesk/state.yaml`, FILE_MODIFIED hint, `the heads file is larger than 65536 bytes`.
- Version candidates: 16777216 bytes. A larger one is not intact: `FILE_MODIFIED` naming its path, `the stored version is larger than 16777216 bytes`, never hashed or parsed.
  - Not 64 KiB, because the core writes versions from inputs of up to 1 MiB, and the canonical YAML can be larger.
  - UNKNOWN - verify: whether an M0 writer can store a version over 16 MiB. The building ticket measures the worst canonical size of a 1 MiB policy file and of a 1 MiB position import. Above 4 MiB, raise the bound by amendment before merge.
- Not bounded: the ledger, and doctor's streaming hash (ADR-0004 item 2 amended).
- readBookFile reads at most bound + 1 bytes. The caller names the bound per file kind; how it is passed is the Tech Lead's call.

## For BA/PM (CAP-066 criteria)
- C1: the cut message is `unknown key (key cut to 64 code points)` for (iii) and (iv).
- C2: N = 200. The total is the 201st problem `the config file has 20000 faults; only the first 200 are listed`. Stderr has at most 201 lines.
- C3: B = 65536, with the message `the config file is larger than 65536 bytes`.
- C4 holds: no CAP-007 test has more than 200 faults or a file over 64 KiB.
- The build stays in config.ts and needs no CAP-015 code, so CAP-066 can merge before or after CAP-015. That keeps it small, S, for CAP-008 and CAP-010.

## Placement of N4 (BA/PM / Orchestrator decide)
- The state.yaml cap and bound and the version bound go in read.ts and versions.ts, which exist only on the CAP-015 branch.
- Options: the CAP-015 fix before merge (the Tech Lead is planning tl9; I did not touch its files), or a follow-up ticket.
- Deadline: N4's, which is the S2 deadline extended to the first CLI caller of readHeads or readVersion (CAP-017, CAP-020, CAP-010, CAP-062). CAP-010 is both an S2 and an N4 trigger.
- CAP-008 may add a case for doctor with more than 200 config faults (optional).

## ADRs changed (lines marked gf-arch32)
- ADR-0007: Status, plus two Output bullets: the cut of book-file keys, and the count problem beside the gf-arch24 bullet.
- ADR-0020: Status, rule 1 bullet (Q1 to Q3 for config), Alternatives x3, Consequences, Rollback.
- ADR-0006: Status, gf-arch22 item 4 bullet (state.yaml and versions, placement).
- ADR-0004: Status, item 2 bullet (bounded reads; the ledger and hash are unbounded), item 6 bullet (doctor and config findings), Consequences.

No new code and no NFR file. No ticket, board, queue or code was edited. Nothing was committed, claim.js was not run, and no tests were run.
