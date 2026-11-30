---
id: 20261130T213343Z-architect-design-decision-56a0bd38
kind: decision
by: architect-design
at: 2026-11-30T21:33:43.798Z
verified_by: 
confidence: high
refs:
  - CAP-011
  - ADR-0026
  - ADR-0009
  - NFR-15
supersedes: 20261130T213258Z-architect-design-decision-0ac86653
seal: sha256:57040ae18716b51f1361c3d87388d4966d59dfad1230fdd86d697e7adc7b373e
---

Architect/Design, subtask gf-arch76, 2026-11-30. Supersedes note 20261130T213258Z-architect-design-decision-0ac86653, whose NFR-15 line was reverted for the NFR byte budget; nothing else changed. Rules design items D1 to D3 of the CAP-011 Tech Lead plan (context `cap-011`, note 20261130T212127Z-tech-lead-decision-8f1ed072). Inputs: CAP-011 ticket and Tech Lead plan; ADR-0006 ("unknowns.yaml"; "The book's instruments.yaml, the bound", gf-arch42/gf-arch50; read only, not edited); ADR-0009; ADR-0026 VERSION_TOO_LARGE row and section; ADR-0002 rule 1; ADR-0004 ledger entry; CAP-010 head 6892f04 (`src/core/instruments/master.ts`, `test/core/codes.test.ts` :234-251, `docs/commands.md` :287, :304); main 102e203 (`src/core/model/yaml.ts` stringifyBook, parseWork, PARSE_WORK_MAX 144179200; `src/core/book/read.ts` VERSION_FILE_MAX_BYTES 16777216; `src/core/book/writer.ts` build inside the lock).

## Rulings

**D1. The write-check code of criteria 15 and 16: reuse `VERSION_TOO_LARGE`.** Tech Lead recommendation accepted. The shape and order are unchanged: exactly one error, exit 2, no `file`/`line`/`field`, no `data`, no `data.errors_total`; group 5 after the input checks and the 200 cap, on the built bytes, before the self-parse and `NO_CHANGE`. Exactly 16777216 bytes is accepted. The checks run in this order, and the first that fails gives the one error:
1. built master > 16777216 bytes: `message: the new instrument master would be larger than 16777216 bytes`, `hint: the instrument master holds every instrument; the limit is 16777216 bytes (16 MiB)`.
2. built master <= 16777216 bytes and parseWork > PARSE_WORK_MAX: `message: the new instrument master would need more parse work than the read limit allows` (ADR-0006 gf-arch50 verbatim), same hint.
3. (owner-pending, U1) built unknowns.yaml > 16777216 bytes: `message: the new unknowns list would be larger than 16777216 bytes`, `hint: each instrument with no sleeve or no exposure map adds unknowns; give those fields, or set fewer such instruments; the limit is 16777216 bytes (16 MiB)`.
Messages are built from VERSION_FILE_MAX_BYTES. Registry unchanged. In docs/commands.md the codes-table Commands cell keeps its start `every command that writes a stored version` and gains `instruments set`. The hint line `- \`VERSION_TOO_LARGE\`: a version holds every account's rows, or the whole policy; the limit is 16777216 bytes (16 MiB)` stays. The instruments hints go in the `instruments set` section. So no VERSION_TOO_LARGE pin in codes.test.ts (6892f04 :234-251) moves. A new code (`BOOK_FILE_TOO_LARGE`) was rejected: same refusal, plus a registry entry, a docs row and a pin.
The exact ADR-0026 table-row line added to the Detail cell: "(gf-arch76) From `instruments set`, the same shape with its own messages and hints: `the new instrument master would be larger than 16777216 bytes` or `the new instrument master would need more parse work than the read limit allows`, hint `the instrument master holds every instrument; the limit is 16777216 bytes (16 MiB)`; (gf-arch76, owner-pending) and `the new unknowns list would be larger than 16777216 bytes`, with its own hint. Messages, hints and order in the gf-arch39 section, gf-arch76 bullet." The Commands cell gains: "(gf-arch76) Also `instruments set` (CAP-011), apply and dry run, for the master it built and (gf-arch76, owner-pending) the `unknowns.yaml` it built".

