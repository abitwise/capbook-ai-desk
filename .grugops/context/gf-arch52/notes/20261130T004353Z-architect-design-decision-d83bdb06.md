---
id: 20261130T004353Z-architect-design-decision-d83bdb06
kind: decision
by: architect-design
at: 2026-11-30T00:43:53.108Z
verified_by: 
confidence: high
refs:
  - CAP-009
  - ADR-0011
  - ADR-0004
  - ADR-0026
  - ADR-0007
supersedes: 
seal: sha256:c0c4ccc8bdcb93ffbcd767494ac0918fc2fd6807d0c0b4d838094573e0317c95
---

Architect/Design, subtask gf-arch52, 2026-11-30. Answers CAP-009 Tech Lead plan Q1-Q4 and rules on B1 (context `cap-009`, note 20261130T003010Z-tech-lead-decision-a1757f4f).
- Read: ticket CAP-009; ADR-0004, ADR-0007, ADR-0011 and ADR-0026; cap-008 notes 0beb91ac (QE gap 3), e3ef6544, 316927bd, 5db0f63f, 7702dfdf, 7165ad66 and 511a6494.
- Code read at local main ba6a8ac with `git show main:`: src/core/{codes,result}.ts, src/cli/{main,commands}.ts, src/core/book/{scan,chain,git,read,writer}.ts.
- One probe was run, bounded with timeout 60 and --max-old-space-size=4096 (Node default maxBuffer, below). Nothing was left running.
- ADR lines were added, each marked "(gf-arch52)", to ADR-0011, ADR-0004, ADR-0026 and ADR-0007 (a pointer). The diff only adds lines: no ticket, board, queue or code edit, and nothing committed.

## Verdict
Every answer sits within the existing rules. There is no owner proposal. Q1 needs no change to the one-kind rule. No new code: `OUT_OF_BAND_PENDING` and `NOT_ADOPTABLE` are ADR-0011's codes. CAP-009 registers them, which makes D1 +2.
After BA/PM rules B1 to B3, the Tech Lead has exact codes, messages and orders for every Q1 to Q3 point. F2 can drop to 0.

## Q1: OUT_OF_BAND_PENDING (ADR-0011 gf-arch52, "The shape of OUT_OF_BAND_PENDING")
- It is registered as a WARNING (`{kind: "warning", exit: null}`). Reads must carry it in warnings[], and one code has one kind, so it cannot also be an error. copyProblem is untouched.
- **A refused write (step 2a).** ok false, exit 2 (from the findings, which are errors with exit 2), data {}, nothing written, lock released.
  - errors[] holds exactly the blocking findings, as the scan gives them to doctor: {code, message, file, line?, hint}, in doctor's order, no cap. Strip `blocking` and `raw`. Nothing else goes in errors[].
  - So criteria 14 and 15 ("exactly 1 error, CHAIN_BROKEN") and criterion 17 (exactly 250 FILE_UNTRACKED) hold as written.
  - warnings[] holds the lock's warnings (LOCK_BROKEN) first, then exactly one OUT_OF_BAND_PENDING:
    - message `nothing was written: changes made outside capdesk are pending`;
    - hint `run capdesk doctor; record an allowed edit with capdesk ledger adopt <path>, or restore the path from git; then run the command again`;
    - no file, line or field.
  - "Refused with OUT_OF_BAND_PENDING", wherever the ADRs, features and tickets say it, means: exit 2, the findings in errors[], and that one warning.
  - writer.ts needs to return warnings on failure. onLockedBook already does. result.ts `fail()` sets warnings [], so build the result with warnings.
- **A read.** One OUT_OF_BAND_PENDING warning per blocking finding, in scan order, no cap.
  - message = `<FINDING_CODE>: <finding message>`, for example `OWNER_EDIT: strategy.md was edited outside the core`. The prefix before the first `: ` is the doctor code, and it is part of the contract.
  - file = the finding's file. line only when the finding has one. hint = the finding's own hint. No field.
  - Scan warnings come before the handler's own warnings. A config refusal keeps them with data {}. A clean book gives none.
