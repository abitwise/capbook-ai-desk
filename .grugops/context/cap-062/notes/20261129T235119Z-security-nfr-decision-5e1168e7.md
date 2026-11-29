---
id: 20261129T235119Z-security-nfr-decision-5e1168e7
kind: decision
by: security-nfr
at: 2026-11-29T23:51:19.976Z
verified_by: 
confidence: high
refs:
  - CAP-062
  - NFR-14
  - NFR-15
supersedes: 
seal: sha256:03ac1a171066d489170c0560fbf1385b9836c05fe1e70599a5f3a6d491f1852b
---

Security/NFR review of CAP-062 (`positions diff`), subtask cap-062-sec, 2026-11-29. Branch grugops/ticket-to-pr-CAP-062 at 8660e95. I read the code with `git diff 9614e79..8660e95` and `git show --remerge-diff 5dd92e1`, read-only. Probes: git archive of 8660e95 into the scratchpad, a probe bundled with esbuild, every run under `timeout 300` with node at `--max-old-space-size=4096`. No full suite. I did not re-run the NFR-15 test. The scratchpad has been removed, and nothing was committed. Config: lean, ASVS L1, block_on high, compliance_regime []. Inputs: Tech Lead 3f740d8c, engineer 56d126b0 and 84a410d2, Orchestrator 2b1baf00, 8e7c7dff and 7e9319a7, QE 9b6af4e8.

## Result: PASS_WITH_RISKS
Required fixes: none. Risks: four LOW, plus one INFO. None is HIGH, so none blocks (block_on high). One condition before Ready for UAT (below): a Compliance Officer check, or the Orchestrator's ruling that CAP-015 C5 is placed.

## Read-only: PASS (NFR-10)
- I made a book with V1 and V2 (the ledgered helper) and set it read-only (dirs 0555, files 0444). Then I ran 13 invocations: the no-argument form in JSON and text, both two-argument orders with id16 and full id, the same id twice, `--profile readonly`, 4 hostile refs and 2 ARGUMENT_UNEXPECTED cases. Every run that should succeed exited 0. Afterwards the sha256 and mtime of all 96-98 entries were identical, and `git status --porcelain --ignored` was empty. A write, lock or commit attempt would have failed on the read-only tree. None did.
- strace (openat, getdents64, mkdir, rename, unlink, link, symlink) of 3 runs: 0 opens with O_WRONLY, O_RDWR or O_CREAT under the book, and no mkdir, rename or unlink. Version files are opened O_RDONLY|O_NONBLOCK|O_NOFOLLOW. The two-argument form never opens `.capdesk/state.yaml`.
- No writer, lock or applyChanges call in src/core/positions/commands.ts or in the CLI spec. `readListedFile(` has 2 hits in src and `appendEntry(` has 2, the same as the plan.

## Ref resolution: PASS
- Form check before I/O: `REF_FORM = /^(sha256:[0-9a-f]{64}|[0-9a-f]{16})$/` has no m flag, so a trailing LF fails. Probed and refused as REF_MALFORMED on a with no listing for a: `../<id16>`, `<id16>\n`, `positions/0001-<id16>.yaml`, `-<15 hex>` after `--`, and a 15-hex prefix. QE covered 24 more forms. `-x` without `--` gives FLAG_UNKNOWN (QE).
- A ref never becomes a path. It only filters names from `candidates()`, and those match VERSION_NAME `^[0-9]{4,}-[0-9a-f]{16}\.yaml$`. readListedFile takes only those listed names, and its component check throws on anything else.
- checkRef opens no file: listDir plus lstat only. strace of `ffffffffffffffff eeeeeeeeeeeeeeee`: positions/ is listed twice (once per ref), and no version file is opened.
- Ambiguous prefixes: REF_AMBIGUOUS only when every candidate is intact and 2 or more distinct full ids are present. The ids are sorted with byCodeUnit and go to data.candidates, never to the message. The same bytes under two names are one id. At most one buffer is kept per ref. A full id never matches a different intact full id (REF_NOT_FOUND).
- 200 cap and listings: each read makes one listing with its own cap (gf-arch41). Each ref is listed twice in total, once by checkRef and once by resolveRef (deviation 7). A delete between the two gives REF_NOT_FOUND, which fails closed. The worst case is 2 x 201 problems per run, which is bounded. Accepted as "per read" (Tech Lead item 3).