**D2. The values of the unknowns `instruments set` writes** (ADR-0009, gf-arch76).
- Set: after the write, the `instrument:` entries of unknowns.yaml are exactly the gaps of the whole merged master. That is one per master entry for `sleeve` absent or null, and one for each absent `exposures.sector|country|currency`. Other subjects are carried forward (none in M0).
- `reason: not in the instrument entry`: fixed ASCII, one text for all four fields.
- `raised_in: instruments set`: the ledger `command` value; never the run id, so the bytes are the same with and without `--run`.
- `first_seen`: the ledger `seq` (integer >= 2) of the entry whose change set added it. The apply reads the last seq under the lock in the build and adds 1. No date: no `--as-of`, and `now` is audit-only (ADR-0002 rule 1). The seq maps to the ledger `at` and the `Capdesk-Ledger-Seq` commit.
- Open entries carry forward byte-identical (values unchanged, even when the instrument is replaced whole). Closed gaps are removed. A reopened gap gets a new entry with the new seq.
- The dry run lists the unknowns it would add without `first_seen`, and the ids it would clear.
- Written through stringifyBook, keys in the ADR-0006 order, sorted by `id` with byCodeUnit; `[]` when empty; in the change set only when its bytes change.
- Reader (every reader, CAP-011 first, the readInstruments pattern): book read, (owner-pending) the 16 MiB bound, UTF-8, parseBook (P4), then a strict schema: six keys, id 16 lowercase hex strictly ascending, four non-empty strings, first_seen a safe integer >= 1. Any fault is one FILE_MISSING or FILE_MODIFIED, `file: unknowns.yaml`, no field or line, with the fixed messages in the ADR-0009 reading table. `instruments set` reads it right after instruments.yaml. The two files are parsed one after the other, and the first document is released before the second parse (NFR-15).

**D3. The unknowns.yaml bound: 16777216 bytes (VERSION_FILE_MAX_BYTES), read and write. It is a refusal, so it is OWNER-PENDING (U1).**
- Every reader refuses a larger file (FILE_MODIFIED `the unknowns list is larger than 16777216 bytes`, never decoded or parsed). `instruments set` refuses a write whose built unknowns.yaml is larger (check 3 above), on the dry run and the apply. No parse-work check on this write, because the byte check always binds first (below). No new constant.
- Measured (bounded probe, gf-arch76; yaml 2.9.1, Node v26.12.1, Linux; the byte model matched real stringify exactly; parse work is a per-entry upper bound):
  - one unknowns entry is about 183 bytes;
  - a 1 MiB block input of minimal entries (16404) gives 65616 unknowns, 11690724 bytes;
  - a 1 MiB flow-style input of 24416 minimal entries with letter-prefixed ids (all parse as strings) on a fresh book gives a 1585708-byte master and a 17500944-byte unknowns.yaml. That is over the bound, from one command; the Tech Lead's ~17 MB estimate is confirmed;
  - the gf-arch57 largest minimal master (205676 entries) gives 822704 unknowns, 151391260 bytes;
  - the most all-gap instruments under the bound is about 22895 (91580 entries, 16776707 bytes), at a parse-work count of at most 93667536 of 144179200 (about 65%);
  - a 16776707-byte canonical file parsed (parseDocument with the book options, then toJS) in a child with `--max-old-space-size=1536` and a 120 s SIGKILL timer: exit 0, 10.6 s, 978 MiB maxRSS, heapUsed sampled 848 MiB.
  - The peak of one command holding the largest master and the largest unknowns.yaml is `UNKNOWN - verify`; CAP-011 criterion 18, re-worded, measures it.
- What it refuses: a write whose merged master has more gaps than fit (about 22900 all-gap instruments). A write that only fills gaps never grows the list, so the remedy is always accepted.

