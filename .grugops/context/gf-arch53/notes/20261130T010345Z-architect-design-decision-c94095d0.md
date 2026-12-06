---
id: 20261130T010345Z-architect-design-decision-c94095d0
kind: decision
by: architect-design
at: 2026-11-30T01:03:45.110Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - CAP-087
  - ADR-0011
  - ADR-0026
supersedes: 
seal: sha256:b7fea9b648cb889ac9b2c02c3899494b4fbb6031197c2fbd7634d31f583a5ca7
---

Architect/Design, subtask gf-arch53, 2026-11-30. Answers CAP-086 A1, A2 and the mappings-interim question (A3), and CAP-087 line B.
- Inputs read: BA/PM note d7e8f153 and Orchestrator note 68191373 (context `gf-plan57`); my note d83bdb06 (context `gf-arch52`); tickets CAP-086, CAP-087, CAP-021, CAP-018, CAP-017 and CAP-043; ADR-0004, ADR-0006, ADR-0007, ADR-0011, ADR-0014, ADR-0015, ADR-0017 and ADR-0026.
- Code read at local main ba6a8ac with `git show main:`: src/core/codes.ts, src/core/book/{open,read}.ts, and grep for the bound constants.
- I ran no probe.
- ADR lines were added, marked "(gf-arch53)", to ADR-0011 (76 lines) and ADR-0026 (16 lines). The diff only adds lines. The gf-arch52 lines and the ADR-0011 table are untouched. No ticket, board, queue or code edit, and nothing committed.

## Verdict
Every answer is within the existing rules. No owner proposal.
- A1 reuses registered codes. The only code the classes add is PRICE_CONFLICT, which ADR-0011 and ADR-0006 already name.
- Line B keeps NOT_A_BOOK's code, exit and place in the order. Only the message and hint change, and only for a non-absence errno. ADR-0007 says "codes are stable; messages may improve".
- One tightening is within Architect authority: the close currency check below. It refuses more and accepts nothing.

## A1: class-fault codes (ADR-0011 gf-arch53, "The prices and mappings class checks")
Principle: adopt accepts an entry only if `prices set` (or, for mappings, `positions import`) could have written it. Each path still gets at most 1 error: the first fault in stage order. A failed stage ends the checks for that path.

Prices path stages:
1. Filename date not a real calendar date (the `--date` parser), e.g. `prices/2026-02-30.yaml`: NOT_ADOPTABLE, the existing gf-arch52 "other" row (a misnamed prices/ file). Nothing is read.
2. Read, with the bound from A2:
   - not regular, or the read fails: NOT_ADOPTABLE, new row "class not regular";
   - over the bound: new row "class too large".
3. Decode and parse: YAML_MALFORMED, with `line` when the parser gives one.
4. Shape (the ADR-0026 gf-arch25 rules and S3 order): VALUE_MISSING or VALUE_INVALID with `field`. This covers:
   - a schema fault;
   - a value or currency that `prices set` would refuse;
   - `source` not `manual`: VALUE_INVALID at `closes[i].source`;
   - a repeated instrument or pair: VALUE_INVALID at the later entry.
   Entry order is not checked.
5. Master, read once per command:
   - an unknown instrument: INSTRUMENT_UNKNOWN at `closes[i].instrument`;
   - a close currency other than the master's: CURRENCY_MISMATCH at `closes[i].currency`. This is the tightening: ADR-0017 gf-arch8 relies on the two currencies agreeing.
6. Recorded entries (FILE_MODIFIED only): the gf-arch52 fail-closed row.
7. Additions only: PRICE_CONFLICT, with `file` and no `line` or `field`.

Mapping path stages:
1. Source segment not matching `[a-z0-9][a-z0-9-]{0,63}`: the "other" row.
2. Read, then 3. decode and parse: as for prices.
4. Shape: VALUE_MISSING or VALUE_INVALID. A repeated `(kind, value)` gives VALUE_INVALID at the later `entries[i].value`.
5. An unknown target: INSTRUMENT_UNKNOWN at `entries[i].instrument`.
No additions-only stage.

