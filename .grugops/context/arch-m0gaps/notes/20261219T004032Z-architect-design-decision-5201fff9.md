---
id: 20261219T004032Z-architect-design-decision-5201fff9
kind: decision
by: architect-design
at: 2026-12-19T00:40:32.834Z
verified_by: 
confidence: medium
refs:
  - CAP-027
  - CAP-029
  - CAP-037
  - CAP-018
  - CAP-089
  - CAP-028
  - ADR-0008
  - ADR-0011
  - ADR-0021
  - ADR-0025
  - ADR-0026
  - FR-01
  - FR-05
  - NFR-07
  - ab1ec731
  - b71eb550
  - a0765b04
  - 50d4e73f
supersedes: 
seal: sha256:5bb72c8c9eba60a91f9d2a204f9e3e00ba4d7e7faac33841fdf9b4a111aa6375
---

Architect/Design, task arch-m0gaps (routing ab1ec731), 2026-12-19. Read at `grugops/planning` 010f0022. No test was run. Only this note is written.

## Result

1. **Interrupted setup: the Compliance pack should show the stored strategy as reference text, not as a subject.** CAP-027 builds it, CAP-037 gets two kit lines. This widens what the Checker's pack may hold, so it is **owner question 1**.
2. **CAP-029 and saved mappings: leave them out of the M0 pack.** That part moves to CAP-018 (CAP-089 merges with it or before it). ADR-0011 then holds as written, and CAP-029 does not wait for CAP-018. Five criteria (two in CAP-027, three in CAP-029) still name mappings, and CAP-018 needs one new criterion: **owner question 2**.
3. **The new wording of CAP-029 criteria 1 to 3 still fits.** The owner can answer it as it stands.

## 1. Interrupted setup

### What the texts already fix
| Point | Source |
|---|---|
| The order of writes is instruments, policy, strategy, digest, profile | ADR-0021 setup sequence; FEAT-002 step 7 |
| A new setup run continues with the first item not stored. Stored items are not proposed or approved again | CAP-037 "Interrupted setup"; FEAT-002 (BA/PM rule SA-Q36) |
| A proposal of the old run cannot be used | ADR-0025 decision 2 |
| The Checker's pack holds "only" the artifact, the verify result, the limits and the checklist | design 6.3; ADR-0008; ADR-0021 |

So the new run has a digest proposal and no strategy proposal, and the pack has no place for the strategy. The kit says an input that the checklist needs and the pack lacks is a `FAIL` reason. With checklist line 5 of b71eb550 (the digest matches the strategy), every new run would meet the same `FAIL`, so **setup could not finish**. It does not take a crash: the owner accepts the strategy, wants the digest changed, and closes the session.

**There is a second case of the same kind.** If setup stops after the policy and before the strategy, the new strategy is reviewed with no policy proposal beside it. Checklist line 2 (each policy field has a sentence in the strategy) is then never checked.

### What should happen
| Subject in the pack | Reference text it needs | Taken from |
|---|---|---|
| `strategy-digest` or `policy`, with no `strategy` proposal among the subjects | the strategy | stored `strategy.md` |
| `strategy`, with no `policy` proposal among the subjects | the whole policy, not only its limits | the policy head |

- The reference section is **required**: without it the check cannot be made. If it does not fit, `PACK_REQUIRED_OVER_BUDGET` applies as today.
- It opens with a fixed line: `Stored text, not under review. If this run proposes a new one, name that proposal as a subject instead.` This matters for a `strategy.md` that was only adopted, because setup proposes a new one (CAP-037 criterion 6).
- Nothing stored: `Not available: no strategy is stored yet. If this run proposes one, name it as a subject too.` The same line with `policy` for the other row.
- The verdict's `items` name only the proposals under review. `strategy.md` is still not a subject, so a0765b04 stands.
- An unrecorded edit of `strategy.md` cannot get in: proposal subjects need `--run`, and that refuses with `OUT_OF_BAND_PENDING` (ADR-0024 decision 1).