## ADR places changed (marker gf-arch76)
- ADR-0026: Status (new gf-arch76 paragraph); table rows `VERSION_TOO_LARGE` (Commands and Detail), `FILE_MODIFIED` (Commands and Detail: unknowns.yaml faults; owner-pending size line), `FILE_MISSING` (unknowns.yaml); gf-arch39 section, new bullet "`instruments set`: the master and the unknowns list" with the three-check table, order, no-P4 note and registry/docs; case table, 6 rows; Alternatives, 2; Consequences, CAP-011 entry; Rollback, 1.
- ADR-0009: Status (amended paragraph; the exposure `UNKNOWN - verify` is answered by BA/PM gf-tickets); Decision, three paragraphs: "The unknown entries `instruments set` writes", "Reading `unknowns.yaml`" (with the message table) and "The `unknowns.yaml` bound" (owner-pending); Alternatives, 6; Consequences, 2; Rollback, 1.
- NFR-15: NOT edited. The file is at 8190 of its 8192-byte budget (state-check BUDGETS.nfrBytes), and placing a line needs an archive move of rule text (the gf-plan69 precedent), which is BA/PM's. Proposed Target sub-bullet, after the `instruments.yaml` one: "(gf-arch76, owner-pending U1) `unknowns.yaml` at its 16777216-byte bound (ADR-0009 \"The `unknowns.yaml` bound\"), in the shape `instruments set` writes, with the shortest instrument ids. A command that reads it with the largest master parses the two one after the other (ADR-0009, \"Reading `unknowns.yaml`\"). Measured alone (gf-arch76): a 16776707-byte canonical file parses under `--max-old-space-size=1536` at 978 MiB maxRSS. The peak with the largest master is `UNKNOWN - verify`; CAP-011 criterion 18 measures it."
- Not edited (gf-arch75 owns them): ADR-0006, ADR-0001. Proposed ADR-0006 pointer, for the Orchestrator to place after gf-arch75 under the gf-arch65 status paragraph: "Pointer (Architect/Design, subtask gf-arch76, 2026-11-30). `unknowns.yaml`: the values `instruments set` writes (`reason`, `raised_in`, and `first_seen` as a ledger `seq`), its reader, and (owner-pending, U1) its 16777216-byte read bound and the writer's refusal are in ADR-0009 (gf-arch76). The codes are in ADR-0026 (gf-arch76). The master write check of "The book's `instruments.yaml`, the bound" uses `VERSION_TOO_LARGE` (ADR-0026 gf-arch76), which answers its `UNKNOWN - verify`. The text below is not edited."

## Owner items
- **U1 (new; refusal, narrows `instruments set`):** approve the unknowns.yaml bound: the 16 MiB read bound, plus the `instruments set` refusal (VERSION_TOO_LARGE, check 3) of a write whose built unknowns.yaml is over 16777216 bytes.
  - Option A (recommended): as ruled.
  - Option B: derive the instrument gaps on read and store none (as ADR-0017 does for prices). This needs no bound, but reverses ADR-0009's sleeve unknowns, BA/PM's exposure decision, criteria 2 and 3 and design 6.3.
  - Decline with neither: rejected by the Architect. A book can reach about 144 MiB of unknowns, and its next reader aborts on heap (NFR-15).
  - Until U1 is ruled, CAP-011's unknowns sync has no bound, so it should not be dispatched. CAP-011 already waits on CAP-010.
- No other new owner item. D1 moves no existing VERSION_TOO_LARGE assertion. The Tech Lead's codes.test.ts items (:147, :157 64 -> 66, :158-171, :294-300) stand as the plan lists them.

## For BA/PM (re-word CAP-011; this note edits no ticket)
- Scope bullets gf-plan48 and gf-plan61 and criteria 15 and 16: the code is VERSION_TOO_LARGE, with the check 1 or check 2 message and the instrument master hint. Drop the `UNKNOWN - verify`. Test notes: exactly 16777216 bytes is accepted.
- Criteria 2 and 3: assert `reason: not in the instrument entry`, `raised_in: instruments set`, and `first_seen` equal to the new ledger entry's seq.
- New cases:
  - carry-forward: set again with no sleeve and a new `name`, and the unknown is byte-identical;
  - the dry run's to-add list has no `first_seen`;
  - the bytes are equal with and without `--run`;
  - reader faults, one per row of the ADR-0009 reading table, each one FILE_* with `file: unknowns.yaml`, the book unchanged.
- After U1 (option A): the check 3 refusal (for example the 24416-entry flow file on a fresh book), dry run and apply, book byte-identical; and a hand-placed 16777217-byte unknowns.yaml gives one FILE_MODIFIED.
- Criterion 18: the book also holds unknowns.yaml at its largest accepted size, built through the core writer, next to the largest master.
- Size: BA/PM and the Tech Lead re-check M (Tech Lead risk R2): one reader, one sync and one more byte check.

## Open
- `UNKNOWN - verify`: the peak memory of one command holding the largest master and the largest unknowns.yaml (criterion 18 measures it).
- Probe scripts in the session scratchpad only; no repo file came from them. No background process left.
