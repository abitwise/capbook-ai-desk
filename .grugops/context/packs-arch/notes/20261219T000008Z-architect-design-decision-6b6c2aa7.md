---
id: 20261219T000008Z-architect-design-decision-6b6c2aa7
kind: decision
by: architect-design
at: 2026-12-19T00:00:08.644Z
verified_by: 
confidence: high
refs:
  - CAP-028
  - CAP-027
  - S166-3
  - ADR-0032
  - ADR-0006
  - ADR-0012
  - ADR-0013
  - FR-05
  - NFR-14
  - 859a919f
  - 50d4e73f
  - d264533f
  - d03710cb
supersedes: 
seal: sha256:0cbb3b06e6cdfe9677a06781c6a09d880fb5c1ad26491896199f7c833958619d
---

Architect/Design, task packs-arch (routing 859a919f), 2026-12-18. Read at local `main` 83d6b336. Only ADR-0032 is edited. Nothing is committed.

## Result

1. **Current digest and profile: a rule follows from the design and the ADRs.** The current one is the last one stored. No accepted text changes, and I see no owner question. No single document says it in one sentence, so a draft for the record is below.
2. **S166-3 is in ADR-0032 decision 6**, marked owner-signed.
3. **The S166-3 ticket needs 4 more test edits than note 50d4e73f lists.** I measured it: 8 tests in 5 files fail, not 4 in 1.

## 1. Which stored digest and profile are current (CAP-028, CAP-027)

**Rule.** For each of the kinds `strategy-digest` and `profile`, the current artifact is the one that the newest ledger entry storing that kind wrote. These do not affect the choice: the date and number in the file name, the pack's as-of, and how the run ended.

**Where it comes from**

| Point | Source |
|---|---|
| There is one current digest and one current profile | Design section 9: one `strategy-digest.md`, one `profile.md`. ADR-0006 gf-arch37 moved them under `reports/` as a file naming choice and changed nothing else |
| Each stored one was confirmed by the owner | ADR-0012: the submit of both kinds is gated. Design FR-19 and section 11: a profile entry counts once the owner confirms it |
| A revision replaces what it revises | ADR-0013: the head of a chain is its last submission |
| An abandoned run does not undo it | FEAT-002 and CAP-037 (SA-Q36): items already written stay written, and setup resumes without proposing them again. "Latest finished run" would lose a digest stored before an interrupted setup |
| The as-of does not select it | The policy and position heads work the same way: `headsOf` takes no as-of |
| The order is in the ledger | ADR-0012: the approval and the write are one ledger entry |

**The one part I inferred (medium confidence).** A stored digest can get a Compliance `FAIL` afterwards. FEAT-002 says the run then ends `failed` and a revision needs a new approval. It does not say the digest stops counting. I read it as still current until a revision is stored, as a policy head is. The M0 setup sequence has no such second review.

**Not used, and why**
- **Highest file name:** a later run with an earlier as-of would lose to an older text. No ADR says what `<NNNN>` counts for reports.
- **Run manifests:** the walk back grows with every status run.
- **A head in `.capdesk/state.yaml`:** ADR-0006 fixes that file at exactly two keys, so this would need the owner.

**For the Tech Lead plan (design, not criteria)**
- One lookup in `src/core/book`, given to the builders by `src/core/packs/registry.ts`. CAP-027's Portfolio Analyst half uses the same one.
- Walk the entries of the checked chain from the end. Do not take the last key of `replay()`: its map keeps the position of a path's first write.
- Compare the file's SHA-256 with the ledger's. Different bytes or not a regular file: one `FILE_MODIFIED`. Missing: one `FILE_MISSING`. Both name the path, and neither falls back to an older file. ADR-0032 decision 1 already expects these codes from a builder.
- None stored: the section holds one fixed line. Proposed: `Not available: no strategy digest yet.` and `Not available: no owner profile yet.`
- Broken ledger chain, on a `context` without `--run`: also a fixed line, because ADR-0011 says reads still answer. Proposed: `Not available: the ledger is broken, so the current strategy digest is not known.` (and the same for the profile). With `--run` the write is refused before this.
- The `show` argument: the stored file's name without `.md` (`<as-of>-<NNNN>`), or the word `none` for a fixed line. `show` then still finds the omitted text after a newer one is stored.
- Test cases: a newer entry with an older as-of; a digest from an abandoned run; a changed byte; a missing newest file with an older one present; none stored.
- CAP-028 criterion 10 does not name the ledger among the large files. The lookup reads it, so the heap case should include a long one.

