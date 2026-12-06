---
id: 20261206T203938Z-architect-design-observation-89d841d0
kind: observation
by: architect-design
at: 2026-12-06T20:39:38.097Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - CAP-017
  - FR-02
  - ADR-0006
  - ADR-0009
  - ADR-0011
  - ADR-0014
  - ADR-0017
  - ADR-0026
  - 20261206T193427Z-architect-design-observation-36cee3a4
  - 20261206T193411Z-architect-design-decision-0be47742
supersedes: 
seal: sha256:0512140c3f355567192f770606bf3dac831f2d7871183b3397622e0542c94da4
---

Architect/Design, subtask cap-022-arch2, 2026-12-06. Answer to the open question in cap-017 note 20261206T193427Z-architect-design-observation-36cee3a4 (and decision 0be47742, "Open, not ruled here"): do the other instrument-master readers silently pick one of two entries with the same id?

SHORT ANSWER: compute does. It does NOT pick the first entry. It takes the LAST entry that carries a sleeve, and an entry with no sleeve never clears one. It is silent apart from the OUT_OF_BAND_PENDING warning the scan already gives. This does not block CAP-022. It belongs in a follow-up ticket for BA/PM.

COMPUTE AT c0900a9: probe
- Run in my own detached worktree of c0900a9 under the session scratchpad, removed afterwards; nothing committed.
- Scratch vitest file with its own config; books built with test/helpers/compute-book.ts.
- The book: master [FX-A s1, FX-B s2]; policy sleeves s1 0.5, s2 0.5; FX-A 60 EUR and FX-B 40 EUR.
- Then instruments.yaml was hand-edited to repeat FX-A, and `capdesk compute --json` was run through run().
- Results (exit 0 in every case):
  - baseline, unique ids: s1=60.00, s2=40.00; breaches drift_abs s1 and s2; no warnings.
  - [A s1, B s2, A s2]: s1=0.00, s2=100.00; adds drift_rel s1 and s2. Picks the LAST.
  - [A s1, B s2, A (no sleeve)]: s1=60.00, s2=40.00. The no-sleeve entry does not clear s1.
  - [A s2, A s1, B s2]: s1=60.00, s2=40.00. Picks the LAST.
  - [A (no sleeve), A s1, B s2]: s1=60.00, s2=40.00.
  - [A s1, B s2, A s9], where s9 is not a policy sleeve: FX-A goes to no_sleeve, s1=0.00, and drift_rel s1 is a breach.
  - Every edited case: warnings exactly [OUT_OF_BAND_PENDING, file instruments.yaml, "FILE_MODIFIED: the file differs from its ledger entry"]; errors [].
- Cause: src/core/compute/command.ts builds sleeveOf with Map.set over every entry of readInstruments whose id is held and whose sleeve is defined, so a later entry overwrites an earlier one.
- Sleeve weights, drift, breaches and the no_sleeve list depend on entry order. V, coverage and position weights do not: compute values a close in its own currency and never reads the master's currency (ADR-0017 d2).

THE OTHER READERS (code read at c0900a9, not probed)
- prices set: masterCurrency uses entries.find, so it takes the FIRST entry's currency. It runs inside the writer callback after step 2a. The scan refuses an out-of-band master first, so this pick cannot be reached on a write.
- policy check (policy validate, policy set): it makes one row per entry, a Set of ids for the vehicle rule, and checks each row's sleeve. There is no pick, because every repeated entry is checked.
- instruments set: the merged master is checked for "the instrument id repeats" (set.ts:332), and the apply is refused by the scan. Whether its dry run over a book master with a repeated id refuses on that check is UNKNOWN - verify; I did not probe it.
- positions import: AMBIGUOUS_ID on the CAP-017 branch (ADR-0014 cap-017-arch2).
So the readers disagree: compute takes the last entry with a sleeve, prices set the first, and the import refuses.

HOW A REPEATED ID ARISES
- Only by an out-of-band edit. instruments set refuses a repeated id (ADR-0009), and instruments.yaml cannot be adopted (src/core/book/adopt.ts; ADR-0011). So every compute over such a master carries OUT_OF_BAND_PENDING naming instruments.yaml until the file is restored from git, and every write is refused.
- The ADR-0006 instruments schema has no unique-id rule; uniqueness is ADR-0009's write-time check. So readMaster's schema check is not at fault against the ADRs as written.

DOES IT BLOCK CAP-022? No.
- CAP-022's 32 criteria do not cover it.
- The state needs an out-of-band edit, and compute already flags that edit. Under ADR-0011, reads over a pending edit "still answer", and nothing they produce enters the book until the findings clear.
- The right fix is shared. It touches readMaster or every reader (instruments set, the policy check, prices set, compute and the CAP-017 import), so it is not CAP-022's to make. ADR-0014 (cap-017-arch2) Alternatives made the same call for CAP-017.

FOLLOW-UP TICKET (BA/PM to write; the Architect rules the design when it is planned)
- Scope: one rule for a master that holds a repeated id, applied by every reader.
- Option R1 (my lean): readMaster refuses a repeated id with one FILE_MODIFIED, file instruments.yaml and a fixed message, as it does for a master that fails the schema (ADR-0026 gf-arch25). That needs an ADR-0006 amendment (ids unique in the schema). Compute, policy show/validate and the import dry run would then refuse with exit 2. CAP-017's AMBIGUOUS_ID for an instrument cell becomes unreachable, so CAP-017's cases and ADR-0014 must be revisited.
- Option R2: keep the reads answering, and give each reader a no-pick rule (compute treats a held instrument whose id repeats as a no-sleeve gap).
- Either way it is a change to published output on merged commands, with test edits on main. It needs the owner by name for any existing-test edit.
- Suggested priority: low to medium. It needs an out-of-band edit and is already flagged by OUT_OF_BAND_PENDING. But it moves money figures (sleeve weights, drift breaches) silently within that output.

For Security/NFR (CAP-022 is In Security/NFR): please list this among CAP-022's residuals. Rate it as you see fit; this note is not a residual acceptance. If you rate it as needing the owner's acceptance before merge, that goes to the owner through the Orchestrator.
