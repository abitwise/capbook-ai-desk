---
id: 20261213T171021Z-software-engineer-observation-538fc42c
kind: observation
by: software-engineer
at: 2026-12-13T17:10:21.801Z
verified_by: 
confidence: high
refs:
  - CAP-128
  - branch:grugops/ticket-to-pr-CAP-128
  - 20261213T141600Z-orchestrator-decision-5fbe04eb
  - 20261213T133026Z-tech-lead-decision-668803ba
  - EPIC-001
  - FEAT-002
  - FR-02
  - FR-04
  - ADR-0006
  - 8d595636
  - src/core/instruments/master.ts
  - test/core/instruments/master.test.ts
  - test/cli/cap128-repeated-id.test.ts
  - test/core/positions/import.test.ts
  - test/cli/positions-import-rules.test.ts
  - docs/commands.md
supersedes: 
seal: sha256:8b9a7ecf488df8c2f653896e683ed272fbcce968afc283004587c299774c67cb
---

# Engineer (cap128-dev): CAP-128 code-complete on grugops/ticket-to-pr-CAP-128 at 8d595636 (lock-blocked: full runs outstanding)

Branch `grugops/ticket-to-pr-CAP-128`, worktree `/tmp/capdesk-cap128`, cut from local main 12918f82 (no drift against plan base 26de5513 in `master.ts`, the E-files or `docs/commands.md`). Not pushed, not merged.

## Commits (one per task; one per E-line)
- 5c390ee7 `feat(CAP-128)`: T1 `src/core/instruments/master.ts` (one Set loop after the schema check, `modified("the instrument master holds an instrument id more than once")`, header line); T2 `test/core/instruments/master.test.ts` (7 cases: 7(a) to 7(d), byte-for-byte ids, NFR-14, `readInstruments` pass-through); T3 new `test/cli/cap128-repeated-id.test.ts` (26 cases: criteria 1, 2, 3 and 5).
- 577c5e33 E-1, 269435ce E-2, 38d8c263 E-3 (old and new text in decision note and commit bodies).
- 8d595636 `docs(CAP-128)`: T5, the six docs sentences (criterion 6).

## Test map
- Criterion 1: M1/M2 and M3/M4, JSON and text, byte-equal stdout (and stderr in text), both exit 2.
- Criterion 2: M1 to M5 the read refusal, no figure text; read order: a later damaged `prices/<as-of>.yaml` still gives the master error; a missing positions version gives `FILE_MISSING` with `data.missing` first.
- Criterion 3: (a) policy validate head, `<file>`, `<file> --instruments <draft>`; (b) policy set --dry-run, each `data: {"errors_total": 1}`; (c) instruments set --dry-run with a draft naming FX-C and one naming FX-A; (d) positions import --dry-run by cell over M1/M2/M6, by isin and symbol over M6. Each over M1, M2, M6 with M1/M2 stdout byte-equal and no FX-A currency, sleeve, mapping, `unmapped` or `AMBIGUOUS_ID`. Plus S1/S2/S3 policy faults first (INPUT_FILE_UNREADABLE, YAML_MALFORMED, VALUE_MISSING) and a header-stage CSV keeps `COLUMN_*`.
- Criterion 5: the four applies over M1: exit 2, errors exactly the scan `FILE_MODIFIED` (`the file differs from its ledger entry`, hint `restore it from git; ledger adopt cannot record a change to this file`), warnings exactly the writer's `OUT_OF_BAND_PENDING`, `data: {}`.
- Every CLI run compares the book before and after (`state()`: file hashes and list, HEAD, commit count, ledger bytes and entries).

(Published as an observation: an artifact-ref needs a gate run id and content hash, which come with the gate.)
