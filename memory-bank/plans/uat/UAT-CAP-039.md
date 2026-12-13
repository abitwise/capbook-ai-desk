# UAT-CAP-039: Claude Code adapter files, owner acceptance pack

- Ticket: CAP-039 (memory-bank/plans/tickets/CAP-039.md), 11 criteria, In UAT.
- Candidate: `1e36a42598b01719733d8543ae37dc912cd554e6` on `grugops/qe-CAP-039`. It holds the product commit `9beae704903a3386a6013f2e16888ea6af598f9c` on `grugops/ticket-to-pr-CAP-039` and adds one QE test file and nothing else. Every file you read in this pack comes from `9beae704`.
- Accepting human: the owner, Olger Oeselg. Nobody else can sign this pack, and no agent signs it.
- Written by the UAT Planner on 2026-12-13 (task `cap039-uat`, context `cap-039`). The pack notes carry the ref `UAT-CAP-039`.
- Rehearsal: the read-only commands in U1 to U6 were run once by the UAT Planner on 2026-12-13 under `sh` (dash) on Linux, and every expected line below was seen. The rehearsal ran no test, no build and no `capdesk` command. It is not a sign-off.
- Time for you: about 20 minutes. There is nothing to build or install. You read 16 short generated files and compare them with what you want.

## Goal

When capdesk sets up a book for Claude Code, it writes a small set of files into the book. These files make Claude Code take on the desk roles and stop to ask you before any command that carries your approval. CAP-039 is the part that decides what those files say. It is pure: it takes the kit and gives back file names and their text. It writes nothing anywhere.

You are judging whether these files say the right thing:

- `AGENTS.md`: tells the main Claude Code conversation that it is the Desk Lead, and tells the role agents that they are not. It also states what Claude Code can do (spawn role agents, run headless).
- `CLAUDE.md`: one line that makes Claude Code read `AGENTS.md`.
- `.claude/settings.json`: one rule that makes Claude Code ask you before it runs any `capdesk` command carrying `--approval` or `--approval-file`.
- `.claude/agents/capdesk-<role>.md`: one short file per role. Each holds the role's one-line job and tells the agent to read its full role file in the kit copy.
- `.capdesk/kit/…`: an exact copy of the kit (charter, five roles, the passive-core preset).

What CAP-039 does not do yet: no command writes these files into a book. That is CAP-041 (`adapter generate`). So today you read the files as text in the golden file, and nobody has loaded them into Claude Code. See "Known limitations".

## Entry criteria (all met on 2026-12-13 unless marked)

- [x] Engineer: 6 files on `9beae704`, exactly the Tech Lead plan's list. Single-file runs pass: 52/52 (role reader) and 47/47 (Claude Code output). The five guard files pass. Typecheck and lint are clean. Notes d493d11e, 9e74caa3, e83cbec4.
- [x] QE/E2E PASS against criteria 1 to 11, with 38 more tests on `1e36a425`: note 2ca85bff. The engineer's three departures from the plan were accepted. Gaps G1 to G6 are INFO only: claim 6ca38025.
- [x] Security/NFR PASS_WITH_RISKS at ASVS L1, with no required fix: notes a1f8d461 and ad8cd6fe. Risks R1 to R4 are accepted, each with a named owner.
- [x] No existing test is edited, so there is no test edit for you to sign (Tech Lead re-plan a380311f).
- [x] No compliance hand-off: no regime is configured, and the generator handles kit text only.
- [ ] Not met, and not needed for UAT: the full gate run (whole suite with coverage). It runs twice in the integration batch, after your answer. See "Before merge".
- [ ] You have git and a POSIX shell, and a checkout of capbook-ai-desk that holds commit `9beae704`. Write your shell down in the sign-off (`ps -p $$ -o comm=`).

## Test users and data

No test user is needed. You read files as the owner.

The only data is the repository's own kit at `9beae704` (charter, five role files, the passive-core preset). It holds no real account, holding or person. The scratch folder `~/capdesk-uat-039` holds one copy of the golden file and two temporary files.

## Pass rule

A step passes when you see every listed result. These are fails:

- a line missing, added or different from the one listed;
- a count that differs;
- any `DIFF` line in U6;
- text that says something you do not want the desk to be told, even if it matches the list. Say which line, and why.