## QE G1, ARGUMENT_UNEXPECTED echoes the 3rd argument: LOW, no change in CAP-062
- ADR-0007 allows it. Output section: "The CAP-006 usage messages already echo argv, the caller's own input. The value escape covers them." gf-arch22 says a count above the largest "stays ARGUMENT_UNEXPECTED", and its "fixed text with numbers only" sentence belongs to the count-set ARGUMENT_MISSING message (its example). The ticket Scope sentence reads wider than the ADR. That is a wording defect, not a code defect. c3 asserts only the code.
- NFR-14 does not apply. Its target is imported files, datasets and artifacts parsed against a schema and never used as paths. An argument is the caller's own input, not book bytes, and this one is never used as a path. Probe: text stderr gives `unexpected argument: SECRET\u{202e}Z`, escaped. JSON gives `"S‮Z"`, escaped by the ADR-0002 rule 4 set.
- Residual: the echo is not length-capped, so a 1 MiB third argument lands in the message, and every command does the same (CAP-006 shared contract).
- Changing it in CAP-062 would change a contract shared by every command, outside the ticket. Follow-up: BA/PM fixes the CAP-062 Scope wording ("fixed text with numbers only" applies to the count-set ARGUMENT_MISSING). If the owner wants argv out of all usage messages, that is an Architect amendment of ADR-0007 for all commands.

## QE G2, 401 errors instead of 402: LOW, follow-up
- Confirmed in code. diffRefs drops a FILE_MODIFIED whose `file` was already reported. The gf-arch41 count problem of each read has `file: positions` (the kind), so b's count problem is dropped as a duplicate of a's, although its message (a different total) is not a duplicate.
- Impact: diagnostics only. The run still exits 2 with b's first 200 faults listed. Only the "reading stopped" notice for b is lost. No figure is used, and nothing is hidden that would let a bad version pass. It needs more than 400 hand-placed broken files.
- Fix (XS): exempt the directory count problem from the once-per-file dedupe, or dedupe only on candidate paths, and add a test with 2 x 201. Not required before merge.

## QE G3, field spoofing in text mode via the account id: LOW, follow-up to the Architect
- Confirmed. An account `C, instrument: FAKE, quantity: 999` prints `cash added: account: C, instrument: FAKE, quantity: 999, currency: EUR, amount: 1`.
- Scope: only `account` is free text (ADR-0006 gf-arch25). instrument `^[A-Z0-9][A-Z0-9._-]*$`, currency `^[A-Z]{3}$`, the decimals and as_of are patterned, so they cannot carry a separator. The account comes from the owner's `--account` (CAP-017) or a hand-placed file. The real fields still follow, so a duplicate field name shows.
- Within the contract: NFR-14 output side (c11) and the ADR-0007 Text form are met. Every line starts with fixed text, values are escaped, the renderer writes the line breaks, and no line starts with a value or `capdesk:` (QE c11 with `\ncapdesk: forged`). The text contract does not promise unambiguous field boundaries. JSON is exact, and the ticket says agents quote JSON.
- Follow-up: the Architect decides whether ADR-0007 text renderers quote or delimit free-text values. The same applies to other renderers, for example the gf-arch42 `instrument: <id>, sleeve: <name>` pairs. Not a CAP-062 change.

## NFR-15 as restated by P3: met, headroom LOW, no action before merge
- Evidence: 6 of 6 runs exit 0 under `--max-old-space-size=1536` in the P3 cash-only shape, with V1 and V2 each exactly 16777216 bytes (284342 and 284341 rows). Engineer: H1 1579, 1592, 1601 and 1570 MiB; H2 1570, 1637, 1571 and 1593 MiB maxRSS. QE: H1 1636, H2 1572. Wall time 21-47 s. maxRSS includes Buffer and the 26-28 MB output string, which are outside the target.
- Headroom: the heap floor for H1 and H2 was never bisected, so the margin as a number is UNKNOWN - verify. gf-arch44 gives one cash parse about 17-25 per cent headroom. Diff adds one retained parsed version and the output build, so the real margin is likely smaller.
- Why LOW and not more:
  - failure is availability only: a V8 heap abort, no result, the book unchanged (nothing is written);
  - it needs about 570k cash rows across two versions, far beyond a personal book;
  - T7 is never skipped, so a regression on any Node or OS fails the gate visibly instead of passing silently;
  - parse order is right: one parse peak at a time (T4), and the head is parsed before the parent.