- **ledger adopt's CHAIN_BROKEN refusal.** errors[] holds exactly that one finding, in the same form. No OUT_OF_BAND_PENDING warning, because adopt skips step 2a.
- Rejected:
  - an error code first in errors[]: it breaks the counts, and reads would need a second code;
  - two codes;
  - the doctor code in `field`;
  - data.findings[] on reads: data is the command's slot, and a config refusal carries data {};
  - relaxing the one-kind rule;
  - per-finding warnings on writes too.
- BA/PM may align criteria 4, 12 and 13 ("exits 2 with OUT_OF_BAND_PENDING") to "the OUT_OF_BAND_PENDING warning". No criterion is wrong as written.

## Q3: adopt (ADR-0011 gf-arch52, "The ledger adopt path check"; ADR-0026 gf-arch52)
- **Order:**
  1. usage: min 1 path, gives ARGUMENT_MISSING. No command-level max: set spec max to Number.MAX_SAFE_INTEGER, because argv is OS-bounded.
  2. NOT_A_BOOK, then PROFILE_DENIED, then BOOK_LOCKED.
  3. The CHAIN_BROKEN refusal.
  4. The config check.
  5. APPROVAL_REQUIRED (group 4).
  6. The path check (group 5): ONE check. It lists every refused path together, at most 1 error per distinct path, ordered by path with byCodeUnit. Any refusal means nothing is adopted.
  Groups 2, 3 and 6 have nothing for adopt.
- **Your assumptions, confirmed:**
  - argv paths are compared code-unit exact with the finding's `file`, with no normalisation, and are never opened;
  - a repeated path counts once;
  - a path whose only finding would be UNCOMMITTED or INSTALL_DRIFT has no finding, so it gives NOTHING_TO_ADOPT;
  - scan warnings come before the command's own warnings.
- "A pending finding" means any finding the step 2a scan computes at that path, blocking or not. Correction to the C3 test list: with an intact chain the ledger file has no finding, so `ledger adopt .capdesk/ledger.jsonl` gives NOTHING_TO_ADOPT, not NOT_ADOPTABLE. A root `export.csv` (non-blocking FILE_UNTRACKED) gives NOT_ADOPTABLE.
- **Per path, the first rule that applies:**
  1. No finding: NOTHING_TO_ADOPT, with file.
  2. FILE_MISSING: NOT_ADOPTABLE, deletion row. This is (a).
  3. Outside the 4 classes: NOT_ADOPTABLE, class row. The classes match by shape: `strategy.md`; `.capdesk/config.yaml`; `prices/NNNN-NN-NN.yaml`; `imports/mappings/<one segment>.yaml`.
  4. Prices or mappings during the B1 interim: NOT_ADOPTABLE, interim row.
  5. strategy.md with a finding other than OWNER_EDIT: not-regular row. This is (c). The config with a finding other than FILE_MODIFIED: core-file row. A non-regular or unreadable config never gets this far, because the config check gives CONFIG_INVALID first.
  6. strategy.md with OWNER_EDIT: read once with readBookFile(root, "strategy.md", 1048576). The bound is INPUT_FILE_MAX_BYTES, so adopt can record anything `artifact submit` can write. This is (e).
     - not ok: not-regular row, plus ` (<ERRNO>)` when the read gave an errno;
     - too-large: too-large row;
     - a fatal WHATWG UTF-8 decode failure: encoding row (a BOM is valid). This is (b).
  7. The config with FILE_MODIFIED: accepted. It is one validation with the config check, and the recorded bytes are the bytes the config check read. Thread them out of loadConfig/readConfig, with no second read.