Write down the step and what you saw.

## Scenarios

Run the blocks in one terminal, in order. Paste them as they are. They hold no `#` comments, so zsh takes them too.

### U1 Setup and the list of generated files (criteria 1, 4, 10)

```sh
U=~/capdesk-uat-039
mkdir -p "$U"
cd <your capbook-ai-desk checkout>
C=9beae704903a3386a6013f2e16888ea6af598f9c
git show "$C:test/golden/adapters/claude-code.golden.txt" > "$U/golden.txt"
rec() { awk -v h="=== $1 ===" '/^=== .* ===$/ { on = ($0 == h); next } on' "$U/golden.txt"; }
wc -c < "$U/golden.txt"
grep -c '^=== ' "$U/golden.txt"
grep '^=== ' "$U/golden.txt"
```

Expected:

- `34870` (bytes) and `16` (files).
- The 16 file names, in this order:
  - `.capdesk/kit/charter.md`
  - `.capdesk/kit/presets/passive-core/policy.yaml`
  - `.capdesk/kit/presets/passive-core/strategy.md`
  - `.capdesk/kit/roles/bookkeeper.md`, `compliance-checker.md`, `desk-lead.md`, `portfolio-analyst.md`, `strategist.md` (each on its own line)
  - `.claude/agents/capdesk-bookkeeper.md`, `capdesk-compliance-checker.md`, `capdesk-desk-lead.md`, `capdesk-portfolio-analyst.md`, `capdesk-strategist.md` (each on its own line)
  - `.claude/settings.json`
  - `AGENTS.md`
  - `CLAUDE.md`
- There is no `.claude/skills/…` file. That is correct: the kit has no workflows yet, so there is no skill to write (CAP-036 to CAP-038 add them and regenerate this file).

`rec <name>` prints one file from the golden file. You use it below.

Then check that the kit copy holds no file Claude Code would load as instructions, and that there is no separate capability file:

```sh
grep '^=== \.capdesk/' "$U/golden.txt" | grep -cE '/(CLAUDE|AGENTS|GEMINI)\.md ===|/\.claude/|/\.agents/'
grep -c '^=== .*capabilit' "$U/golden.txt"
```

Expected: `0` and `0`.

### U2 What the main conversation is told: `AGENTS.md` (criteria 5, 10, 11)

```sh
rec AGENTS.md
rec AGENTS.md | grep -c '<!--'
rec AGENTS.md | grep -c 'capdesk:'
```

Expected, exactly these 13 lines:

```
<!-- capdesk:begin adapter -->
## Capbook AI Desk

This directory is a Capbook AI Desk book.

A capdesk subagent follows its own role file, and only the main conversation acts as the Desk Lead.

If you are the main conversation, you are the Desk Lead. Before anything else, read the file `.capdesk/kit/roles/desk-lead.md` in full and take on that role.

## Capability statement

- Can spawn subagents: yes
- Can run headless: yes
<!-- capdesk:end adapter -->
```

Then `2` and `2`: the only hidden comments are the two marker lines, and the word `capdesk:` appears only in them. Claude Code hides HTML comments, so the agent never sees the markers. They are there so CAP-041 can find and replace this section later without touching your own text.

Judge: does the text say what you want? The role agents must read the "subagent" sentence first and not act as the Desk Lead. The capability statement lists only the two things CAP-002 checked on Claude Code. "Can limit tools per role" and "Has a web tool" are left out on purpose (not checked, and nothing reads them in M0).

### U3 `CLAUDE.md` (scope)

```sh
rec CLAUDE.md
```

Expected: one line, `@AGENTS.md`. Claude Code reads `CLAUDE.md`, and this line makes it read `AGENTS.md`.

### U4 When Claude Code must ask you first: `.claude/settings.json` (criterion 3)

```sh
rec .claude/settings.json
```

Expected, exactly:

```
{
  "permissions": {
    "ask": [
      "Bash(capdesk *--approval*)"
    ]
  }
}
```

What the rule means in plain words: Claude Code must stop and ask you before it runs any `capdesk` command line that contains `--approval` somewhere after `capdesk`. There is no "allow" and no "deny" rule.