- Node 24.11 and macOS are UNKNOWN - verify until the CI matrix runs.
- Follow-up: when the host is idle, bisect the minimum heap for H1 and H2 to record the margin, together with the P4 design.
- Unchanged and already accepted: the NFR-15 Known gap (P3, MEDIUM, owner-accepted). A hand-placed dense-style file can abort `positions diff`. P4 must ship before any unattended book-reading command. `positions diff` is not unattended.

## Merge 5dd92e1 (CAP-008 doctor, read.ts): no added risk
- `--remerge-diff`: the only src conflict resolution is DEFAULT_COMMANDS = [init, doctor, positions diff]. codes.ts and main.ts merged automatically.
- read.ts from main: in locate, a non-ENOENT lstat failure is now "unreadable" with an errno. readCandidates maps that to FILE_MODIFIED "cannot be read (<errno>)", which fails closed. openRegular keeps O_NOFOLLOW plus an fstat regular-file check.
- QE's differential readVersion probe (base dist against head dist, 26 cases) found 0 differences. Doctor is a separate read command and shares no state with diff.

## Tech Lead review list
1. NFR-14 output: PASS. The c11 case (QE and engineer). REF_* messages and hints are fixed. Refs go to data.refs only. Text values go through escapeValue, and every line has a fixed label.
2. The argv ref is checked before listing and never joined into a path: PASS (above). readListedFile has 2 hits.
3. Cap per read: PASS, accepted. G2 is the one edge (LOW).
4. R-067-5, uncapped intact copies: memory is bounded (one buffer kept per ref). Cost is time only, from hand-placed copies. No unattended run. Already accepted, unchanged.
5. NFR-15: as above (LOW).
6. NFR-10: PASS (read-only probe).
7. NFR-01: QE and the engineer ran the determinism matrix on built dist (text full, JSON at one clock, G4/deviation 6 accepted). I did not re-run it.
8. CAP-015 C5 (advisory): diff data holds only from/to {id, parent, as_of} and rows. diff.ts has no origin `source` or `format`. The stdout is CONFIDENTIAL financial data that agents can quote to the model provider. INFO here. CAP-015 Compliance C5 names CAP-062's output as where that exposure starts.
9. CAP-064 greps: no match. readListedFile( 2, appendEntry( 2, no writer call.

## Risks (owner decides acceptance; the Orchestrator applies the owner's delegation to LOW)
- R62-1 LOW (G1): argv echo in ARGUMENT_UNEXPECTED, uncapped. Accept. Follow-up: BA/PM Scope wording. Owner: Orchestrator under delegation.
- R62-2 LOW (G2): b's count problem is dropped by the dedupe. Accept. Follow-up: XS fix plus test. Owner: Orchestrator under delegation.
- R62-3 LOW (G3): text field spoofing via a free-text account. Accept. Follow-up: Architect on quoting in ADR-0007 text renderers. Owner: Orchestrator under delegation.
- R62-4 LOW: NFR-15 heap margin not measured. Accept. Follow-up: bisect the heap floor on an idle host. Owner: Orchestrator under delegation.
- INFO: C5 disclosure (above). The NFR-15 Known gap and R-067-5 stay as already accepted.

## Ready for UAT
Yes on security and NFR grounds: no required fix, and nothing at or above HIGH. My role says a change that handles financial data goes to the Compliance Officer before close. CAP-015 Compliance 0c8593ba (C5) says the exposure starts with CAP-062's output. So the Orchestrator either routes a short Compliance Officer check of CAP-062, or records that C5 is already placed (the gf-plan27 placement) and moves it on. I did not edit the board, tickets or queue.
