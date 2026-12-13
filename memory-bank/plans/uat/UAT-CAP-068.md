# UAT-CAP-068: the privacy page (`docs/privacy.md`), owner acceptance pack

- Ticket: CAP-068 (memory-bank/plans/tickets/CAP-068.md), 6 criteria, In UAT.
- Candidate: `a4072b0b500beef3f2aba7d22906f109eee7f839` on `grugops/ticket-to-pr-CAP-068` (one commit, not pushed, not merged). It adds 5 files and changes no `src/` file: `docs/privacy.md` (new), one line in `docs/commands.md`, and three new test files.
- Accepting human: the owner, Olger Oeselg. Nobody else can sign this pack, and no agent signs it.
- Written by the UAT Planner on 2026-12-13 (task `cap068-uat`, context `cap-068`). The pack notes carry the ref `UAT-CAP-068`.
- Rehearsal: the read-only commands in U1, U2, U3 and U6 were run once by the UAT Planner on 2026-12-13 from the main checkout, under bash on Linux. Every expected line below was seen. The optional step U7 runs tests. The UAT Planner did not run it; its counts come from the engineer's and QE's runs. The rehearsal is not a sign-off.
- Time for you: about 20 minutes, almost all of it reading a 51-line page. You do not have to run any test. U7 is optional and takes about 1 more minute.

## Goal

CAP-068 is the page you read **before you put real holdings in a book**. It tells you three things in plain words:

1. what leaves your machine: everything the agent reads goes to your harness's model provider;
2. what capdesk keeps for good: stored versions, raw import files and the ledger stay in the book's git history;
3. what removing data costs: capdesk has no removal command, and if you rewrite git history yourself to remove a stored file, capdesk refuses every write on that book until the file is back.

It closes two gaps that Compliance found in CAP-015 and that you accepted: C5 (the model-provider statement, which NFR-08 requires in the docs) and C1 (permanent history, pushing and removal). Its deadline is the M0 release.

The removal facts on the page were measured, not guessed. A test builds a synthetic book in a temporary folder, stores two position versions, rewrites the book's git history to drop one of them, and records what four capdesk commands then do. The page quotes those results, and a second test checks that the page and the measurement agree.

You are judging: **is the page true, clear and complete enough that you, or a later user, would understand the privacy cost before putting real data in a book?** You also decide two wording choices (W-1 and W-2) and one commitment (W-3).

## Entry criteria (all met on 2026-12-13 unless marked)