Why that is the right line: in M0, the core refuses every write that needs your approval unless the command carries `--approval` or `--approval-file` (ADR-0012). So every approved write passes this rule. The Desk Lead role file writes each of those commands with `--approval-file '<approval>'`.

The unit test (engineer, 47/47) judged the rule against these lines, under the rule meaning Claude Code documents:

| Asks you first (each tested with `--approval <text>` and with `'--approval-file=<path>'`) | Does not ask |
|---|---|
| `capdesk policy set …` | `capdesk positions import … --dry-run` |
| `capdesk instruments set …` | `capdesk positions add … --dry-run` |
| `capdesk positions import …` | `capdesk prices set …` |
| `capdesk positions add …` | `capdesk run start --workflow status --dispatch spawn` |
| `capdesk artifact submit --kind strategy …` | `capdesk context …` |
| `capdesk artifact submit --kind strategy-digest …` | `capdesk doctor` |
| `capdesk artifact submit --kind profile …` | `capdesk artifact submit --kind status-pack …` |
| `capdesk ledger adopt …` | `capdesk artifact submit --kind compliance-verdict …` |
| also `capdesk --book <b> policy set … --approval <text>` and `FOO=1 capdesk ledger adopt <path> --approval <text>` | |

Judge: is this the set of commands you want to be asked about, and is it fine that dry runs, price updates, the status run and status-pack submits go through without a prompt? This is a reading of the vendor docs and a unit test. Nobody has yet seen Claude Code itself ask. That check is the CAP-043 preflight (see limitations L1).

### U5 The five role agents (criterion 7)

```sh
grep -c '^=== \.claude/agents/' "$U/golden.txt"
for r in bookkeeper compliance-checker desk-lead portfolio-analyst strategist; do git show "$C:kit/roles/$r.md" | grep '^job:'; rec ".claude/agents/capdesk-$r.md" | grep '^"description":'; done
rec .claude/agents/capdesk-portfolio-analyst.md
```

Expected:

- `5`.
- Five pairs. In each pair the two texts after the colon are the same:

```
job: "Keeps positions true and complete."
"description": "Keeps positions true and complete."
job: "Independent gate: no broken rule, missing check or untraceable number reaches the owner."
"description": "Independent gate: no broken rule, missing check or untraceable number reaches the owner."
job: "Routes each request or trigger to the right workflow, sequences the roles, holds the gates, and reports back."
"description": "Routes each request or trigger to the right workflow, sequences the roles, holds the gates, and reports back."
job: "Says where the portfolio stands and what changed, and reviews how past decisions turned out."
"description": "Says where the portfolio stands and what changed, and reviews how past decisions turned out."
job: "Keeps the written strategy and the machine policy true to what the owner wants, and turns experience into lessons."
"description": "Keeps the written strategy and the machine policy true to what the owner wants, and turns experience into lessons."
```

- One agent file in full:

```
---
"name": "capdesk-portfolio-analyst"
"description": "Says where the portfolio stands and what changed, and reviews how past decisions turned out."
---

You are the capdesk portfolio-analyst role. Before anything else, read the file `.capdesk/kit/roles/portfolio-analyst.md` in full and take on that role. Follow its procedure, its bar and its stop conditions exactly.
```

Judge: each agent holds only a pointer to its own role file, not a copy of the role. So the role agent and the role-load mode read the same text, and an edit to a role changes one place. There is no tool limit and no model choice in the agent files (cut from M0, ADR-0031 decision 2). Note the double quotes around `"name"` and `"description"`: see limitation L2.

### U6 The kit copy is exact (scope, criterion 1)

```sh
for f in $(git ls-tree -r --name-only "$C" -- kit); do git show "$C:$f" > "$U/a"; rec ".capdesk/$f" > "$U/b"; if cmp -s "$U/a" "$U/b"; then echo "same $f"; else echo "DIFF $f"; fi; done
```

Expected, 8 lines and no `DIFF`:

```
same kit/charter.md
same kit/presets/passive-core/policy.yaml
same kit/presets/passive-core/strategy.md
same kit/roles/bookkeeper.md
same kit/roles/compliance-checker.md
same kit/roles/desk-lead.md
same kit/roles/portfolio-analyst.md
same kit/roles/strategist.md
```

### On engineer and QE test evidence only (not re-run in this pack)

