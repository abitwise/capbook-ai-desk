---
id: 20261129T183719Z-architect-design-decision-bdf9b805
kind: decision
by: architect-design
at: 2026-11-29T18:37:19.164Z
verified_by: 
confidence: high
refs:
  - CAP-010
  - ADR-0001
  - ADR-0006
  - ADR-0007
  - ADR-0026
  - NFR-15
  - 20261129T182034Z-tech-lead-decision-f5c64622
supersedes: 
seal: sha256:4fba7cd2bd79744eeed2b265d36d1a386e18306e3fa34cb50f515ce26a6691b2
---

Architect ruling gf-arch42: A1 and A2 of the CAP-010 Tech Lead plan refresh (context `cap-010`, note 20261129T182034Z-tech-lead-decision-f5c64622).

Sources: the TL note (measured facts, start rule, A1, A2, T3/T5b/T9); memory-bank/plans/tickets/CAP-010.md (read only); gf-arch39 notes 9e2b9f33 and c4c4f2ad (P1); gf-arch41 note 8472890e (NFR-15); gf-arch37 notes 00d4fab6 and c944e63a (the precedent for a parseBook refusal); ADR-0001, ADR-0002 rule 4, ADR-0006, ADR-0007 gf-arch17/18/31/33, ADR-0018 decision 4, ADR-0026 gf-arch25.
Code read with `git show` and `git grep` only: main 58227f0 (src/core/model/yaml.ts, src/core/book/config.ts, versions.ts, src/cli/commands.ts); the CAP-012 105f7f0, CAP-072 2074771, CAP-067 9389ded and CAP-063 bb0d9cc branches; node_modules/yaml 2.9.1 (dist/nodes/Alias.js).
Measured in the scratchpad (meas42/probe.mjs and meas42/shapes.mjs), with yaml 2.9.1, the ADR-0001 parse options and main's stringifyBook options plus the escape pass, on Node 26 and Linux. The policy schema is a stand-in written from ADR-0006 and ADR-0017, because CAP-010 is not built.

## Facts
- **ADR-0001's parse options.** YAML 1.2 core schema, `uniqueKeys: true`, `merge: false`, every explicit tag refused, and (CAP-072) lone surrogates refused. Aliases are allowed. `doc.toJS()` resolves them under yaml's default `maxAliasCount` of 100, and past it `parseBook` returns `the file uses too many YAML aliases`. That limit applies per anchor. Each anchor counts its own aliases (Alias.js: `data.count * data.aliasCount > maxAliasCount`). So several anchors give several times 100 expansions, and the library's alias limit is no size bound.
- **What depends on aliases today: nothing.**
  - `stringifyBook` writes no alias (`aliasDuplicateObjects: false`, tested in yaml.test.ts "writes a repeated object in full, with no anchor or alias"). So no book file the core writes holds one.
  - No test on main or on the four prerequisite branches parses an alias and expects ok. The alias tests are the alias-bomb refusal and two CAP-072 tests on the anchor line of a refused surrogate.
  - At main 58227f0 the callers of `parseBook` are `loadConfig`, `readHeads` (state.yaml) and `parseVersion` (positions/version.ts).
- **No CLI command reads a policy file at 58227f0**, in plain words. DEFAULT_COMMANDS is `init`, `version` and `help`, and none of them parses any book YAML. `src/cli` contains no policy code on main or on the CAP-012, CAP-072, CAP-067 or CAP-063 branches. Nothing in src reads `instruments.yaml`; `init` only writes `[]`. No trade-batch reader exists (`YAML_MALFORMED` is not registered).
- **The yaml library accepts a raw DEL (U+007F)** and raw C1 and C0 characters in a scalar, with no error or warning. `stringifyBook` writes DEL as `\u007f`. So 1 byte of input can become 6 bytes of version without any alias.

