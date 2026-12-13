---
id: 20261213T200511Z-security-nfr-decision-875d1677
kind: decision
by: security-nfr
at: 2026-12-13T20:05:11.190Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - NFR-14
  - NFR-10
  - NFR-04
  - NFR-15
  - ADR-0011
  - ADR-0002
  - cap086-sec
  - commit:cefeeb2b
  - commit:10a71871
  - branch:grugops/ticket-to-pr-CAP-086
  - branch:grugops/qe-CAP-086
  - 20261213T195940Z-orchestrator-decision-665dead9
  - 20261213T195834Z-qe-e2e-decision-bc537db6
supersedes: 
seal: sha256:a49e237ae3d03666646dd6ee8d7724d787769e1ff34f7398159e7a52608bf6c8
---

# Security/NFR (cap086-sec): CAP-086 PASS_WITH_RISKS at cefeeb2b (QE head 10a71871); In Security/NFR -> Ready for UAT

**Verdict: PASS_WITH_RISKS.** No required fix. Two LOW risks, both inside the Orchestrator's LOW delegation (ecadf64c). Nothing is rated MEDIUM or above, so nothing goes to the owner from this review. The owner still signs "CAP-086 E-1..E-10" by name before merge (`test_integrity: block`); this review does not replace that.

Reviewed: product cefeeb2b on `grugops/ticket-to-pr-CAP-086` (diff 0e3cab54..cefeeb2b: 5 src, 1 docs, tests), QE tests 10a71871 on `grugops/qe-CAP-086`. Config: lean, ASVS L1, `block_on: high`, `compliance_regime: []`. The data is the owner's own synthetic-test price files; no personal or payment data. So no Compliance Officer hand-off.

