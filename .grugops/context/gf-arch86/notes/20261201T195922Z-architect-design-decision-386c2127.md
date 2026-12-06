---
id: 20261201T195922Z-architect-design-decision-386c2127
kind: decision
by: architect-design
at: 2026-12-01T19:59:22.447Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - ADR-0007
  - ADR-0014
supersedes: 
seal: sha256:195573f19a72c5320ec26eef79ce0ba28be099f25cf2275c93f98672f43fcb4c
---

Architect/Design, subtask gf-arch86, 2026-12-01. Rules A-017-1 (BA/PM note 20261201T195627Z-ba-pm-decision-87815af5, context gf-plan92; Tech Lead plan note 20261201T195001Z-tech-lead-decision-d56b6a9f, context cap-tl-batch8).

## Ruling
- `map_command` stays a key of every `data.unmapped[]` entry. Its type is `string | null`. It is `null` exactly when the row's `identifiers` hold neither `isin` nor `symbol` (the only identifier is the `instrument` cell). Never absent, never `""`, never another command. The Tech Lead plan's `null` is ratified.
- The `--map` grammar (ADR-0014) is unchanged: `isin|symbol` only, no `instrument:` kind.
- For that row: `reason: NOT_IN_MASTER`; `add_command` is the ADR-0009 string; `instrument_draft` unchanged (`id` null, never taken from the cell). Its `ROW_UNMAPPED` error carries the fixed hint `add the instrument with the add command, or change the instrument cell to an id in the instrument master and run the retry command` (no cell text, L3). Text mode writes no map-command line for that entry.
- A row with `isin` or `symbol` besides the `instrument` cell keeps a string `map_command` (Tech Lead rule: `isin` first, else `symbol`).

## Rejected
- Absent key: the key set would vary by row, and `?` already means an identifier the row did not carry.
- `--map instrument:...`: aliases one master id to another and saves a typo as a permanent mapping.
- An `instruments set` command or hint text in `map_command`: gives the key a second meaning; `add_command` and the hint already carry both remedies.

## Public interface
- Widening `map_command` to `string | null` is a JSON contract change. The ADR-0007 amendment is enough: no code holds `map_command` yet (CAP-017 unbuilt), so no published output or golden file changes, and `docs/commands.md` documents `string | null` when CAP-017 ships. No user input is refused and owner decision 8 holds (its "exact command to add the instrument" is `add_command`, always a string). Not an owner item. Reversible (Rollback gf-arch86).

## ADR lines
- ADR-0007: Status amendment paragraph; sub-bullet under "Refused import" after the `data.unmapped[]` bullet; two Alternatives; one Consequences ticket line (CAP-017 criterion 1); one Rollback paragraph. All marked "(gf-arch86)".
- ADR-0014: one Status pointer line "(gf-arch86)". Text not edited.

## For BA/PM: CAP-017 criterion 1 must state it
Append to criterion 1: "(gf-arch86) **And given** instead a row whose only identifier is an `instrument` cell naming an id not in the master, **when** the dry run runs with `--json`, **then** it exits 2, `errors[]` holds 1 `ROW_UNMAPPED` with that `line` and the hint `add the instrument with the add command, or change the instrument cell to an id in the instrument master and run the retry command`, and `data.unmapped[0]` has `identifiers` holding only `instrument`, `reason: NOT_IN_MASTER`, the exact `add_command`, and the key `map_command` with the value `null`; **and without `--json`**, no map-command line is printed for that entry."
Also replace the gf-plan92 A-017-1 sentence in the scope's `data.unmapped[]` bullet with a pointer to ADR-0007 (gf-arch86), and close the open points naming A-017-1.

## Open
- None. The `field` of a `ROW_UNMAPPED` error is not ruled here (Tech Lead plan).