- Accepted paths: the change set holds exactly those bytes. Items: one `{kind: adopt, id: <path>@sha256:<hex>}` per path.
- **NOT_ADOPTABLE rows.** message / hint are fixed ASCII. No path text: the path is in file. No line or field.
  - deletion: `a deletion cannot be adopted` / `restore the file from git, then run the command again`
  - policy/**, positions/**: `a stored version cannot be adopted` / `restore it from git, or remove it if it is new; a new version comes only from its capdesk command`
  - imports/** except mappings: `an imported file cannot be adopted` / `restore it from git, or remove it if it is new; imports come only from capdesk positions import`
  - policy.yaml: `policy.yaml cannot be adopted` / `restore it from git; change the policy with capdesk policy set`
  - instruments.yaml: `instruments.yaml cannot be adopted` / `restore it from git; change the master with capdesk instruments set`
  - unknowns.yaml, .capdesk/** except an adoptable config change: `this file is maintained by the core and cannot be adopted` / `restore it from git, or remove it if it is new and no capdesk process is running`
  - reports/**, runs/**: `a report or run record cannot be adopted` / `restore it from git, or remove it if it is new; reports and run records come only from capdesk commands`
  - any other path (.gitignore, .gitattributes, a misnamed prices/ file, a root export): `this path cannot be adopted` / `restore it from git, or move it out of the book`
  - interim (B1): `adopting prices and mapping files is not supported in this version` / `restore it from git, or move it out of the book, then run the command again`
  - not regular: `strategy.md is not a regular file that can be read`[` (<ERRNO>)`] / `restore it from git, then run the command again`
  - too large: `strategy.md is larger than 1048576 bytes` / `the limit is 1048576 bytes (1 MiB); shorten it, or restore it from git`
  - encoding: `strategy.md is not valid UTF-8` / `save it as UTF-8, or restore it from git, then run the command again`
- Reuse, not new codes: each case has one remedy, and the hint carries it (gf-arch29 precedent).

## Q2 and B1 (ADR-0011 gf-arch52)
- **Q2, for the prices ticket.** Only a FILE_MODIFIED prices file needs a baseline. A new file is all additions.
  - The baseline is HEAD's blob at the path (headBlob: ls-tree then cat-file through gitRead), used only when its SHA-256 equals the ledgered sha256. It is read with the price-file bound that the prices ticket names.
  - It is not available when git fails or times out, HEAD is unborn, HEAD has no blob at the path, the hash differs (autocommit false, a failed commit), or the blob is over the bound. Then the check fails closed: NOT_ADOPTABLE, `the recorded version of this prices file is not in git HEAD, so the edit cannot be checked` / `undo the hand edit, then add new prices with capdesk prices set`.
  - Not PRICE_CONFLICT, because no change is proven.
- **B1: ACCEPTABLE within the rules.** It adds no rule and loosens none.
  - The class checks need readers that are not built: CAP-021, CAP-011 and CAP-018. Adopting without them would be looser than ADR-0011. The class is unbuilt, like its commands.
  - Code: NOT_ADOPTABLE, interim row (above).
  - Conditions:
    - the new ticket is on the M0 exit path, so no M0 release carries the interim;
    - the ADR-0011 table is unchanged;
    - the new ticket replaces the interim tests and registers PRICE_CONFLICT.
  - BA/PM owns the split itself.

## Q4: HEAD ledger over 64 MiB (ADR-0004 gf-arch52, rule f bullet): FIX in CAP-009
- **Gap, as built.** gitRead's maxBuffer of 67108864 makes headBlob fail on a HEAD ledger over 64 MiB:
  - doctor gives GIT_FAILED on EVERY run of a healthy big book;
  - step 2a would skip rule f silently.
  - Worse, by code reading: committedCount (below) then sees 0, so step 5 commits the write normally. A tail cut is laundered into history with no error. Old commits keep the data.
  - Severity if left: LOW. The precondition is a HEAD ledger over 64 MiB, about 186k entries at 360 B, plus a cut. Normal use cannot reach it in M0. A hostile actor needs the repository.
- **Fix.** Rule f is computed in the shared scan, as five steps:
  1. ls-tree, as now.
  2. `cat-file -s <id>` gives N. Anything other than digits and an optional LF, or a value that is not a safe integer, is a failed read.
  3. If N <= disk length and the git blob id of disk[0:N] equals the id, the rule passes and the blob is NOT read. The id is SHA-1 of `blob <N>\0` plus the bytes for 40 hex, SHA-256 for 64 hex.
  4. Otherwise `cat-file blob <id>` runs with maxBuffer N+1 for that call, when N <= disk length + 67108864. Then checkChain runs as now.
  5. Otherwise the result is one CHAIN_BROKEN with file .capdesk/ledger.jsonl, NO line, message `the ledger is more than 67108864 bytes shorter than the ledger in git HEAD`, and CHAIN_HINT.
- **Consequences:**
  - Failures (steps 1, 2 and 4) keep their meaning: doctor gives GIT_FAILED, and step 2a skips the rule.
  - Memory stays within J7 (ledger plus blob).
  - Git calls: the healthy path makes 5 (rev-parse x3, ls-tree, cat-file -s), the same count as now, so N1 stays +5. The failing path adds cat-file blob, for 6.
  - doctor output changes only in the two cases that give GIT_FAILED on main.
  - Make the 64 MiB threshold a parameter of the shared function, so tests use a small value with real git. Tests are listed in ADR-0004 Consequences (gf-arch52).
  - Residuals: a SHA-1 collision is negligible, because the disk must still pass rules a to e. A HEAD whose last more-than-64-MiB is an unterminated tail is now refused; the core never writes one.
- **The other half of QE gap 3** is not changed: a ledgered file other than the ledger, over 64 MiB, gives GIT_FAILED in doctor's UNCOMMITTED check. Recommendation to the Orchestrator: re-accept it as LOW past CAP-009's merge.
  - Step 2a computes no UNCOMMITTED, and doctor stays loud.
  - No core writer exceeds 16 MiB.
  - Deadline: before any core writer can write a ledgered file over 64 MiB.

## New observation for the Orchestrator to route (not ruled; owner: CAP-007 commit path / Security)
- **What.** git.ts committedCount runs `git show HEAD:.capdesk/ledger.jsonl` through git(), which sets no maxBuffer. Node's default is 1048576. I measured it on Node v26.12.1: 1048577 bytes of output throws ENOBUFS.
- **Effect.** Once HEAD's ledger is over 1 MiB (about 2,900 entries, which a real book reaches in M0), committedCount returns 0. Step 5 then stages every ledgered path on every commit.
  - After CAP-009, step 2a keeps those paths equal to the ledger, so the commits stay correct. The cost and argv size grow with the path count; at very large counts this is UNKNOWN - verify (E2BIG would give GIT_FAILED after the append).
  - On main today, before step 2a exists, a hand edit to a ledgered path is swept into the next capdesk commit. doctor still reports FILE_MODIFIED and UNCOMMITTED, so the edit is not hidden.
- **Severity.** Suggested LOW. Not run end to end.
- **Fix direction.** Read the HEAD ledger through gitRead with the gf-arch52 size, or count from `cat-file -s` plus the prefix proof. One small task, which CAP-009's C1 could absorb if the Tech Lead agrees. Otherwise it needs its own ticket.

## Hand-offs
- Tech Lead: re-score with F2 = 0 once BA/PM rules B1 to B3. Changes to the plan:
  - add the rule f computation (git.ts headBlob gains the size and blob-id path) to C1;
  - fix the C3 ledger-path test expectation;
  - D1 is +2 codes.
- BA/PM gf-plan57: B1 as ruled above. Optionally align the "OUT_OF_BAND_PENDING" criterion wording.
- Orchestrator: record the re-acceptance of the non-ledger half of gap 3, and route the committedCount observation.
- Security/NFR at CAP-009 review: the Q4 residuals, and the interim refusal (stricter, never looser).