**Draft for the record, not applied** (my limit was ADR-0032 for S166-3). As ADR-0032 decision 8: "The current `strategy-digest` or `profile` is the artifact written by the newest ledger entry that stores that kind. Its file name, the pack's as-of, the outcome of its run and a later verdict do not change that. Its bytes must have the hash the ledger records: otherwise the pack is refused with `FILE_MODIFIED` or `FILE_MISSING`, and an older artifact is never used in its place."

**Same gap next door, not ruled:** CAP-027's "previous status pack" has no rule either. The one above does not fit, because a status pack is not gated and a failed one stays in `reports/`. ADR-0010 and ADR-0036 decision 4 (latest finished `status` run) are the nearest precedent.

## 2. S166-3: what the engineer must match

**The approved rule.** I used the d03710cb draft, which item S166-3 refers to. The short form in d264533f ("a line must start with an ASCII letter or digit") leaves out the parts that stay: empty lines, table rows (`| `), one leading `- `, and fences.

- **Character class:** `[A-Za-z0-9]`. In `LINE` (`src/core/context/pack.ts`) it replaces the last class, and nothing else in the expression changes:
  `/^(?:\| |(?:- )?(?!\d{1,9}[.)](?:\s|$))[A-Za-z0-9])/`
- The comment above `LINE` ("a character that is no ASCII white space or punctuation") changes with it.
- **`docs/commands.md`**, `context` section, the paragraph that starts "A pack that breaks the engine's own rules":
  - Before: "or starting, after at most one `- `, with a character that is not ASCII white space or punctuation and does not begin a numbered-list marker such as `1. `."
  - After: "or starting, after at most one `- `, with an ASCII letter or digit that does not begin a numbered-list marker such as `1. `."

**Test edits.** I changed only the class in a scratch copy of `main` and ran the 12 light test files that build packs: 8 failed, 480 passed. With the old class, the 5 files with failures pass.

| File | Test | Edit |
|---|---|---|
| `test/core/context/cap166-section-qe.test.ts` | 4 starts: U+00A0, U+3000, `Équipe`, U+1F916 | accepted becomes refused (already in 50d4e73f) |
| `test/core/context/cap026-engine-qe.test.ts` | "at every budget in a band" | a section body is `漢` repeated |
| `test/core/context/pack-property.test.ts` | "criterion 5" | generated bodies start with `é` or `漢` |
| `test/core/context/pack.test.ts` | "skips what does not fit whole" | a section body is `é` repeated |
| `test/cli/cap026-qe.test.ts` | "the stored pack is committed" | the body is `é` |

The last four need an ASCII start in the test body, for example `x` in front. They keep the multi-byte text, which is what they test, and no assertion changes. They are still edits to existing tests, so they go to QE/E2E as E-lines with the first four. The ticket from packs-ba2 should list all 8.

Not run: the full suite and every heavy file. The new refusals (U+00A0, U+3000 and U+034F) still need their own cases, as d03710cb says.

## A mistake of mine that may affect another task

At about 23:57 UTC I unpacked `main` into `/tmp/claude-1000/s/115087747462/scratchpad/s166`. That folder already existed and belongs to another agent, probably packs-ba2. It now holds `main`'s files, so any edit made there before is gone, and `src/core/context/pack.ts` there has the old rule. A test run in it after 23:57 can pass wrongly. I did not change it further. `pack.new.ts` beside it holds the new rule and is untouched. Use the table above, or repeat the edit there.

## Next
- **Orchestrator:** commit ADR-0032 by name. Say yes or no to the decision 8 draft. Tell packs-ba2 about the 4 extra test edits and the `s166` folder.
- **Tech Lead:** plan CAP-028 with section 1.
- **Architect, later:** the previous status pack rule, before the Portfolio Analyst builder is planned.