- Criterion 1, same output on every run: the golden test, and QE's test that a shuffled input gives the same bytes and leaves the input unchanged. The full NFR-01 matrix (time zones, locales, CI Node versions) belongs to CAP-041's command.
- Criterion 2, no stray harness file in this repository: a repository scan. The test exempts `kit/workflows/` and the factory's own non-capdesk files under the root `.claude/` and `.agents/`. The criterion text does not say so yet (open wording item for BA/PM).
- Criteria 6 and 8, a broken kit is refused whole: a missing key, an extra key, a bad value or a closing `---` with no final newline gives no files at all, and the refusal names the role file and the key. The generator agrees with the CAP-034 checker on all 33 of its cases, and is stricter on a few odd forms.
- Criterion 9, a workflow skill becomes `.claude/skills/capdesk-<w>/SKILL.md`: on a test kit, because the real kit has no workflows yet.

If you want to see those tests pass yourself, this optional step runs the three CAP-039 test files one at a time on one core. The UAT Planner did not run it (no test runs in this task), so the counts are the engineer's and QE's: 52, 47 and 38 passed. It needs `npm ci` in a checkout of `1e36a425`.

```sh
taskset -c 0 timeout 300 npx vitest run test/core/adapters/role-reader.test.ts
taskset -c 0 timeout 300 npx vitest run test/core/adapters/claude-code.test.ts
taskset -c 0 timeout 300 npx vitest run test/core/adapters/claude-code-qe.test.ts
```

## Known limitations (read before you answer)

These are known and accepted. None is a CAP-039 fail. Each has an owner and a place where it is closed.

- **L1. Nobody has loaded these files into Claude Code yet.** The ask-rule's effect is read from the vendor docs (Claude Code 2.1.346) and a unit test. The live check is the CAP-043 preflight, run with you at the keyboard: H1 an approved apply is not run without asking, H2 a dry run runs, H3 the quoted form and a `FOO=1` prefix are not run, H4 no settings warning, plus one interactive prompt check. Security/NFR asks to add a compound line such as `cd <book> && capdesk policy set … '--approval-file=<path>'` to H3 (R3), and to note whether a "don't ask again" answer stops the next prompt. If H1 or H3 fails, ADR-0031 decision 3 is amended and this golden file is regenerated. These additions are not yet on the CAP-043 ticket: the Orchestrator has queued them for BA/PM.
- **L2. Double-quoted keys in the agent files (QE G4).** The YAML writer puts `"name":` and `"description":` in quotes. YAML reads them the same as plain keys, but CAP-002 only saw plain keys work on Claude Code. Proposed check H5 in the CAP-043 preflight: each `capdesk-<role>` agent is listed and can be spawned. If it fails, ADR-0031 decision 2 is amended to plain keys and the golden file is regenerated. Not yet on CAP-043 (queued for BA/PM).
- **L3. The ask-rule is a speed bump, not a lock (R1, owner architect-design).** It does not catch `npx capdesk`, a path to the binary, `sh -c '…'`, a flag the shell assembles, or an agent with full permissions editing `.claude/settings.json`. Your real control stays the core's approval check, the ledger record, the hash chain and git. Whether `doctor` reports an edited settings file is open until CAP-041.
- **L4. Headless runs cannot do an approved write (vendor docs).** Under `claude -p` or the `dontAsk` mode, a command that matches the rule is refused instead of asked. That fails closed, but it means an approved write needs a session where you can answer the prompt.
- **L5. Kit paths are not checked by the generator (R2 / QE G3, LOW, owner tech-lead).** A kit file named with `../` would give an output path with `../`. Today the kit is this repository's own, so nothing like that exists. Condition on CAP-041: every generated path goes through the book writer's path check, with a test for a `../` kit name.
- **L6. Role agents get every tool the main conversation has (R4, owner architect-design).** No new exposure, and the ask-rule applies to their commands too (live effect: L1).
- **L7. Accepted over-ask.** A dry-run or ungated line whose file name contains `--approval` also asks. The core then refuses the approval flag.
- **L8. The role's job is the agent's description.** Claude Code may use it to spawn a role agent on its own. If CAP-043 sees unprompted spawns, the first remedy is a fixed suffix (ADR-0031 residual).
- **L9. Minor reader gaps (QE G1, G2, G5, G6, INFO).** A refusal can name the wrong key when the key is quoted. A kit with no Desk Lead role is not refused (for CAP-041). Whitespace variants and a huge budget number are accepted. None affects the real kit.
- **L10. Not run yet: the full gate and coverage.** They run twice in the integration batch, after your answer.