## A1 (i): aliases. RULING, an ADDITION, recorded in ADR-0001 (gf-arch42)
The following files are parsed with every alias (`*name`) refused:
- the `<file>` of `policy validate` and `policy set`;
- a stored policy version;
- the `positions add` trade batch (ADR-0018, CAP-020);
- the `instruments set` file (ADR-0009, CAP-011).

How the check works:
- It runs in `parseBook`'s existing pass, with the tag and merge-key checks, before `toJS`, so nothing is expanded.
- The fixed reason is `YAML aliases (*name) are not allowed`, with the alias's line.
- The first offending node in document order wins. So a surrogate inside an anchored scalar is still reported at the anchor (the CAP-072 order holds).
- An anchor with no alias is accepted. It expands nothing, and `stringifyBook` drops it.
- Each caller maps the result to its own code:
  - an input file gives `YAML_MALFORMED` at S2, with `file` and `line`, no `field`, and `data.errors_total` 1;
  - a stored policy version gives one `FILE_MODIFIED` under R1 (ADR-0026 gf-arch25), with no `field` and no `line`.
- The options stay fixed in src/core/model/yaml.ts (ADR-0002 rule 4). The Tech Lead picks the seam, for example a second exported function or a fixed mode, never free per-call options. The default `parseBook` is unchanged for config.yaml, state.yaml and stored position versions.

Why each file is in the rule:
- **A policy file.** This is the measured case: 132 MB of version from 1 MiB, 8.9 s and about 2.4 GB of heap. That breaks NFR-15 (1536 MiB) and the CAP-072 principle.
- **A stored policy version.** A2 has `policy show` print `stringifyBook(<parsed policy>)`. So a hand-made intact stored version (16 MiB or less) with aliases would expand on `show` up to about 100 times per anchor and break NFR-15 on a read command. The core never writes an alias, so this refuses only hand-made files.
- **The trade batch and the `instruments set` file.** They have the same input-to-book-file shape. A batch becomes a position version, and an `instruments set` file becomes the merged master that the core writes. Neither reader exists yet, so including them now costs nothing and closes the same hole before those tickets are pulled.

Why it is an addition and not a rule change:
- No reader of any of these files exists at 58227f0 or on the prerequisite branches. The policy-file format is being defined by CAP-010 now.
- So no input accepted today is refused, and no stored file changes.
- The one cost to the owner: a vehicles list used in two sleeves is written out twice. The Orchestrator may still put this to the owner if it reads the refusal as a product choice.

Alternatives rejected:
- **A lower expansion limit (`maxAliasCount` of 10, or a node-count walk with a cap).** Both still multiply, because yaml counts per anchor and several anchors multiply. A walk cap adds a new limit and a new message, and ties a product limit to library internals.
- **`maxAliasCount: 0` alone.** It refuses aliases, but through the existing catch it gives the wrong reason ("too many YAML aliases") and no line.
- **Refusing anchors too.** It adds no safety, and it is one more rule.
- **P1 alone, a size check after serialising.** It still costs about 9 s and 2.4 GB before it refuses (TL A1 (iii)).
- **Refusing aliases in every book file.** This is a rule change: see P2 below.

## P2. PROPOSAL, a RULE CHANGE for the owner. No ADR edited for it
- **The proposal.** `parseBook` refuses aliases for every book YAML file, as for the input files above: `config.yaml`, `state.yaml`, the book `instruments.yaml` and stored position versions.
- **Why it is a rule change.** It amends ADR-0001's parse contract for book files the owner may hand-edit, and it changes merged, tested library behaviour. A `config.yaml` with an alias parses today. A hand-made intact position version with an alias reads today. That follows the gf-arch37 precedent, which also put a global `parseBook` refusal to the owner (Orchestrator c944e63a), even though no shipped command reads any book YAML at 58227f0.
- **Benefit.**
  - One parse rule for all book YAML, and no dependence on the library's per-anchor alias limit.
  - It closes one residual route: a hand-made intact stored position version with aliases.
    - On the store path (CAP-017, CAP-020), the head is re-serialised with the expansion. With P1 yes it is refused, but only after the cost. Once CAP-009 lands, OUT_OF_BAND_PENDING refuses that write first, because `positions/*` cannot be adopted.
    - Readers that walk such a version (`compute`, `positions diff`) pay up to about 100 times the work in CPU. The parsed objects are shared, so heap does not grow.
