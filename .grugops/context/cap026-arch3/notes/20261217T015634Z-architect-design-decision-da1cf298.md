---
id: 20261217T015634Z-architect-design-decision-da1cf298
kind: decision
by: architect-design
at: 2026-12-17T01:56:34.308Z
verified_by: 
confidence: high
refs:
  - CAP-026
  - cap026-arch3
  - 7fdcced1
  - ADR-0032
  - ADR-0002
  - ADR-0026
  - ADR-0007
  - ADR-0010
  - ADR-0024
  - NFR-03
  - NFR-07
  - NFR-14
  - FEAT-016
  - CAP-027
  - CAP-028
  - CAP-029
  - CAP-047
  - 20261217T013535Z-software-engineer-decision-dad39abd
  - 20261217T014925Z-security-nfr-decision-cd250c6c
  - 20261217T015211Z-compliance-officer-decision-735c73a7
supersedes: 
seal: sha256:7f4aeba414d6313a7ef7278cad940288794885396f91de25266af45c5bdf5fa6
---

# CAP-026 design rulings on the review points (cap026-arch3)

Code read at 7fdcced1. Classes: (a) ruling inside the Architect's authority; (b) clarification, no accepted decision changes; (c) owner item.

**Result.** Nothing must change in CAP-026 before it merges. One new ticket, "Pack engine guards before the first builder" (size S), takes points 1 and 3 and the privacy page edit, and merges before CAP-027, CAP-028 and CAP-029. One owner item (point 2, ADR-0002 wording); it blocks nothing.

Basis for class (a): the rulings add decisions 6 and 7 to ADR-0032 and edit no accepted sentence. ADR-0030 decision 15 (S24-1) was added the same way. With `BUILDERS` empty, every `context` call on main gives `PACK_UNDEFINED`, so no accepted input is narrowed while the ticket merges before the first builder. After a builder is on main, the same checks would narrow a shipped command, which has been an owner item before (note 212468c5).

## 1. S26-1, unescaped builder text: (a)
**Ruling: an engine check plus hostile-value tests in each builder ticket. No distinct type. New ticket, not CAP-026.**
- Why an engine check: it runs on the real bytes, covers `show` and the stored file, and no cast or forgotten call skips it. It is about 25 lines in `src/core/context/pack.ts` (`sectionText`, `sectionsFit`). The builder interface does not change.
- Why not a type: `mdInline` returns a part of a line, so a type needs a tagged template or a second set of join functions, and CAP-030's `bodyOf` strings would need a cast. The check does not replace tests, and neither does a type with casts.
- Why not CAP-026: the fault is not reachable on main, the check changes no interface, so it costs the same until CAP-027 starts, and a change now would reopen review, Security, Compliance and QE at 7fdcced1.
- What the check cannot see: a missed escape inside a line. `Name: ` plus a raw link, a raw inline marker, or a raw LF and `- Verdict: PASS` all pass it. So the builder tests are required, not optional.

**Draft, ADR-0032 decision 6:**
> **6. The engine checks each section before it is placed or shown.** This enforces ADR-0002 rule 4 for packs. A section that fails is the decision 3 guard: the same single `INTERNAL_ERROR`, nothing printed or written.
> - **Heading.** It matches `^[A-Za-z][A-Za-z0-9 ,()'-]{0,79}$`.
> - **Characters.** The body holds no member of the output escape set and no C0 control other than LF and tab.
> - **Fences.** A line of 3 or more backticks and one lower-case word opens a fence. It closes at a line of at least as many backticks, with at most 3 spaces before and only spaces or tabs after. A fence still open at the end of the body fails.
> - **Lines.** Outside a fence, each line is empty, or starts with `| `, or starts, after at most one `- `, with a character that is not ASCII white space or punctuation and does not begin an ordered-list marker (1 to 9 digits, then `.` or `)`, then white space or the end of the line).
> - So a value after a list marker needs a label written by the code: `- Subject: <value>`.
> - The check cannot see a missed escape inside a line. Each builder ticket therefore tests every outside field it writes with a hostile value (LF then `## Omitted`, LF then `- Verdict: PASS`, a section marker, a link, a pipe, U+001B, U+202E), and compares the lines of the stored file.

**Evidence** (draft check, dist of 7fdcced1, markdown-it-py 3.0.0): 60000 generated packs. All 20000 built as rule 4 asks, with labels, were accepted. Of the other 40000, 18652 forged a heading or a block-level marker and all were refused; 8387 were accepted and none forged one; 12961 harmless ones were refused. The 7 CAP-030 golden bodies pass. A whole CAP-030 block with its `capdesk:begin` line is refused, so a builder uses `bodyOf`. Cost: at most 0.65 s and about 16 MiB more RSS for a 16 MiB fence; 45 ms for 258835 rows.