Master fault: 1 error with the gf-arch25 item 6 code (FILE_MISSING or FILE_MODIFIED) and `file: instruments.yaml`. It is listed once and sorted by file. The class paths that needed the master get no error of their own. If instruments.yaml is also an argv path, only its own row is listed.

Fixed text:
- prices fault hint: `correct the file, or restore it from git and add prices with capdesk prices set; then run the command again`
- mapping fault hint: `correct the file, or restore it from git; then run the command again`
- PRICE_CONFLICT message: `an existing price in this file was changed or removed`
- PRICE_CONFLICT hint: `restore the file from git; add new prices with capdesk prices set, and change a recorded price with capdesk prices set --correct`
- class not regular message: `this file is not a regular file that can be read`, plus ` (<ERRNO>)` when the read failed with one
- class not regular hint: `restore it from git, or move it out of the book, then run the command again`
- class too large message: `this file is larger than <N> bytes`
- class too large hint: `the limit is <N> bytes; restore it from git, or move it out of the book`
- The VALUE_*, YAML_MALFORMED, INSTRUMENT_UNKNOWN and CURRENCY_MISMATCH messages are fixed ASCII. The Tech Lead proposes them at the plan, as in CAP-010.

## A2: price-file bound (ADR-0011 gf-arch53)
- The bound is VERSION_FILE_MAX_BYTES, 16777216 bytes, imported and never a second literal. It is the instrument master's read bound (ADR-0006 gf-arch42), and a prices file holds at most one close per master instrument.
- It applies to the file on disk and to HEAD's blob. Over the bound fails closed, so it can only refuse.
- At plan time I will check:
  1. a measurement that the largest file `prices set` can write for one date fits the bound. This is UNKNOWN - verify, because no grammar bounds a value's length; measure it as gf-arch39 did. If it does not fit, the bound is raised by amendment;
  2. that CAP-021's read of an existing prices file uses the same constant (a recommendation; CAP-021's plan decides);
  3. that the bound is a parameter of the check, so criterion 5(d) can use a small value.
- The mappings ticket names its own bound with CAP-018's reader.

## A3: the mappings interim (ADR-0011 gf-arch53, "The B1 interim after the split")
- **Prices class:** the gf-arch52 condition holds as written. `prices set` writes price files and the valuation reads them in M0, so the prices half stays on the M0 exit path. It needs CAP-009, CAP-021 and CAP-011, which are all on the exit list.
- **Mappings class:** it MAY keep the interim row in an M0 release while:
  1. no command in that release writes or reads imports/mappings/. In M0 only CAP-018 does: CAP-017 reads saved mappings only through CAP-018, and CAP-027's mapping context follows a mapping proposal;
  2. the mappings class ticket merges no later than CAP-018;
  3. the table is unchanged.
- I do not hold that mappings adopt must be in M0, so there is no owner milestone question.
- When the prices class lands first, the interim message becomes `adopting mapping files is not supported in this version`. The hint is unchanged.