- [x] Engineer: implemented at `a4072b0b`. The page test was seen failing before the page existed (5 of 5 red), then passing. The measurement test passed on its first run, with all 8 measured cells equal to what the code reading predicted. The 11 existing test files that read `docs/` pass, 166 of 166, and none was edited. Lint, typecheck and build exit 0. Notes a481cb42 and a6cbb710.
- [x] QE/E2E PASS on criteria 1 to 5 at `a4072b0b`. QE planted 9 deliberate mistakes (a renamed heading, a removed link, a missing word, an extra permanent folder in the code, wrong codes in the table) and the tests caught all 9. The rewrite stayed in the temporary book; this repository was untouched. Engineer deviations accepted. Four LOW gaps (L3 and W-1 below). Note 4d25a05f, with efb6eb1a and 037456fa.
- [x] Your rulings (Orchestrator note bc88bcd2): O-068-1 = (a), your LOW acceptance of Compliance C1 stands, and the page states the measured facts; the measurement test counts as a record of shipped behaviour, so it was not required to fail first.
- [x] No Security/NFR pass needed: no `src/` change, and the one NFR link (NFR-08's docs clause) is criterion 2. No separate Compliance pass: this page *is* where Compliance C1 and C5 land. You may ask for a Compliance look (Orchestrator note dba14732).
- [x] No drift: local main (`6d1a8303`) has no change under `src/`, `docs/`, `test/` or `package.json` since the branch was cut from `3984dafd`.
- [ ] Not met, and not needed for UAT: the full test suite and the skip-registry check at the candidate (criterion 6). The integration batch gate runs them after your answer.
- [ ] You have git and a POSIX shell, and the main checkout at `/home/olger/projects/public/capbook-ai-desk` (the candidate's commit is visible from it). For U7 only: Node 24 or later.

## Test users and data

No test user is needed: capdesk is single-user and the page is read, not run. The only data on the page and in the tests is synthetic: account `ACC-1`, instrument `ETF-WORLD`, quantities 10, 12 and 15. The measurement test builds its book at test time in a temporary folder and removes it afterwards. No real account, holding or person appears anywhere.

## Pass rule

A section passes when every statement listed for it is on the page, is true as far as you know the product, and is clear to you without a translator. These are fails:

- a statement in the list is missing or says something different;
- a statement is untrue to how you use capdesk or your harness;
- a sentence would mislead a reader who puts real holdings in a book, even if it matches the list. Say which line, and why;
- anything on the page reads like a legal claim, or like a recovery procedure (the ticket forbids both);
- anything that looks like real data.

A wording you would like changed is not a fail by itself. Say "accept with notes" and name the line, or answer "hold" if you want it changed before merge.

Write down the scenario and what you saw.

## Scenarios

Run the blocks from the main checkout, in one terminal, in order. They only read: nothing is checked out, built or written. They hold no `#` comments, so zsh takes them too.

```sh
cd /home/olger/projects/public/capbook-ai-desk
C=a4072b0b500beef3f2aba7d22906f109eee7f839
```

### U1 Open the page (criterion 1)

```sh
git show $C:docs/privacy.md | grep -c ''
git show $C:docs/privacy.md | grep '^## '
git show $C:docs/privacy.md | less
```

Expected:

- `51` (lines);
- exactly these four headings, in this order:

  ```
  ## What reaches your model provider
  ## Book history is permanent
  ## Pushing the book
  ## Removing data
  ```

- the page opens with `# Privacy` and one sentence saying the examples use synthetic data only (`ACC-1`, `ETF-WORLD`).

Keep the page open for U2 to U5. You may read it in any viewer; the text is the same.

### U2 "What reaches your model provider" (criterion 2; Compliance C5; NFR-08)

The section must say, in its own words:

- (i) whatever the agent reads during a desk workflow goes to your harness's model provider: context packs, command output, your strategy, policy, positions and the artifacts;
- (ii) capdesk itself makes no network call in M0 and sends no telemetry; later releases call only the price provider and the notifier you configure;
- (iii) read your provider's data terms before you put real holdings in a book.

Your judgement: is (i) true to how you run desk workflows in your harness? Is anything the agent reads missing from the list?

Optional check of (ii), that no network code or push is in `src/` at the candidate:

```sh
git grep -nE 'node:(http|https|net|dgram|tls|dns)|fetch\(|"push"' $C -- src; echo "exit $?"
```

Expected: no matches, then `exit 1` (git grep's exit when nothing is found).

W-3 below is about the second half of (ii).

### U3 "Book history is permanent" (criterion 3; Compliance C1)

The section must say:

- four folders hold files that are stored once and never changed or deleted, with what each holds: `policy/` (every policy version), `positions/` (every positions version), `imports/` (every raw import file), `runs/<run>/proposals/` (every proposal a run made); a correction is a new version, not an edit;
- the ledger (`.capdesk/ledger.jsonl`) is append-only, and each approved write's entry holds your approval text exactly as you gave it, so that text is permanent too;
- a raw import file holds one account's rows in the nine allowed columns, byte for byte, including the account id **as you typed it, which can be a real account number**, and any `isin` or `symbol` text; a column outside the nine is refused and never stored;
- with `git.autocommit` on (the default), every write is also committed, and deleting a stored file by hand does not remove it from git history.

Optional check that the four folders are exactly the ones the code treats as permanent:

```sh
git show $C:src/core/book/writer.ts | sed -n '/^const IMMUTABLE = \[/,/^\];/p'
```

Expected: four lines between `const IMMUTABLE = [` and `];`, starting `/^policy\/`, `/^positions\/`, `/^imports\/` and `/^runs\/[^/]+\/proposals\/`. A test fails if a fifth folder is ever added to the code without the page.

Your judgement: reading this before your first real import, would you understand that a real account number typed once stays in the book for good? Note that other committed files (the strategy, the config, the price files, run manifests once CAP-024 merges) are covered only by the general sentence about git history, not listed by name. Say if you want them named.

### U4 "Pushing the book" (criterion 3)

The section must say: capdesk never pushes; if you push the book, the whole history goes to the git host, with every stored version, every raw import file and the ledger; use a private repository of your own.

Your judgement: is that enough warning for the push you would do yourself?

### U5 "Removing data" (criterion 4; your ruling O-068-1 (a))

The section must say:

- capdesk has no command that removes stored data and does not support removal;
- removing a stored file means rewriting the book's git history outside capdesk, on every clone and every remote;
- the measured cost, on a synthetic book with V1 and then V2 (the head), with one file dropped from every commit and from the working tree. The results are the same whether V1 (case a) or the head (case b) is dropped, and each run exits 2:

  | Run | Codes |
  |---|---|
  | `capdesk doctor` | errors `FILE_MISSING` and `UNCOMMITTED`, both at the dropped path |
  | `capdesk positions import` | error `FILE_MISSING`, warning `OUT_OF_BAND_PENDING` |
  | `capdesk ledger adopt <path>` | error `NOT_ADOPTABLE`: a deletion cannot be adopted |

- in words: a write refuses until the file is back, and the refused import wrote nothing; `ledger adopt` cannot record the deletion; no capdesk command clears the finding;
- the conclusion: removing stored data ends capdesk writes on that book until the file is restored;
- no recovery procedure and no legal advice; whether a data-protection law applies is "a question for a person qualified to answer it".

This is the fact you accepted under O-068-1 (a): removal is possible only outside capdesk, and it stops the book.

Your judgement: is the cost clear? Is anything here a recovery procedure or a legal claim? Then decide W-1 and W-2 below.

### U6 The link from the commands page (criterion 1)

```sh
git show $C:docs/commands.md | sed -n 1,20p | grep -n 'privacy.md'
```

Expected, exactly one line:

```
5:What capdesk sends to your model provider, what it keeps for good and what removing data costs: [Privacy](privacy.md).
```

### U7 Optional: watch the measurement and the page check pass

Only if you want to see the evidence yourself. The UAT Planner did not run this step. The engineer and QE ran each file twice: the measurement test passed 2 of 2 each time (about 0.5 s a case, about 4.4 s for the file), and the page test 5 of 5.

The test rewrites git history **only inside a temporary book it creates**. Before the rewrite it checks that the book is under the system temp folder, is not this repository and is its own git repository, and stops if any check fails. QE confirmed this repository was untouched after its runs.

The engineer's worktree `/tmp/capdesk-cap068` holds the candidate with its packages installed. If it still exists:

```sh
cd /tmp/capdesk-cap068
git rev-parse HEAD
taskset -c 0 timeout 300 npx vitest run test/docs/privacy.test.ts
taskset -c 0 timeout 300 npx vitest run test/cli/cap068-removal.test.ts
git status --short
cd /home/olger/projects/public/capbook-ai-desk
```

Expected: `a4072b0b500beef3f2aba7d22906f109eee7f839`; then `Tests  5 passed (5)`; then `Tests  2 passed (2)`; then no output from `git status --short`. On macOS there is no `taskset`; leave it out. Do not run the full suite here: the integration batch runs it under the suite lock.

If `/tmp/capdesk-cap068` is gone, skip U7. The gate runs both files at the candidate before merge.

## Wording choices for you (W-1 to W-3)

Each is a choice, not a defect. QE found the page correct as written. Answer each "keep" or "change to …". A change goes back to the engineer as a small docs edit and a QE delta check before merge.

- **W-1 (QE gap G-068-QE-4), page line 34:** "That rewrite also leaves git's own backup refs and reflog entries, which have to be cleared as well." This is true of `git filter-branch`, the tool the test used. It depends on the tool: `git filter-repo`, for example, keeps no backup refs. No test covers this sentence (the plan dropped it on purpose). Keep it, or soften it to something like "Depending on the tool, that rewrite can also leave …".
- **W-2, page line 49:** "Reads still run and report the same finding: `capdesk positions diff` gives the error `FILE_MISSING` and the warning `OUT_OF_BAND_PENDING`." The measured `positions diff` **exits 2 with an error**, so in practice that read fails too. Whether other reads (for example `compute`, `policy show`) work after a removal was not measured: `UNKNOWN - verify`. A reader may take "reads still run" to mean reads keep working. Keep it, or change it to something like "Reads that need the removed file fail with the same finding, for example `capdesk positions diff` …".
- **W-3, page line 9:** "Later releases call only the price provider and the notifier you configure." This is a promise about future releases, taken from NFR-08. Once CAP-068 is Done, any ticket that adds a network call must update the page (the ticket's Deadline section makes this a Tech Lead check). Confirm you want the page to make that promise.

## Criteria coverage

- 1 (page and headings, link): U1, U6; test-checked.
- 2 (model provider): U2; the words `model provider` and `telemetry` test-checked, the statements reviewed by QE and by you.
- 3 (permanence, push): U3, U4; the four folders test-checked against the code; the other statements reviewed by QE and by you.
- 4 (removal cost): U5 for the page half; the measurement on test evidence (U7 optional). All 8 measured cells, 4 runs in each of 2 cases, equal the prediction.
- 5 (synthetic only): U1 to U5 by reading. QE scanned for long digit runs, IBAN-like strings and `@` and found none. No test.
- 6 (no regression): partial. Lint, typecheck, build and the 11 docs-reading test files are green. The full suite and skip registry wait for the gate (Before merge).

## Known limitations and out of scope (read before you answer)

None is a CAP-068 fail. Each has an owner and a place where it is closed.

- **L1. Only a positions file was removed in the measurement.** The page's conclusion ("removing stored data ends capdesk writes") speaks of any stored file. Removing a policy version, a raw import file or a run proposal was not measured. By code reading, the same pre-write check covers every file the ledger lists, so the same refusal is expected, but that is `UNKNOWN - verify`.
- **L2. macOS.** The rewrite step was run only on Linux. Hosted CI runs the test on macOS too, before Done.
- **L3. QE LOW gaps, all in the tests, none wrong today:** G-068-QE-1, the test does not assert directly that V2 is the head before dropping it (it is caught indirectly by case b's diff field); G-068-QE-2, the page test's section cutter ignores code fences, which can only cause a false failure, not a false pass, for this page; G-068-QE-3, the page test checks that each code is on the page, not which case it belongs to. That is enough while both cases give the same codes.
- **L4. Two hints say "restore it from git".** `doctor`'s `FILE_MISSING` hint (`src/core/book/scan.ts:55`) and the write refusal hint (`src/core/book/writer.ts:287`) tell the user to restore the file from git. After a rewrite that dropped the file from every commit, git history no longer has it; only a backup ref, the reflog or another clone does. The page does not quote either hint and gives no procedure, as the ticket requires. Changing the hints is a design question and a candidate follow-up ticket (QE note 037456fa), not CAP-068. Say if you want it raised.
- **L5. No removal command, no recovery procedure, no legal answer.** All three are out of scope by the ticket: a purge command would need a design, which you declined under O-068-1 (a); whether a data-protection law applies is a question for a named human.
- **L6. Who can read the page.** `docs/` is not in the npm package, so until the FEAT-036 README (M7) links it, the page reaches a reader only through the repository. That is enough for M0, whose reader is you (gap G4).
- **L7. Sections that do not exist yet.** File modes (Compliance C4) are CAP-069, which adds its own section if the Architect picks a docs answer. The "file name and path you pass to an import" statement (Compliance CC-017-1) applies only if CAP-029 stores it; CAP-029 is in Backlog.
- **L8. Keeping the page true.** Once CAP-068 is Done, a ticket that adds a permanent folder to the code or a network call must update the page. The folder case is enforced by a test; the network case is a Tech Lead plan check only.
- **L9. Compliance.** No separate Compliance pass. This page is where Compliance C1 and C5 land, and you are the reader the Compliance gap named. You may ask for a Compliance look.
- **L10. Formatting.** `docs/commands.md` fails the formatter check on main too (its flags table). The one added line is not the cause; the file was left alone to keep the change to one line.

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator takes CAP-068 to an integration batch only when all of these hold:

1. **Your answer** is accept or accept with notes, with W-1 to W-3 each answered. A "change" on any W sends a docs edit to the engineer and a delta check to QE first.
2. **No E-lines to sign.** No existing test was edited.
3. **Gate:** the full suite runs in the integration batch, green, 0 skipped, skip registry clean (criterion 6). One full run at a time, under the suite lock.
4. **CAP-086 merge order (Tech Lead plan):** if CAP-086 merges first, `test/cli/cap068-removal.test.ts` runs again on the merged head, and the page follows the measured values. By code reading, CAP-086 does not change the hint texts, the permanent-folder list or the positions deletion refusal, but the re-run is the check. If a value moved, the page changes, and you would see that change before merge.
5. **Base drift:** none on 2026-12-13 (local main `6d1a8303`). Batch 46 (CAP-024, CAP-039, CAP-140) does not change the permanent-folder list, the hints or the network code (code read). At merge time: `UNKNOWN - verify`.
6. **Hosted CI** is green on the pushed main, Linux and macOS, before CAP-068 moves to Done. Then the branch is deleted (your standing rule).

## Exit criteria

- U1 to U6 each pass, or you accept a named difference in your notes. U7 is optional.
- W-1 to W-3 each answered "keep" or "change to …".
- You have read L1 to L10 and the before-merge list.
- Your answer is recorded with your name and the date.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions above. On "hold", CAP-068 stays In UAT and the scenario or W you name goes back to the role that owns it.

## Rollback

- UAT: U1 to U6 only read from git; they write nothing. U7 writes only a temporary book that the test removes itself; afterwards `git status --short` in the worktree shows no change. There is nothing to undo.
- If you hold or reject, the candidate stays unmerged on its branch, CAP-068 stays In UAT, and the Orchestrator routes the fix. Nothing needs reverting.
- After a merge to local main, a rollback is a revert of the CAP-068 merge commit. It removes a docs page, one link line and three test files. No book and no `src/` behaviour is touched. The M0 release would then be blocked again on CAP-068.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 the page has the four headings, in order
- [ ] U2 the model-provider statements (i) to (iii) are true and complete for how you use your harness
- [ ] U3 the permanence statements are true; you understand a typed account number is permanent
- [ ] U4 the push warning is enough
- [ ] U5 the removal cost is clear, measured, with no recovery procedure and no legal claim
- [ ] U6 `docs/commands.md` links the page at line 5
- [ ] U7 (optional) both test files pass
- [ ] W-1 backup refs and reflog wording: keep / change
- [ ] W-2 "Reads still run" wording: keep / change
- [ ] W-3 the promise about later network calls: keep / change
- [ ] Limitations L1 to L10 read and accepted, including L1 (only a positions file measured) and L4 (the "restore it from git" hints)
- [ ] Before-merge conditions understood (gate, CAP-086 re-run, drift, hosted CI on Linux and macOS)

Acceptance question:

"Olger, do you accept CAP-068 (the privacy page `docs/privacy.md` and its link from `docs/commands.md`) at candidate a4072b0b500beef3f2aba7d22906f109eee7f839 on grugops/ticket-to-pr-CAP-068, on the evidence of scenarios U1 to U6 (and U7 if you ran it), with limitations L1 to L10? Answer accept, accept with notes, or hold (name the scenario), with W-1, W-2 and W-3 each answered keep or change, and your name and the date."

| Field | Value |
|---|---|
| Answer | accept (verbatim: "CAP-068 accept – Olger; W-1 keep, W-2 change, W-3 keep") |
| Name | Olger Oeselg |
| Date | 2026-12-13 |
| W-1 / W-2 / W-3 | keep / change / keep |
| Notes | Recorded by the Orchestrator from chat. W-2 edit routed (cap068-dev2), then QE delta; merges in the next batch. |