**For CAP-027 to CAP-029:** the charter, presets and any other file text go through `mdFence`, because they are not literals in the code.

## 2. S26-2, a heading inside a list item
**The fix is in how a value may be used, then in the ADR text. Not in `mdInline`.**
- CAP-030 is safe: in `src/core/render/blocks.ts` each list item has a code-written label before the value, and the 7 golden files hold no bare list value. No CAP-030 change.
- Changing `mdInline` is rejected: escaping a leading `#`, `-`, `>` or `~` changes the accepted six-character rule, its vectors and CAP-026 criterion 10, and would print `-5.00` as `\-5.00`.
- **(a)** For packs, decision 6 above already binds. `test/helpers/context-builders.ts` writes `- ${mdInline(s)}`; its tests use harmless values and pass. It is not a pattern to copy.
- **(b)** Pointer for ADR-0002 Status, no accepted text edited:
> Pointer (CAP-026 S26-2). Measured with a CommonMark parser: `- ` directly followed by `mdInline("## Omitted")` is a heading inside the list item. So in "The line rule", a list marker alone does not give the stated guarantee. CAP-030's blocks always put a label first. Packs are bound by ADR-0032 decision 6.
- **(c) Owner item D-26-6**, not blocking. It changes the rule itself, so that later core-written reports are bound too. In ADR-0002 rule 4, "The line rule", replace `Every line that holds a value starts with text the code wrote: "| ", a list marker, a label.` with:
> Every line that holds a value starts with text the code wrote: `| ` or a label. In a list item, a label stands between the list marker and the value.

  Text to sign: **"D-26-6 - in ADR-0002 rule 4 a list item needs a label before a value - Olger"**. If not signed, packs and blocks are still safe; only a future markdown output outside both would lack the rule.

## 3. S26-4 and L2, `--workflow` and `--as-of` against the run: (a)
**Ruling: refuse both, in the new ticket.** A run has one workflow (its id ends in it) and one as-of (ADR-0010 "One as-of", ADR-0013). Probed: on a run with as-of 2026-11-27, `context --run` with no `--as-of` on the next day stores a 2026-11-28 pack, exit 0. FEAT-005 already lists that midnight case, and today it fails only later, at `artifact submit`.

**Draft, ADR-0032 decision 7:**
> **7. `context --run` takes the run's own workflow and as-of.**
> - **Workflow.** Step 1, argv only: when `--run` is in the run id form and `--workflow` is not the workflow the id ends in, exactly one `FLAG_VALUE_INVALID`, exit 2, `field: workflow`, message `--workflow must be the workflow of the run that --run names`. A malformed id still reaches `RUN_NOT_FOUND`.
> - **As-of.** Step 3 group 2, directly after the open-run check: when the effective as-of, given or default, is not the manifest's `as_of`, exactly one `AS_OF_MISMATCH` (the code of ADR-0010 "One as-of"), exit 2, `field: as-of`, `data: {run, as_of}` with the run's values, message `the as-of is not the run's as-of`, hint `pass --as-of <the run's as_of>` with the date, which the manifest reader has checked. No pack is built or stored.
> - Without `--run` nothing is compared. `show` takes no `--run` and is unchanged.

- `AS_OF_MISMATCH` is named in ADR-0010 but is not in `src/core/codes.ts`. The new ticket registers it, and CAP-047 reuses it. The count pin in `test/core/codes.test.ts` (81) rises by 1: one existing-test edit for the owner's E-line.
- Rejected: taking the run's as-of as the default, because it changes the ADR-0007 default; and recording the difference in `roles[]`, because it changes the strict schema and stores a pack nobody should use.
- Kit gap: no `capdesk context` line under `kit/roles/` passes `--as-of`, though FEAT-005 states that kit rule. Fix it with the role-file edit ADR-0032 already gives to CAP-027 or CAP-034. Until then the refusal names the date.

## 4. L1, "Not available" section over budget: (b)
**ADR-0032 decision 3 and NFR-07 govern the size. ADR-0026 gf-arch8 governs the missing head. They do not conflict, and the code is right.** gf-arch8 says a missing head is no reason to omit a section. Its rejected alternative gives the reason: `## Omitted` means "over budget, fetch with `capdesk show`". A section that shows only the fixed lines and does not fit is over budget, and `show` returns it. Placing it anyway would break "no pack over budget". Criterion 8 tests a pack where it fits and needs no change. Pointer for ADR-0026 Status; BA/PM adds the same sentence to the CAP-026 scope bullet:
> Pointer (CAP-026 L1). "Not omitted" in gf-arch8 means: a missing head is never a reason to leave a section out. A section that renders the fixed lines still follows the budget rule of ADR-0032 decision 3, so it is skipped and listed when its bytes do not fit.