## Runs (all within routing note 665dead9)
- Single-file vitest in /tmp/capdesk-cap086-qe at 10a71871, each `taskset -c 0 timeout 900 node --max-old-space-size=4096 node_modules/vitest/vitest.mjs run <file>`: `test/cli/cap086-qe.test.ts` 23/23, `test/cli/cap086-adopt-prices.test.ts` 27/27, `test/core/book/adopt-prices.test.ts` 45/45. No full-suite run, no heavy-file run, no suite lock taken, no `git stash`, nothing pushed. The worktree's `git status` was unchanged after the runs.
- CLI probes on a scratch book (`init`, then `ledger adopt` with the QE worktree's `dist/` built at 10a71871), each under `taskset -c 0 timeout 120`. The probes wrote nothing in any worktree.

## The review items
1. **CURRENCY_MISMATCH (refuses more than the ADR-0011 table).** Confirmed safe. Stage 5 (`checkPricesPath`) compares each close's currency, already checked against `^[A-Z]{3}$` at stage 4, with the master's currency for that id by string equality. The message is fixed ASCII; `field` is `closes[i].currency`, an index path with no file text. It only refuses, so it accepts nothing `prices set` would refuse, and it keeps the ADR-0017 gf-arch8 premise (a close's currency is its master currency). No risk.
2. **D-086-1 option A.** Confirmed in code. `lookUp` takes the first FILE_MODIFIED or FILE_MISSING finding at `instruments.yaml` before any read, and copies only `{code, message, file, hint}`: doctor's fixed text, with no `blocking` or raw field. `masterLookup` memoises it, so it runs at most once per command and only for a file with a close. With no finding, `readMaster` runs; every error it can return is fixed ASCII with `file: instruments.yaml`, with an errno at most, and the errno is checked by `errnoOf`. The scan and the master read are not one atomic step. The Architect accepted that gap (ADR-0011 cap-086-arch2), and `prices set` has the same gap. No new risk. For information only: a FILE_UNTRACKED `instruments.yaml` is not covered by the finding-first rule. It needs a ledgered delete of the master, and no src builder of a ChangeSet passes null for `instruments.yaml` (`instruments set` writes bytes). Not reachable in this version.
3. **P-2.** Confirmed. `recordedEntries` returns nothing when any of these holds: no recorded hash; HEAD's blob not "blob" (absent, failed, timed out, or over the bound by `cat-file -s`, before any read); a hash mismatch; or the blob failing stage 3 or 4. The path then gets the fail-closed `notRecorded` row: never PRICE_CONFLICT, never accepted unchecked. The Architect accepted the caveat that the row's text is not exact for P-2. It is not a security issue.
4. **Criterion 14 / NFR-14.** Confirmed. Every message and hint is a constant or a template on the numeric bound. Stage 2 errors carry an errno that `errnoOf` checks against `^[A-Z][A-Z0-9_]*$`. Every class error carries `file`, the argv path, which already matched the finding and `^prices/[0-9]{4}-[0-9]{2}-[0-9]{2}\.yaml$`. The QE markers in values, comments and a symlink target never reach stdout or stderr. For G-3, rows 5(d) and 11(b): a too-large file is neither decoded nor hashed (`readBookFile` "too-large"), and a too-large blob is never read, so those rows cannot carry file bytes even though they have no CLI marker test. No risk.
5. **G-2 (cut unknown key in `field`).** Measured, LOW. See R-086-1.
6. **Input handling (NFR-14, ASVS L1 V1.2.3, V1.2.5, V1.3.2, V2.2.1, V5.2.1, V5.2.2, V5.3.2).**
   - The read goes through `readBookFile`: every parent must be a real directory by lstat, and the file is opened O_NOFOLLOW with an fstat check. QE tested a symlink at the path.
   - Two bounds: 16777216 bytes, then the P4 parse-work budget.
   - `parseBook`: no custom tags. A lone-surrogate escape in a key gives YAML_MALFORMED (probe).
   - A `__proto__` key in a close gives VALUE_INVALID "unknown key" (probe). `absent()` uses `Object.hasOwn`, so a prototype value is never read as a field.
   - Positive validation: `INSTRUMENT_ID`, `CURRENCY`, `isPositiveDecimal`, `source === "manual"`. Stage 4 is at least as strict as CAP-021's zod reader (strictObject, uniqueness, base != quote), so a file adopt accepts reads back. QE tested 4 shapes.
   - Git runs through `gitRead`: `execFileSync` with an argument array, read subcommands only, a 10 s timeout and no lazy fetch. The path reaching `ls-tree` already matched the class regex.
   - No new dependency. sha256 only.
7. **NFR-10 / NFR-04.** All or nothing holds. Each refusal returns before `writeBuilt`, and the criteria tests assert a byte-identical book (snapshot). QE: APPROVAL_REQUIRED without `--approval`, book unchanged. Every failure mode is a stable exit-2 code with `file`. The CLI keeps no other log, and none is required.
8. **G-1 (`instruments set` changing a currency).** Does not change this risk view. Adopt fails closed (CURRENCY_MISMATCH on the kept close), and the hint's `prices set` remedy works. Whether `instruments set` may change a currency is the Architect's (cap086-arch).

## Risks
- **R-086-1 (G-2), LOW, accepted. Owner: Orchestrator under delegation ecadf64c.** `field` can carry up to 64 code points of a refused file's unknown key (then `...`), through the shared `cutKey`, as ADR-0011 allows and as the policy and instruments checks already do. Probe result: an untracked prices file whose fx entry holds a key with ESC, CR, U+202E, U+200B, U+0085 and `é` gives `field: fx[0].\x1b[31mRED\x0d\u{202e}evil\u{200b}é\x85ZZMARK` in text output and `\u001b`, `\r`, `‮`, `​`, `\u0085` in JSON. Neither stream holds a raw C0/C1 control, DEL or ADR-0002 escape-set byte (grep count 0). A 70-character key is cut at 64. Residual: up to 64 printable code points of the owner's own hand-made file, non-ASCII and look-alike characters included, appear in the `field` label. They cannot start a line, move the cursor or reorder text. Criterion 14's `^[\x20-\x7e]+$` covers `message` and `hint`, not `field`, as the ticket states. No fix. If the owner wants `field` ASCII-only, that is an ADR-0011 or ADR-0002 change for every checker that uses `cutKey`, not a CAP-086 fix.
- **R-086-2 (NFR-15), LOW, `UNKNOWN - verify`, accepted. Owner: Orchestrator under delegation ecadf64c; the Architect decides the follow-up.** One `ledger adopt` of a FILE_MODIFIED prices file with closes parses up to 3 large files, one after another:
  - the disk file (up to 16 MiB);
  - the master, once per command;
  - HEAD's blob (up to 16 MiB).

  Each parse is released after use. While the later parses run, the command keeps the disk file's extracted entries and the master's id-to-currency map, more than `prices set` keeps.
  - What is not known: no peak-heap measurement exists for this command, and NFR-15 "Applies to" does not list `ledger adopt`. gf-arch81 measured 1467 MiB maxRSS for a close `prices set` with the largest master, so the headroom under 1536 MiB of heap is unknown here.
  - Why LOW: the disk file is hand-edited, which NFR-15 places outside its target (the owner-accepted MEDIUM known gap, closed by P4/P4b for shapes at the budget). The failure would affect availability only: a heap abort before any write, with the book unchanged. A 16 MiB prices file for one date (about 190000 closes) is far beyond a one-person book.
  - Proposed follow-up, not a CAP-086 fix: the Architect rules whether NFR-15 applies to `ledger adopt` of the prices class. If it does, BA/PM cuts a measurement ticket: a heavy-file child process at 1536 MiB, with the densest close file and the largest master, FILE_MODIFIED.

## Not checked
- Hosted CI on the other OS legs (G-5).
- The QE file has not run inside a full suite (G-5).
- No full-suite run by Security; the engineer's two full runs at cefeeb2b (8890/8890, N = 0, note 8acad316) stand.
- The NFR-15 peak for adopt (R-086-2).

## Board
In Security/NFR -> Ready for UAT (Security/NFR WIP 1/2 -> 0/2; Ready for UAT 1/4 -> 2/4). The UAT Planner takes it from there.
