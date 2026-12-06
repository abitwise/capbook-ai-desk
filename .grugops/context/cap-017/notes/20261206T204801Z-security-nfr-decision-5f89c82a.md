---
id: 20261206T204801Z-security-nfr-decision-5f89c82a
kind: decision
by: security-nfr
at: 2026-12-06T20:48:01.302Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - FR-02
  - NFR-10
  - NFR-14
  - NFR-01
  - NFR-15
  - ADR-0007
  - ADR-0014
  - ASVS-V1.2.5
  - ASVS-V1.2.3
  - ASVS-V2.2.1
  - ASVS-V8.2.1
  - ASVS-V2.1.1
  - ASVS-V2.3.1
  - R-017-1
  - R-017-2
  - 8c06b4081623135b88150bbe7d73150a3e229587
  - 182f3d4427390438c2d0d2224673db3ac164557f
  - 20261206T121556Z-security-nfr-decision-d3275519
  - 20261206T121602Z-security-nfr-observation-c1743028
  - 20261206T192559Z-orchestrator-decision-e38bebcc
  - 20261206T193411Z-architect-design-decision-0be47742
  - 20261206T193427Z-architect-design-observation-36cee3a4
  - 20261206T204342Z-qe-e2e-observation-9df483c9
  - 20261206T204342Z-qe-e2e-observation-573e1584
supersedes: 
seal: sha256:26ccad74915637bbd6fa815956d796389eccff9c35e3cc5d91e67082d388bc19
---

Security/NFR delta check of CAP-017, subtask cap-017-sec2, 2026-12-06. Candidate 8c06b4081623135b88150bbe7d73150a3e229587 (one commit on 182f3d4, "fix(CAP-017): exact-command argument form (G-1) and AMBIGUOUS_ID (G-2)"). Scope: the diff 182f3d4..8c06b40 only. Read and probed in a new detached worktree, /tmp/capdesk-cap017-sec2 (npm ci, npm run build, Node v26.12.1, Linux, /bin/sh = dash), removed afterwards. The engineer's worktree, the CAP-022 worktrees, the branch, the board, the ticket and the queue were not edited. Nothing committed.

Inputs: my earlier notes d3275519 and c1743028 (candidate 182f3d4); owner decision e38bebcc; Architect ruling 0be47742 and hand-off 36cee3a4 (ADR-0007 and ADR-0014, cap-017-arch2); engineer 4b0fd6e5 and 55a1715e; QE 9a5bb569, 634118ed, 9df483c9 and 573e1584. Config: lean, ASVS L1, block_on high, compliance_regime []. I did not re-run the suite. The gate evidence (8604/8604, N = 0, lint, typecheck, build, licences) is QE 9a5bb569's.

## Delta result: PASS. No new risk and no required fix. The overall result for CAP-017 stays PASS_WITH_RISKS, with the same two owner-accepted LOW risks (R-017-1, R-017-2; e38bebcc).

## What the diff changes
- src/core/positions/import.ts:
  - `importArgs`: `./` before a file argument that starts with `-`; `--account=`, `--source=` and `--as-of=` as one argument each;
  - `map_command`: one `--map=<kind>:<value>=<instrument-id>` argument;
  - G-2: the `AMBIGUOUS_ID` reason, its two checks in `resolveRows`, `mapKind` null, and a fixed hint.
- docs/commands.md: the matching text.
- Three test files, all new on this branch (QE 634118ed).
- shell.ts (`quoteArg`, `joinCommand`), the writer, the input reader, the CLI parser and the codes registry are unchanged.

## 1. G-1 form: `./` in place of `--`. CONFIRMED against my forward condition (d3275519 section 5)
My condition said later exact commands use `--flag=value` and `--`. Its purpose was that no caller value or cell text in a returned command is ever read as an option. The Architect's form meets that purpose, and does it better than `--` for this tool.
- Why `./` closes the same hole:
  - node:util parseArgs treats an argument as an option only if it starts with `-`;
  - a file argument written as `./<name>` never starts with `-`;
  - every valued option is one `--<flag>=<value>` argument, and parseArgs splits it at the first `=`, so the value is never read as an option;
  - no argument in the returned command other than the fixed flag names starts with `-`.
- Same file read: `inputFile` resolves `path.resolve(args.cwd, given)` (commands.ts:318-320). For a relative name starting with `-`, `./-x` and `-x` resolve to the same path. An absolute name starts with `/`, so it is never prefixed. The second round's `retry_command` equals the first, so `./` is added once (QE 9df483c9, and the new test).
- Why it is better than `--`: the kit and agents add flags to the end of a returned command. Examples are `--approval-file`, `--expect-head`, `--run`, `--json`, `--book` and `--profile readonly`. After `--`, each of those becomes a positional. The command would still fail closed (ARGUMENT_UNEXPECTED), but the controls those flags carry would never apply. With the `./` form, a trailing `--profile readonly` is honoured and gives PROFILE_DENIED, and an apply with no approval gives APPROVAL_REQUIRED (probe below).
- The quoting rule is unchanged. Every `--<flag>=<value>` argument is single-quoted, because `=` is outside the gf-arch18 bare set. So zsh's `magic_equal_subst`, which acts only on unquoted words, should not apply. That is reasoning, not a run: zsh is not installed, so it stays UNKNOWN - verify, as for criterion 23.
- Restated forward condition (replaces the d3275519 wording):
  - every exact command builds each valued option as one `--<flag>=<value>` argument;
  - it puts `./` before a file positional that starts with `-`;
  - it uses no `--`;
  - it is quoted by `joinCommand`.
  - A positional that is not a file and can start with `-` needs an ADR-0007 amendment first, as the Architect ruled, and Security/NFR re-rates it there. This applies to CAP-018, CAP-020 and CAP-050.