- **Cost.**
  - The owner cannot use aliases in `config.yaml` or in a hand-edited master.
  - The alias-bomb test keeps refusing, with a different reason.
  - The "too many YAML aliases" catch becomes dead code for book files.
  - Estimated size: XS (one check and its tests).
- **Recommendation: yes, low priority.** Not a CAP-010 prerequisite. Deadline: before the first of CAP-017, CAP-020 (a store path that re-serialises a head) or CAP-011 (re-serialises the master). If accepted, the Architect widens the ADR-0001 gf-arch42 row, and BA/PM places one XS ticket or folds it into the first of those tickets.
- The owner's "decide best recommendations" (note 5f3bcc59) covered four named questions. It is not read as a grant for this one.

## A1 (ii): the shapes of the policy half. RULING (a test definition inside the gf-arch39 clause, not a rule change), recorded in ADR-0006 (gf-arch42)
- The limit stays 6291456 bytes, the same as the positions half.
- With aliases refused, the worst growth per byte is a raw U+007F at 6 times. So the costliest shape is one sleeve whose id fills the file with DEL characters.
- Measured on the stand-in (all ADR-0006 and ADR-0017 fields; defaults `excess_must_be_labelled` and `monitoring` materialised; minimal flow-style fixed part):

  | Shape | Input bytes | Version bytes | Ratio |
  |---|---|---|---|
  | (a) the most sleeves, shortest ASCII ids | 1048562 | 1457429 | 1.39 |
  | (b) one sleeve id of 1048344 raw U+007F | 1048576 | 6290440 | 6.00 |
  | (b) the same with U+0001 (yaml writes `\x01`) | | 4193752 | |
  | (b) the same with U+0085 | | 3145408 | |
  | (b) the same with U+E0001 | | 2621236 | |
  | (b2) the most sleeves with 4 DEL plus a short id | | 2026011 | 1.93 (dominated by (b)) |
  | (c) the most vehicles in one sleeve | 1048571 | 1525627 | 1.45 |

- Shape (b) with U+007F is 1016 bytes under the limit.
  - The margin can only grow with a longer fixed part. The fixed part grows about 1.3 to 1.5 times on output, while the DEL bytes it displaces grow 6 times.
  - It would shrink only if the real schema added output-only bytes, about 30 per extra materialised default or 2 per quoted number. More than 30 such additions would be needed to cross the limit.
  - All of this is an estimate (`UNKNOWN - verify`) until T9 measures it. If T9 fails, the CAP-067 rule applies: stop, and the Architect amends. The number is not loosened.
- No alias shape is asserted, because S2 refuses aliases.
- The sleeve-id pattern stays `UNKNOWN - verify` (criterion 14). If the schema refuses a character, its row of shape (b) drops out.