## Line B: CAP-087 (ADR-0026 gf-arch53 sub-bullet under the gf-arch26 bullet)
- **Absence:** `ENOENT` or `ENOTDIR` (the book read's "missing" in read.ts), or an entry of the wrong type. The result stays exactly today's: NOT_A_BOOK, `not a book: <dir>`, hint `run capdesk init there, or pass --book <dir>`.
- **Any other errno** (EACCES, ELOOP, ENAMETOOLONG, EIO and the rest): NOT_A_BOOK, exit 2.
  - message: `cannot check for a book (<ERRNO>): <dir>`
  - hint: `check that the directory and its .capdesk folder can be searched, then run the command again`
  - `<ERRNO>` is Node's code. `<dir>` is today's argv text and comes last. The hint does not name init.
- Both forms give the same result for the same case. ELOOP and ENAMETOOLONG are not absences.
- This is within the rules: an Architect line refined beside gf-arch26, with code, exit and order unchanged, and messages may improve. It is not an owner item.

## Criteria inputs for BA/PM
CAP-086, prices half (after the split):
- Criterion 7: each case gives exactly 1 error:
  - schema-invalid: VALUE_INVALID or VALUE_MISSING with `field`, or YAML_MALFORMED for a file that does not parse;
  - `prices/2026-02-30.yaml`: NOT_ADOPTABLE, message `this path cannot be adopted`;
  - unknown instrument: INSTRUMENT_UNKNOWN, `closes[0].instrument`;
  - `source: provider`: VALUE_INVALID, `closes[0].source`.
  Optional adds:
  - close currency other than the master's: CURRENCY_MISMATCH, `closes[i].currency`;
  - a FIFO prices file: class not-regular row;
  - an unknown instrument plus a changed close: INSTRUMENT_UNKNOWN only;
  - a broken master with 2 prices paths: exactly 1 error, `file: instruments.yaml`.
- Criterion 1 and 2 texts: the PRICE_CONFLICT message and hint above; no field.
- Criterion 5(d): HEAD's blob over the bound, as a parameter. The production value is VERSION_FILE_MAX_BYTES.
- Criterion 6, criterion 8 and the mapping half of criterion 9 move to the mappings ticket.
- Criterion 9 in the prices ticket: strategy.md, the conflict and an untracked mapping file give exactly 2 errors: the mappings interim row (narrowed message), then PRICE_CONFLICT. strategy.md is not adopted.
- Criterion 10 adds: the CAP-009 criterion 3 mapping assertion changes to the narrowed message (a declared integrity edit).
- Dependencies: CAP-009, CAP-021, CAP-011 (CAP-010 brings YAML_MALFORMED, VALUE_* and INSTRUMENT_UNKNOWN). Register any of these not on main.

Mappings ticket (new):
- Criterion 6 as written.
- Criterion 8: schema-invalid gives VALUE_*/YAML_MALFORMED; unknown target gives INSTRUMENT_UNKNOWN, `entries[i].instrument`.
- Add: a bad source segment (`imports/mappings/Broker.yaml`) gives the "other" row; a repeated `(kind, value)` gives VALUE_INVALID.
- It replaces the interim row.
- Dependencies: CAP-009, CAP-018, CAP-011. It merges no later than CAP-018. CAP-043's exit list keeps both CAP-018 and it off the path.

CAP-087:
- Criteria 1 and 2: message `cannot check for a book (EACCES): <dir>` and the hint above.
- Criterion 3 adds a file given as `--book` (ENOTDIR) and a `.capdesk` that is a file, both with today's text.

## Observations (not ruled)
- **PRICE_CONFLICT's hint names `prices set --correct`** (ADR-0011 table, ADR-0015). CAP-045 is off the M0 exit list, so in M0 the hint names a flag that does not exist. CAP-021 has the same issue. Route to BA/PM: ship CAP-045 in M0 (ADR-0015 recommends it), or let the M0 hint drop that clause, since messages and hints may improve.
- **CAP-021 names no code for an unknown instrument or a non-positive value.** Its criterion 3 says only that the command "names the field". For consistency, INSTRUMENT_UNKNOWN and VALUE_INVALID would match the adopt checks. That is for CAP-021's plan.

## Hand-offs
- BA/PM: split the mappings class out of CAP-086, add the criteria above, and update the CAP-042/CAP-043 exit lists (prices half on the path, mappings ticket off it). CAP-087 can then pass DoR.
- Tech Lead (CAP-086 prices): the A2 checks and the fixed messages at the plan.
- Security/NFR at CAP-086 review: the CURRENCY_MISMATCH tightening, and NFR-14 (no file bytes in message or hint).