Out of scope (other tickets): writing to a book, `adapter generate`, `install.json` and merging into an existing `.claude/settings.json` or `AGENTS.md` (CAP-041); Antigravity (CAP-040); the Desk Lead wording that reads the capability statement (CAP-042); workflow skills (CAP-036 to CAP-038); tool limits, model tiers and the two unwritten capability lines.

## Before merge (not part of the UAT answer)

Your acceptance is not a merge. The Orchestrator takes CAP-039 to an integration batch only when all of these hold:

1. **Your answer** is accept or accept with notes.
2. **Gate:** the full suite with coverage runs twice in the integration batch, green both times, 0 skipped. It runs under the suite lock, one full run at a time.
3. **CAP-136 merge order (Orchestrator note 1606978b):** whichever of CAP-136 and CAP-039 merges second adds the other's layout names to the CAP-136 test. CAP-136 is in Ready and not built, so if CAP-039 merges first it carries nothing, and CAP-136's engineer adds the Claude Code file set names later. If CAP-136 merges first, CAP-039's engineer adds those names to the CAP-136 test before merge. That is a code change after this UAT, so QE checks it as a delta before the batch.
4. **Base drift:** the ticket branch was cut from `f891394a`. Local main at `60aa1abb` (2026-12-13) has no change under `src/`, `test/`, `kit/` or `package.json` since then. At merge time: `UNKNOWN - verify`. A later kit change (for example CAP-036 to CAP-038 or CAP-042) means the golden file is regenerated and re-checked.
5. **Hosted CI** is green on the pushed main before CAP-039 moves to Done, and then the two CAP-039 branches are deleted (your standing rule).

No test edit needs your name for this ticket.

## Exit criteria

- U1 to U6 each pass, or you accept a named difference in your notes.
- You have read L1 to L10 and the out-of-scope list.
- Your answer is recorded with your name, the date and your shell.

On "accept" or "accept with notes", the Orchestrator records it and starts the merge conditions above. On "hold", CAP-039 stays In UAT and the step you name goes back to the role that owns it.

## Rollback

UAT: the pack only reads. Remove the scratch folder with `rm -rf ~/capdesk-uat-039`. No branch, ticket, board or book is touched.

Product: CAP-039 adds 6 new files and nothing calls them yet. If it is merged and later found wrong, reverting the merge commit removes it. No book holds these files until CAP-041 ships, so no book needs repair.

## Sign-off checklist (for the owner, Olger Oeselg)

- [ ] U1 file list: 34870 bytes, 16 files, no skill file, no instruction file under `.capdesk/`, no capability file
- [ ] U2 `AGENTS.md` text is what the desk should be told
- [ ] U3 `CLAUDE.md` is `@AGENTS.md`
- [ ] U4 the ask-rule, and the list of what asks and what does not, is what you want
- [ ] U5 five pointer agents, each description equal to the role's job
- [ ] U6 the kit copy is exact
- [ ] Limitations L1 to L10 read and accepted, including that the live Claude Code check waits for CAP-043
- [ ] Before-merge conditions understood (gate twice, CAP-136 order, drift, hosted CI)

Acceptance question:

"Olger, do you accept CAP-039 (adapter generator core and Claude Code adapter) at candidate 1e36a42598b01719733d8543ae37dc912cd554e6 on grugops/qe-CAP-039 (product commit 9beae704903a3386a6013f2e16888ea6af598f9c on grugops/ticket-to-pr-CAP-039), on the evidence of scenarios U1 to U6, with limitations L1 to L10 (live Claude Code checks deferred to the CAP-043 preflight H1 to H5)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell."

| Field | Value |
|---|---|
| Answer | accept (verbatim: "CAP-039 accept – Olger") |
| Name | Olger Oeselg |
| Date | 2026-12-13 |
| Shell | not stated |
| Notes | Recorded by the Orchestrator from chat (owner-decisions ce8b5296). Joins integration batch 46 with CAP-140. |