**Wording for BA/PM (CAP-010, new criterion; numbering is BA/PM's):**
"(The policy half of the per-input size check, ADR-0006 gf-arch39 and gf-arch42) **Given** a synthetic policy file of at most 1048576 bytes that passes S2 and S3 of schema 1, written at test time in YAML flow entries, in each of these shapes:
  (a) the most sleeves the file holds, each with the shortest unique ASCII id, the first with `target: 1` and the rest `target: 0`, no `vehicles`;
  (b) one sleeve with `target: 1` and no `vehicles`, whose `id` fills the rest of the file with one code point written raw, once for each of U+007F, U+0001, U+0085 and U+E0001 that the schema accepts in a sleeve id (if it accepts none, the longest ASCII id);
  (c) one sleeve with `target: 1` holding the most vehicles the file holds, each with the shortest unique instrument id, the first with `weight: 1` and the rest `weight: 0` (or, if the schema refuses a zero weight, the shortest weights that sum to 1 within 1e-9);
**when** the policy version builder runs (defaults materialised, written through `stringifyBook`), **then** the test records each version's byte size and asserts each is at most 6291456 bytes (6 MiB).
A stand-in measured about 1457429 bytes for (a), 6290440 for (b) with U+007F, and 1525627 for (c).
No alias shape is asserted, because aliases are refused at S2 (the alias criterion).
Fixtures are written at test time and never committed. No skip.
If an assert fails, this ticket stops, and the Architect amends ADR-0006 before it merges."

**Wording for BA/PM (CAP-010, the A1 (i) outcome criterion):**
"(Aliases refused, ADR-0001 gf-arch42)
**Given** a policy file, valid under schema 1 except that the first sleeve's `vehicles` value carries the anchor `&v` and the second sleeve's `vehicles` value is the alias `*v` on line L, **when** `capdesk policy validate <file> --json`, `capdesk policy set <file> --dry-run --json` and `capdesk policy set <file> --approval "x" --json` each run, **then** each exits 2 with exactly 1 error, `YAML_MALFORMED`, with `file` the argument as given, `line` L and no `field`. Its fixed message holds the reason `YAML aliases (*name) are not allowed`. `data.errors_total` is 1, and the book is byte-identical to before.
**Given** the same file with the anchor kept and the alias replaced by a written-out copy of the list, **then** `policy validate` exits 0.
**Given** a book whose `state.yaml` policy head is the full id of a file `policy/0001-<id16>.yaml` written by the test, whose bytes hold an alias, and whose name and head come from its own SHA-256, **when** `capdesk policy show --json` runs, **then** it exits 2 with exactly 1 error, `FILE_MODIFIED`, naming `policy/0001-<id16>.yaml`, with no `field` and no `line` (ADR-0026 gf-arch25 R1)."

In the TL's T3, the hostile row "100 aliases" becomes "one alias" with the reason above.

## A1 (iii): MOOT
Aliases are refused, so no policy input reaches VERSION_TOO_LARGE, and no bound before serialising is needed. With P1 yes, T5b tests the cap by passing the bound as a parameter, as the TL already planned (criterion 23 test notes).
With P1 no, this is the "other route" the TL asked for: a policy version is at most about 6 times its file of 1 MiB or less, under the 16 MiB read bound. So CAP-010 does not wait on P1 for safety. It still waits on P1 for whether criterion 23 exists.

## A2: the TL defaults. RATIFIED, with the notes below
1. **The `instruments.yaml` bound.**
   - RATIFIED: read with `VERSION_FILE_MAX_BYTES` (16777216), named explicitly by the caller.
   - A larger file is `FILE_MODIFIED` with `file: instruments.yaml`, the message `the instrument master is larger than 16777216 bytes`, the `FILE_MODIFIED` hint and no `field`.
   - In the policy check it is the C5 `instruments.yaml` fault. CAP-011, CAP-017 and CAP-022 use the same read.
   - It is an addition, because no master reader exists. Recorded in ADR-0006 (gf-arch42), in the gf-arch32 bounds.
   - Added: a master writer (CAP-011) must not write a master above this bound. That is an observation for CAP-011's plan, not ruled here.
2. **A not-intact candidate with the built id16 refuses `policy set`.**
   - RATIFIED for the apply and the dry run.
   - It returns the read's `FILE_MODIFIED` problems unchanged, capped per gf-arch41 (200 plus one count problem), with no `data.errors_total`, and nothing written.
   - It is decided after the self-read and before NO_CHANGE.
   - Recorded in ADR-0006 gf-arch22 item 2 (gf-arch42).
3. **VERSION_TOO_LARGE, if P1 is yes.**
   - RATIFIED as the TL wrote it: one error, no `data.errors_total`, not run by `policy validate <file>`, checked after `policyVersion` and before the self-read (so after S4 and before NO_CHANGE).
   - Not recorded, because P1 is pending. The final message and hint come with the P1 amendment of ADR-0006 and ADR-0026.
4. **The text lines.**
   - RATIFIED: the cut line `  shown: 200 of <N> errors; fix these and run the command again to see the rest.` and `  instrument: <id>, sleeve: <name>`, both values value-escaped.
   - Correction: the cut line is ONE fixed text shared by every capped check (import, `positions add`, `instruments set`, policy). It comes directly after the last error line, which means first in the refusal text, before the pairs.
   - Recorded in ADR-0007 (gf-arch42) as the gf-arch33 reading of the gf-arch17 and gf-arch18 example lines. No code for it exists yet.
5. **`policy show` and the dry run print `stringifyBook(<parsed, schema-checked policy>)`.** RATIFIED. With A1 the stored version cannot hold an alias, so this cannot expand. For a version the core wrote, the output equals the stored bytes (the self-read guarantees it). Not recorded in an ADR: it is a rendering choice for one command, held by the TL plan.

## NFR-15 (observations for the Tech Lead and Security; not ruled)
- With A1, CAP-010's `policy set` self-parses a version of about 6.3 MB or less (about 0.45 GB of heap at the gf-arch39 rate of about 70 bytes per byte). It meets the NFR-15 precondition without P1. NFR-15's "if the owner rejects P1, the Architect amends" clause then matters only for the position writers. The NFR-15 file is not edited here.
- At the read bounds, CAP-010 can parse a 16 MiB `instruments.yaml` (about 1.1 GB), and, for `show` and for validate with no file, a hand-made 16 MiB stored policy version (about 1.1 GB) plus its `stringifyBook`. Do not hold two of these peaks at once:
  - release the parse Document after `toJS`;
  - keep only the derived ids and sleeves from the master after S4;
  - read the master after the version parse has finished.
  The T-NFR-15 test measures this (`UNKNOWN - verify` until it runs).

## Parts that are and are not rule changes
- A1 (i), aliases refused in the four input kinds and in stored policy versions: ADDITION, recorded (ADR-0001, ADR-0006, ADR-0026).
- A1 (ii), the shapes at 6291456: a test definition inside the gf-arch39 clause, recorded (ADR-0006).
- A1 (iii): moot.
- A2 items 1, 2 and 4: additions or corrections, recorded (ADR-0006, ADR-0007). Items 3 and 5: ratified in this note only.
- P2, aliases refused in every book file: RULE CHANGE, proposal for the owner, no ADR edited.

## ADR lines added, each marked "(gf-arch42)"
- ADR-0001:
  - a Status paragraph;
  - a new Decision row, "YAML aliases in input files (gf-arch42)";
  - one Rollback sentence.
- ADR-0006:
  - a Status paragraph;
  - gf-arch22 item 2: the bullet "A broken file with the built id16 refuses";
  - item 4, gf-arch32 bounds: the bullet "The book's `instruments.yaml`, the bound";
  - under "Why 16 MiB for versions": the sub-bullet "The policy half (CAP-010)";
  - the policy.yaml paragraph: one sentence on aliases.
- ADR-0007:
  - a Status paragraph;
  - one bullet under "Refusal data in text mode", "The cut line and the policy pairs".
- ADR-0026:
  - a Status paragraph;
  - the policy check codes table: the `YAML_MALFORMED` row adds "any alias at all".

`node tools/grugops/state-check.js .` reports no findings. No ticket, board, queue, NFR file or code edited. Nothing committed.

## Routing
- **BA/PM (CAP-010):** add the two criteria above (the policy half and the alias refusal). Mark A1 ruled in the start rule, and A2 ratified. Criterion 23 stays conditional on P1. At their next touch, CAP-020 and CAP-011 each gain one alias-refusal criterion for their input file, in the same form (ADR-0001 gf-arch42).
- **Tech Lead:** fold A1 into T3 (S2), the R1 policy parse and T9. The text lines and the `instruments.yaml` bound are as ratified.
- **Orchestrator:** queue P2 as an owner question with the recommendation yes, low priority, not blocking CAP-010. The CAP-010 start item 6 is met by this note.