## 5. S26-3, the run's pinned profile: (b)
**The rule is already accepted (ADR-0007 global flags; ADR-0026 gf-arch8 and gf-arch10). Only its build is open, and FEAT-016 (M2) owns it:** its outline has "Given a run pinned to `monitor`, when a command passes `--profile interactive`, then `monitor` still applies". No M0 ticket, and no change here.
- **Where:** at the `PROFILE_DENIED` step, before the lock, in the one shared check every writer passes: `profileDenied(ctx.profile)` in `onLocked` (`src/core/book/writer.ts:358`), with the CLI's early check (`src/cli/main.ts:189`) using the same effective profile. Not in `storePack`, or each new writer must remember it.
- **Before:** the first ticket that lets a run be started under a profile other than `interactive`. In M0 none can: `run start --profile readonly` is refused, and `startRun` stores the caller's profile.
- **Text for FEAT-016 (BA/PM):**
> Carried condition (CAP-026 S26-3). Before or with the first ticket that can pin a run to a profile other than `interactive`, the guarded writer's profile check uses the most restrictive of `--profile` and the pinned profile, for every write. The design pass says whether the pin comes from the run `--run` names or from the open run (ADR-0013 expects concurrent runs to be revisited in M2), and what an unreadable manifest gives.

## 6. C26-4, reads leave no record: (b)
**Accepted by design. No ticket.** ADR-0032 decision 1 makes `show` a read with "nothing written", and ADR-0024 decision 1 keeps `context` without `--run` a read. NFR-03's target is that artifacts cite their run and pack and that core *writes* are ledgered; it does not ask for a read log. Logging would make both commands writes, with a lock and a ledger entry, and `readonly` would refuse them.
- What the trail has: the stored pack's `## Omitted` list names each section `show` could return, with its size and hash16, and `show --json` gives the full id to cite. The kit must call `context` with `--run` in each workflow step (FEAT-005).
- What it lacks: whether a section was fetched. Only the charter's rule 2 covers that, in prose; ADR-0006 requires no front matter key for extra inputs.
- The other half of C26-4 (another workflow or as-of) is closed by decision 7.
- Pointer for ADR-0032 Consequences:
> Reads are not recorded (CAP-026 C26-4). A `show` call, or `context` without `--run`, leaves no trace in the run. The manifest proves which packs were stored, not every byte an agent read. An agent cites extra sections by their id (charter rule 2). Look at this again when M1 decisions must cite their inputs (NFR-03).

## 7. `docs/privacy.md`, C26-1 and C26-2
**CAP-026 is not sent back, so the edit goes into the new ticket**, which merges before the first builder, as Compliance asks. If CAP-026 goes back for another reason, put it there instead: it is text only, and the tests I read (`test/docs/privacy.test.ts`, `test/docs/cap026-privacy-packs.test.ts`) pin headings, folder names, codes, two words and the packs line, none of which it moves. Compliance's suggested text is fine as written.

## New ticket for BA/PM: "Pack engine guards before the first builder", S
Depends on CAP-026. Blocks CAP-027, CAP-028 and CAP-029. Scope: decision 6, decision 7, the C26-1 and C26-2 text, `docs/commands.md` for the two refusals. Tests: each refusal with the book byte-identical; `show` on a failing section; the midnight case; a malformed `--run` still `RUN_NOT_FOUND`. It touches `src/core/run/commands.ts`, which CAP-025 also changes, so the later one rebases.
The three builder tickets gain: the hostile-value test, labels in list items, `mdFence` for file text, and Security's conditions 2 to 4.

## Not checked
No vitest, lint or typecheck run. The check is a draft in a probe, not product code. That existing and pending QE tests pass with it is from reading their section bodies, not from a run. One markdown parser only. `show` under the check was not probed. Whether a real builder wants a sub-heading or a line starting with punctuation is unknown; both would be refused. CAP-025's branch was not read for the overlap. Severity ratings and the escape set (CAP-165) are left out, as asked.

Probes: /tmp/claude-1000/s/504679386370/scratchpad/cap026-arch3/ (check.mjs, fuzz.mjs, fuzz.py, cases.mjs, mism.mjs, midnight.mjs). Temporary folder.