### Which ticket
- **CAP-027** builds both sections and shows checklist lines 2 and 5 whenever both texts are in the pack. Cost: small. CAP-028's `strategy()` already reads the file. The strategy text joins the fields of criteria 13, 16 and 18.
- **CAP-037** gets two kit lines, no criterion:
  - on resume, the subjects are only this run's proposals; the core adds the stored text;
  - if gate 1 is split, the digest's pack also names the strategy proposal as a subject, and that verdict's `items` leave it out. This closes the rest of conflict 3 in b71eb550.

### Other ways, not chosen
- **Propose the stored strategy again.** Breaks the resume rule and asks the owner to approve the same text twice.
- **Allow `strategy.md` as a subject.** The path does not say which bytes were reviewed (a0765b04, OI-033-1).
- **Review the digest without the strategy.** No ADR change, but nobody except the owner would compare the two. This is what a "no" means.

### Drafts, not applied
- **ADR-0021 decision 3, new paragraph:** "**Reference texts.** The strategy, the policy and the digest are judged against each other. When a subject needs one that is not itself a subject, the pack shows the stored one in a required section, marked as not under review: `strategy.md` for a `policy` or `strategy-digest` subject, the policy head for a `strategy` subject. When none is stored, the section holds one fixed line. The conversation and the proposer's reasoning stay out."
- **ADR-0026, `compliance-checker` row:** after "Its required sections are the subjects: …" add "and the reference texts of ADR-0021 decision 3, which show a fixed line when none is stored". **ADR-0008, Compliance row:** add "the stored strategy or policy a proposal is judged against".
- **CAP-027, new criterion:** "**Given** a setup run on a book with a policy head and a `strategy.md` stored by an earlier run, **when** the Compliance pack is built with `--run` and a `strategy-digest` proposal as its only subject, **then** it exits 0, holds the proposal and, in a section marked as not under review, the text of `strategy.md`, and equals its golden file. **Given** a book with a policy head and no `strategy.md`, and a `strategy` proposal as the only subject, **then** the pack holds the whole stored policy, marked the same way. **Given** a `strategy-digest` proposal as the only subject and no stored strategy, **then** it exits 0 and the strategy section holds exactly "Not available: no strategy is stored yet. If this run proposes one, name it as a subject too.""

## 2. CAP-029 and saved mappings

### Ruling
| Option | Verdict |
|---|---|
| Allowed as it is | **No.** ADR-0011 (gf-arch53) lets adopt refuse mapping files only while no command in the release reads or writes `imports/mappings/`. `context bookkeeper` without `--run` is a read, so it would show a file placed there by hand |
| The whole ticket waits for CAP-018 and CAP-089 | **No.** Both are off the M0 exit path (CAP-043), and CAP-029 is on it |
| **Left out of the M0 pack** | **Yes.** In M0 no command writes a mapping file, so there is nothing to show |

On `main`, `src/` uses that path only in `init`, which creates the folder.

### What CAP-029 builds instead
- A mapping section with one fixed line: `Not available: this version saves no import mappings.` It opens no file. ADR-0008 names the mapping among the Bookkeeper's contents, so the section stays and no ADR text changes.
- Make it a required section of fixed text, like the workflow index in the CAP-028 plan. It then needs no `show` record kind.
- `data.mapping_additions[]` goes too: only CAP-018 records a `mapping` proposal.

### What moves to CAP-018
- The saved mapping for the source and the proposed additions, in CAP-029's builder, with CAP-018's one reader. The fixed line goes then, which changes the golden file.
- CAP-018 then depends on CAP-029. CAP-029 no longer depends on CAP-018. CAP-089 still merges no later than CAP-018.

### Drafts for the criteria, not applied
| Criterion | Change |
|---|---|
| CAP-029, 4 | drop "the mapping entries," |
| CAP-029, 7 | "the instrument master, the saved mapping and the unknowns" becomes "the instrument master and the unknowns" |
| CAP-029, 9 | "position rows, mappings and, if stored, the import file's name and path" becomes "position rows and, if stored, the import file's name and path" |
| CAP-027, 13 | drop "mapping keys," |
| CAP-027, 18 | "the rows and mappings of a proposal" becomes "the rows of a proposal" |

