---
id: 20261219T004356Z-ba-pm-decision-1aa3d5ad
kind: decision
by: ba-pm
at: 2026-12-19T00:43:56.476Z
verified_by: 
confidence: medium
refs:
  - CAP-027
  - CAP-029
  - CAP-018
  - CAP-037
  - CAP-045
  - CAP-173
  - CAP-089
  - ADR-0008
  - ADR-0011
  - ADR-0021
  - ADR-0025
  - ADR-0026
  - FR-01
  - FR-05
  - NFR-07
  - d3c21b9a
  - 5201fff9
  - b71eb550
  - 498cf99f
supersedes: 
seal: sha256:b9a81be6c4989c2aea9dfd98e7032399285433d7884be255c5d6c47efacdf405
---

BA/PM, task m0gaps-ba (routing d3c21b9a), 2026-12-19. Five tickets are edited: CAP-018, 027, 029, 037 and 045. No title changed, so the board is untouched. Nothing is committed and no test was run.

## Result

1. **CAP-029 and CAP-018:** saved mappings are out of the M0 pack, and one fixed line stands there. The mapping parts are in CAP-018's scope. CAP-018 now depends on CAP-029, not the other way round.
2. **CAP-037 has three kit lines:** a split gate 1, step 2 of `compliance-checker.md`, and the two flags in `bookkeeper.md`. The text for step 2 waits for the owner's answer on the checklist lines of b71eb550.
3. **CAP-173 does share one line with CAP-037:** line 30 of `bookkeeper.md`. CAP-173 merges first, so this is an order, not a conflict (below).
4. **CAP-027 has OQ-027-2** for the owner (the stored strategy or policy as reference text). It holds up CAP-027.
5. **CAP-045 was not in the routing.** It has one scope line, because CAP-037 takes the `--correct` line out of the kit and CAP-045 has to put it back. CAP-018 has the same line for `--map`.

A script compared the criteria and front matter of the five tickets with the last commit: no difference.

## CAP-037 and CAP-173 in the same files

| File | CAP-173 (plan 498cf99f) | CAP-037 | Shared |
|---|---|---|---|
| `compliance-checker.md` | after 10; 37 to 39; 72 | 40 (step 2) | No, but 40 is right below 39 |
| `bookkeeper.md` | after 12; 30 | 30 (the saved mapping), 37 (`--map`), 55 (`--correct`) | **Line 30:** CAP-173 adds `--as-of` and the `## Omitted` sentence, CAP-037 takes out "the saved mapping for the source" |

CAP-037 reaches CAP-173 through CAP-027, so the order holds without a new dependency. CAP-173's plan does not change. CAP-037 moves `claude-code.golden.txt` once more, so the owner signs a second kit edit.

**Not edited, on purpose:** `desk-lead.md` (70, 80) and `charter.md` (26) also name `--map`. The first copies only flags that the dry run had, the second is an example of quoting. Section 3 of `bookkeeper.md` stays, because CAP-034 criterion 6 asks for it.

## Step 2 of the role card
Draft line 3 of the checklist covers policy and strategy only. The digest, profile and instruments hold figures from the owner too (lines 5, 6 and 9). So the CAP-037 line points to the checklist for all five kinds and does not copy line 3. It also covers "every claim must name its source" in the same sentence, or lines 4 and 9 would contradict the card.

## Ready to apply after a yes to question 2 of 5201fff9 (NOT APPROVED)

| Criterion | Before | After |
|---|---|---|
| CAP-029, 4 | `the import's source name, the mapping entries, names in the instrument master` | `the import's source name, names in the instrument master` |
| CAP-029, 7 | `the instrument master, the saved mapping and the unknowns)` | `the instrument master and the unknowns)` |
| CAP-029, 9, first place | `position rows, mappings and, if stored, the import file's name and path` | `position rows and, if stored, the import file's name and path` |
| CAP-029, 9, last sentence | `does not name raw import rows or mappings as pack content today` | `does not name raw import rows as pack content today` |
| CAP-027, 13 | `each proposal's text, mapping keys, and the text of a` | `each proposal's text, and the text of a` |
| CAP-027, 18 | `and the rows and mappings of a proposal)` | `and the rows of a proposal)` |

The last sentence of CAP-029 criterion 9 is not in 5201fff9; I found it. It is still one of the same five criteria.

**CAP-018, new criterion 12** (text of 5201fff9, unchanged):

"**Given** a saved `imports/mappings/broker-x.yaml` with 1 entry and a `broker-y.yaml` with 3, and an open run whose import dry run from `broker-x` recorded a `positions` proposal and a `mapping` proposal adding 2 entries, **when** `capdesk context bookkeeper --workflow update --run <id>` runs, **then** the pack lists the 1 saved entry and the 2 additions, names no entry of `broker-y.yaml`, and equals its golden file."

**On a no:** CAP-029 waits for CAP-018 and CAP-089, and the lines marked m0gaps-ba in CAP-018 and CAP-029 are struck. In CAP-037, the `--map` and saved mapping parts are struck too.

## Ready to apply after a yes to OQ-027-2, question 1 of 5201fff9 (NOT APPROVED)

**CAP-027, new criterion 20.** The text of 5201fff9, with three additions of mine: the fixed first line word for word, the `policy` case (a row of the Architect's table that the draft did not test), and the case with both texts under review.

"**(Reference text)** **Given** a setup run on a book with a policy head and a `strategy.md` stored by an earlier run, **when** the Compliance pack is built with `--run` and a `strategy-digest` proposal as its only subject, **then** it exits 0, holds the proposal and, in a section that opens with `Stored text, not under review. If this run proposes a new one, name that proposal as a subject instead.`, the text of `strategy.md`, and equals its golden file. **Given** a book with a `strategy.md` and no policy head, and a `policy` proposal as the only subject, **then** the pack holds the text of `strategy.md`, marked the same way. **Given** a book with a policy head and no `strategy.md`, and a `strategy` proposal as the only subject, **then** the pack holds the whole stored policy, marked the same way. **Given** a `strategy-digest` proposal as the only subject and no stored strategy, **then** it exits 0 and the strategy section holds exactly `Not available: no strategy is stored yet. If this run proposes one, name it as a subject too.` **Given** a `strategy` and a `policy` proposal as the two subjects, **then** the pack has no reference section."

**CAP-027, scope:** both reference sections as in the table of 5201fff9, required; checklist lines 2 and 5 show whenever both texts are in the pack; the strategy text joins the fields of criteria 13, 16 and 18.

**CAP-037, kit line:** "After an interrupted setup, the subjects are only this run's proposals; the core adds the stored text."

**On a no:** nothing is added to CAP-027 or CAP-037. Line 5 of the checklist then needs the words "when the strategy is in this pack", or a resumed setup would still fail on it. Line 2 needs the same.

## Not checked
How large a pack gets when a split digest review also holds the strategy: `UNKNOWN - verify`, measured in CAP-027 and CAP-043.

## Next
- **Orchestrator, to the owner:** both questions as worded at the end of 5201fff9, together with the checklist lines of b71eb550 and the pending wording of CAP-029 criteria 1 to 3.
- **Architect, after the answers:** the ADR-0021, 0026, 0008 and 0011 drafts of 5201fff9.
- **BA/PM, after the answers:** the texts above, and the text for step 2.
- **Commit by name:** tickets CAP-018, 027, 029, 037 and 045. `AGENTS.md` and ADR-0035 are untouched.