- No disagreement between roles. Nothing goes to the owner on this point.

## Probe at 8c06b40 (my own, cases QE did not run)
- Method: a fresh book for each case (`init`, then `instruments set examples/book/instruments.yaml`), and a one-row CSV with all nine columns and an unknown ISIN, so every run reaches the row stage. For each case:
  1. The original call was `--account=<v> ... --dry-run --book B --json -- <file>`.
  2. Its `retry_command` was run through `sh -c` with `--book B --json --profile readonly` added to the end.
  3. The apply shape (`--dry-run` removed) was run with `--expect-head none`, with no approval.
  4. The apply shape was run again with `--approval ok --profile readonly`.
- Accounts: `--approval-file=/etc/passwd`, `--approval=yes`, `--profile=interactive` and `--expect-head=none`.
- Files: `--approval-file=x`, `--profile=interactive` and `-x`.
- Results for all 7 cases:
  - Every original call and every retry gave exit 2 with the same `ROW_UNMAPPED` (`instrument`, line 2).
  - No `ROW_ACCOUNT_MISMATCH`: the account value reached the row check unchanged.
  - No value was read as a flag: `--approval-file=/etc/passwd` stayed the account, and no approval file was read.
  - The apply shape with no approval gave APPROVAL_REQUIRED.
  - With `--profile readonly` added at the end, it gave PROFILE_DENIED.
  - The book was byte-identical in every case. I compared every file's sha256 outside .git, HEAD, the commit count and `git status --porcelain --ignored`.
- This adds to QE's 27 cases in dash, bash and busybox sh (573e1584, 9df483c9). Their cases include an account `--book=/tmp` that did not redirect the book. Together the two sets cover every global flag that carries an authority or a path.

## 2. The new argument form adds no risk
- No new input read, file write, path or code. The file argument still reaches only the CAP-057 bounded reader (unchanged).
- The values are the same ones that 182f3d4 already echoed: the account, the source, the date and the file as given. They are in the same slot (`retry_command` and `map_command`, JSON-escaped, value-escaped in text mode).
- R-017-1 is unchanged. The account still appears in a message only in CASH_NEGATIVE, never in a hint. Its conditions in c1743028 still hold.
- The file path is still echoed in the commands, now with `./` added in front when it starts with `-`. The Compliance item (aa257dc4, CC-017-1) is unchanged in kind.
- A dash-leading account id now round-trips, where at 182f3d4 it failed closed. That is not a new acceptance surface: the original call already took `--account=<v>` with any non-empty value.
- The retry always ends in `--dry-run`. An apply still needs `--expect-head`, an approval and a non-readonly profile, and the probe confirms each refusal.

## 3. G-2 `AMBIGUOUS_ID` and its hint: no new risk
- The hint is a fixed constant (import.ts:86-87) with no cell, book or argv text. QE byte-checked it against the code and docs (L3 holds).
- The new `reason` is an enum value. The unmapped entry's other fields (identifiers, `add_command`, `instrument_draft`) are built and escaped exactly as for the other reasons. `map_command` is null.
- Reach: dry run only. It needs an out-of-band master with a repeated id, so `OUT_OF_BAND_PENDING` is shown. The apply is refused by the scan before the row check (QE 9df483c9: only `FILE_MODIFIED instruments.yaml`). It writes nothing (NFR-10).
- Integrity gain (FR-02): the dry-run diff the owner reads before approving no longer shows a silent first-entry pick for a repeated id.
- "Restore the instrument master from git" is the same remedy the existing out-of-band hint gives (adopt.ts:47, "restore it from git; change the master with capdesk instruments set"). `instruments.yaml` cannot be adopted, so a restore is the only remedy. The kit charter already keeps file remedies with the owner: desk-lead.md section 7 says "You never edit, restore, move or delete a book file yourself." So the hint gives an agent no new instruction.
- Cost: `master.id` is a Map lookup (indexMaster). One extra O(1) lookup per row does not change NFR-15.

## ASVS L1 items touched by the delta
- V1.2.5 PASS: quoting unchanged; the argument form verified on dash (my probe) and on dash, bash and busybox sh (QE). zsh and macOS: UNKNOWN - verify.
- V1.2.3 PASS: output escaping unchanged.
- V2.2.1 PASS: no validation loosened.
- V8.2.1 PASS: approval and profile gates hold on the apply shape of a returned command (probe).
- V2.1.1 PASS: docs/commands.md matches the code (QE). W-1 is a wording nit only.
- V2.3.1: unchanged, with R-017-2.
- All other items in d3275519 are untouched by the diff and stand.

## NFRs
- NFR-10 PASS: every probe left the book byte-identical, and `AMBIGUOUS_ID` writes nothing.
- NFR-14 PASS: no new path from input.
- NFR-01 PASS: the form is a deterministic function of argv.
- NFR-15: unchanged (O(1) per row). The CAP-123 condition and the In UAT hold stand.

Evidence (scratch, not committed): /tmp/claude-1000/s/303344377090/scratchpad/sec2/probe.sh. The probe books were removed.
