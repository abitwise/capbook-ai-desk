---
id: 20261219T000114Z-architect-design-decision-0f8c6f14
kind: decision
by: architect-design
at: 2026-12-19T00:01:14.039Z
verified_by: 
confidence: high
refs:
  - CAP-040
  - CAP-041
  - CAP-110
  - CAP-169
  - ADR-0036
  - ADR-0005
  - 650d0a12
  - 9c40f68b
  - dc3fe9b6
  - 182aa503
supersedes: 
seal: sha256:40edcf4cf3d95a4f9a94fa31c79cfc568847c6e98a6e36b9da76fe3df5b22347
---

**F3 is a real fault, and CAP-040 already holds the fix.** Ruling 650d0a12 (context `arch-followups`) stands and needs no change. I checked it again at 182aa503. CAP-041 does not change. The rest of CAP-040 fits the code, with one gap for the owner (OQ-040-1) and one open behaviour that I rule on below (a second harness).

| Point | Answer | Owner needed |
|---|---|---|
| F3 | Fault, not reachable by a shipped command today. Built in CAP-040: its scope table and criteria 3 to 7 | no |
| `adapter generate` with another harness than the record names | The new harness replaces the old one | only for the new criterion 8 |
| Antigravity's permission rules (criterion 1) | No ticket finds out what they look like | **OQ-040-1** |

## 1. F3
**Why a fault.** ADR-0036 decision 5 keeps owner text outside the markers "whatever the file's hash". The built code deletes it.

**Measured at 182aa503,** through `installAdapter` with a made-up second file set that has no `CLAUDE.md`: a `CLAUDE.md` with owner text was deleted, result ok. Also different from the ticket's table today: a changed file with only the section, and a changed file with no marker line, are both refused.

**The ticket's table can be built as written.** I built it in a scratch copy of 182aa503 and ran criteria 3 to 7 except 6(f), the ledgered path, which uses a check that exists today, and the `prices set` line of criterion 3. All gave the result the ticket asks for, both faults and mode 0600 included. Of three existing test files run there (`adapter-crash`, `adapter-install`, `adapter-generate`), 74 of 75 tests passed. The other one needs a git repository, which the copy is not.

**Build spec for the plan:**
- `Install.clear` in `writer.ts` changes from a list of paths to a `ChangeSet`: null deletes, bytes are the cut file. `applyInstall` writes it before the record, with the mode kept. Today a marker file is only ever written after the record, so without this change the cut comes too late for criterion 7(b).
- In `plan` (`adapter.ts`), a listed marker file that is not generated gets its own branch, before the "changed" check.
- `installAdapter` builds `written` and `removed` from `clear` and then `files`, so that a rewritten file still counts as written.
- The check for "nothing differs" must also look at `clear`.
- **Do not reuse the line splice in `merge` for the cut.** When the end line is the last line and has no line break, the splice also drops the line break before the section, which is the owner's. Cut from the start of the begin line to the end of the end line. A marker line is what `merge` takes as one: the whole line, ended by LF, CRLF or the end of the file. Add this case, and CRLF markers, to the tests.

## 2. Another harness in the same book
ADR-0036 decision 5 leaves this to CAP-040, so no accepted text changes.

**Ruling: replace.** The record names one harness, the last one generated. The old harness's files follow the rules that exist: unchanged ones are removed, a changed one is a conflict and nothing is written, and the marker files follow the table. To go back, run the command with the first harness again.

**Why not both at once.** `AGENTS.md` has one adapter section, and its capability statement is about one harness. The record's `harness` key holds one value (decision 7). Both would need an ADR change, and no M0 ticket asks for it: CAP-043 makes a new book for each run.

**Measured on the scratch build:** switching and switching back both exit ok with the owner text kept. A changed `.claude/settings.json` refuses the switch and leaves `CLAUDE.md` as it was. No extra code was needed beyond section 1. Limit: empty folders such as `.claude/agents` stay behind; `doctor` does not report them.