CAP-018 runs the dropped cases. Its test notes already do so for CAP-027; BA/PM adds CAP-029's. This also answers BA/PM's open point on CAP-027 criteria 13 and 18.

**CAP-018, new criterion:** "**Given** a saved `imports/mappings/broker-x.yaml` with 1 entry and a `broker-y.yaml` with 3, and an open run whose import dry run from `broker-x` recorded a `positions` proposal and a `mapping` proposal adding 2 entries, **when** `capdesk context bookkeeper --workflow update --run <id>` runs, **then** the pack lists the 1 saved entry and the 2 additions, names no entry of `broker-y.yaml`, and equals its golden file."

### Does the new wording of criteria 1 to 3 (50d4e73f) fit?
Yes, unchanged. None of the three names a mapping. Both points left to me are confirmed:
- **The fixed line:** `Not available: no import dry run is recorded in this run.` It also covers a dry run that ended in `NO_CHANGE`, which records nothing.
- **Which proposal counts:** the last `positions` entry of `proposals[]`. New entries are added at the end (13ebc0e3).

For the Tech Lead plan:
- **Show the proposal's full id and its account.** A repeated dry run adds no entry, so after dry runs A, B and A again the pack shows B. The Bookkeeper can compare the id with `data.proposal`. The same line shows when the last proposal belongs to the previous account.
- **Criterion 3:** give the hostile name to an instrument that no row holds. "On exactly one line" then has one meaning.
- **Criterion 1:** use rows that name the instrument in the `instrument` column. They add no mapping later, so CAP-018 changes only the mapping section of that golden file.

### Draft for the record, not applied
ADR-0011 (gf-arch53), first bullet of "The mappings class": "CAP-027's mapping context follows a proposal" becomes "The mapping parts of the Compliance Checker's and the Bookkeeper's packs are built in CAP-018". The condition itself does not change.

## Also seen, not touched
`kit/roles/bookkeeper.md` tells the role to use `--map`, and `--correct` for prices. Neither flag exists in M0 (CAP-018, CAP-045), so the command is refused with nothing written. It also says the pack holds the saved mapping. This fits CAP-037, with the role card edits b71eb550 already suggests there.

## Not checked
Pack sizes are not measured. The section designs rest on plans that are not built (CAP-028, CAP-050). Whether CAP-027's "policy limits" section was meant to hold the whole policy is `UNKNOWN - verify`: the ticket does not say.

## Next
- **Orchestrator:** put both questions to the owner. Question 1 belongs with the checklist lines of b71eb550, because lines 2 and 5 depend on it. Question 2 fits with the pending CAP-029 wording.
- **BA/PM, now:** CAP-029 scope and dependencies, CAP-018 scope and dependencies, the two CAP-037 kit lines (the first only on a yes to question 1).
- **BA/PM and Architect, after a yes:** the criteria and the ADR drafts.
- **Tech Lead:** CAP-027 and CAP-029 can be planned around this, but neither is Ready until the owner answers.

## Questions for the owner

**1. May the Compliance Checker also see your stored strategy or policy when it reviews a text that depends on it?**
Setup saves your policy, then your strategy, then a one-page summary of the strategy. If setup stops in between, the next session has only the remaining texts to review. The Checker may see only what is under review, so it could not compare the summary with the strategy you already approved, and setup could get stuck.
- **Yes (recommended).** The Checker gets the stored text, marked as not under review. It still never sees the conversation or the drafting agent's reasons. This approves the ADR-0021, ADR-0026 and ADR-0008 drafts and the new CAP-027 criterion in section 1.
- **No.** In that case the summary is reviewed without the comparison, and only you would notice a difference.

**2. May the checks on saved broker mappings move to the ticket that builds saved mappings (CAP-018)?**
The first release does not save which broker code stands for which instrument. Five acceptance criteria in CAP-027 and CAP-029 still list those mappings among the things to test, so they cannot be met in full.
- **Yes (recommended).** The five criteria lose those words, CAP-018 tests the same cases when it is built, and it gets one new criterion (texts in section 2). No check is lost.
- **No.** CAP-029 then waits for CAP-018 and CAP-089, and both join the first release.