**Draft criterion 8** (for the owner, through BA/PM): "**Given** a book generated for `claude-code` with no listed file changed, **when** `adapter generate --harness antigravity` runs, **then** it exits 0, `data.removed` holds every listed path that the new set lacks, except a marker file that keeps owner text, and the record's `harness` is `antigravity`. **And** with `.claude/settings.json` changed, it exits 2 with one `ADAPTER_FILE_CONFLICT` naming it, and the book is unchanged."

**Draft pointer for the ADR-0036 Status, not applied:** "Pointer (Architect/Design, task cap040-arch; CAP-040). Decision 5 left a re-run with a different `--harness` to CAP-040. The new harness replaces the old one under the same file rules; a book holds one harness at a time. No decision changes."

## 3. What the ticket gets wrong or leaves out
1. **The permission rules have no source.** Criterion 1 wants them on stdout, and the ticket waits for CAP-110 to verify Antigravity. But CAP-110 lists "Ask-rules and permission-rule syntax" as out of scope. After CAP-110, nobody can write that part.
   - **OQ-040-1 (owner). Where do we find out?**
     - **A. Add one check to CAP-110 (recommended):** where Antigravity keeps user-level permission rules, and one rule that asks before a `capdesk` command holding `--approval`. The owner has to sign in for that session anyway. No ADR changes.
     - **B. Drop the rules from CAP-040.** Criterion 1 loses its last part, and ADR-0005 rule 5 ("the generator prints them") needs an amendment. Antigravity then gets no prompt before a gated command; the core's approval check still holds.
2. **The output has no place for the rules yet.** `data` is `{harness, written, removed}`. Add a key only for a harness that has such rules, so the Claude Code tests keep their exact result. Print them in text mode too, and on a run that changes nothing.
3. **"Not yet known whether the Antigravity set leaves out `CLAUDE.md`" (Test notes).** ADR-0005 rule 5 lists no `CLAUDE.md` for Antigravity. So expect F3 to be reachable as soon as `antigravity` is accepted, and treat the marker rule as required.
4. **Files the scope does not name:**
   - `command.ts` always calls the Claude Code generator and must choose by harness.
   - The skill rewrite, front matter and role pointer are private to `claude-code.ts`. Share them instead of copying them.
   - `docs/commands.md`: the "not built yet" sentence, the order of the write, and the `HARNESS_UNAVAILABLE` row. That code stays registered (decision 6), but no command will give it.
5. **One older test must change:** "17: antigravity is HARNESS_UNAVAILABLE" in `test/cli/adapter-generate.test.ts`. It needs an approved E-line. The import-rule test in `claude-code-qe.test.ts` does not cover `antigravity.ts`; a new test can.
6. **If CAP-110 shows that Antigravity loads a parent's `GEMINI.md`:** `MARKER_FILES` in `adapter.ts` is used both for the parent-folder warning and for the files the owner may write in. Split it before adding a name, or `GEMINI.md` also becomes a file capdesk merges into. The warning list is ADR-0005 rule 2, so that change comes back to me.
7. **Board note G2 is still open in the code:** a kit with no `roles/desk-lead.md` is accepted. The ticket leaves it to the Tech Lead.

Size M still looks right. CAP-169 changes the same clear step, so the second of the two to land rebases.

## Next
- **Orchestrator:** ask the owner OQ-040-1, best before the CAP-110 session, and criterion 8.
- **BA/PM:** after the answers, criterion 8, and items 1 to 5 in the ticket. The Readiness line "Not covered yet" is answered by section 2.
- **CAP-040 stays in Backlog.** It waits for CAP-110, and for CAP-041, which is not on local `main` yet.

Not checked: macOS, a real kill at the cut, the real Antigravity file set, the full suite, any heavy file. No code, ADR, ticket or board file changed. Nothing committed.
