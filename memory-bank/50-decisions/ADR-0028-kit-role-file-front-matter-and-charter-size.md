# ADR-0028: Kit role-file front matter keys and the charter size cap

## Status

accepted (2026-11-30, Architect/Design, subtask gf-arch71). Answers the two `UNKNOWN - verify` items the BA/PM left on CAP-034 (context `gf-plan73`, note 20261130T161821Z-ba-pm-decision-9327bdc7): the YAML key names of the design 6.4 role-file fields, which CAP-039 reads too, and whether the charter gets a size cap. Both are within the rules. Design 18 "Left to the builder" leaves exact file names and schemas to the builder, and design 6.2 already asks for "one short file". Amends ADR-0008 ("Where budgets live" now points here) and ADR-0005 (the generator reads these keys). Every line is (gf-arch71).

Amended 2026-12-13 (Architect/Design, task cap-039-arch). ADR-0031 decision 4 answers CAP-034 QE G7: the front matter ends at the first LF `---` LF, so a file whose closing `---` is its last line with no LF is refused. Decision 2 gains one bullet marked "(cap-039-arch)".

## Context

Design 6.4 says each role is one markdown file in the kit. Its front matter gives six things: the name, the one-line job, the workflows it serves, the core commands it may run, whether it may use the web, and an effort hint (`low`, `medium`, `high`). ADR-0008 adds a seventh, `pack_budget_bytes`. No ADR named the other six keys. Three tickets meet at these files:
- CAP-034 writes them and tests their front matter;
- CAP-026 reads `pack_budget_bytes`;
- CAP-039 (and CAP-040 after it) generates harness subagent files from them.

Two tickets reading one format need one written key set. Without it, CAP-034 and CAP-039 each guess.

Existing YAML in the repository and the ADRs uses lower snake_case keys:
- the pack front matter of ADR-0008: `as_of`, `budget_bytes`, `core_version`, `kit_version`;
- the artifact front matter of ADR-0006: `context_pack`;
- the manifest: `dispatch_forced`, `outcome_reasons`;
- the policy fields: `base_currency`, `drift_band`;
- `pack_budget_bytes` itself.

Identifiers used as values are kebab-case: role ids such as `desk-lead` and `compliance-checker` (ADR-0026, ADR-0005 rule 6), and artifact kinds such as `strategy-digest`. `stringifyBook` writes every string in double quotes (ADR-0002 rule 4, CAP-026 criterion 12).

ADR-0008 makes the charter a required pack section, never dropped, in every pack. That includes the Desk Lead's 12288-byte pack. Its gf-arch8 estimate plans the charter at about 4 to 6 KiB, and both the Desk Lead budget and the Compliance setup-gate-1 budget were reasoned from that figure. If the required sections exceed a budget, `context` fails with `PACK_REQUIRED_OVER_BUDGET`. Before that point, every byte the charter grows is a byte the Desk Lead loses for its digest, profile, inbox and workflow index.

## Decision

**1. The role-file front matter has exactly seven keys**, written in this order:

| Key | Design 6.4 field | YAML type | Rule |
|---|---|---|---|
| `name` | name | string | The role id. Lower kebab-case, `^[a-z][a-z0-9]*(-[a-z0-9]+)*$`, equal to the file name without `.md`. It is the `<role>` of `capdesk context <role>` and `--role <r>`, and the `<role>` of `capdesk-<role>` (ADR-0005 rule 6). M0 values: `desk-lead`, `strategist`, `bookkeeper`, `portfolio-analyst`, `compliance-checker`. |
| `job` | one-line job | string | One line: non-empty printable ASCII, `^[\x20-\x7e]+$`, so no CR or LF, with no leading or trailing space. Its text is the role's design 6.1 roster line. |
| `workflows` | workflows it serves | list of strings | Non-empty and unique, sorted by code unit. Each entry is a workflow name. M0 names: `setup`, `update`, `status`. In M0 the list equals the workflows the ADR-0026 builder table gives that role, so `context <name> --workflow <w>` never gives `PACK_UNDEFINED` for a listed workflow. M0 values: `desk-lead` `[setup, status, update]`; `strategist` `[setup]`; `bookkeeper` `[setup, update]`; `portfolio-analyst` `[status]`; `compliance-checker` `[setup, status, update]`. |
| `core_commands` | core commands it may run | list of strings | Non-empty and unique, sorted by code unit. Each entry is a command name from the ADR-0007 M0 command list, written as typed after `capdesk`, with no flags and no arguments, and words separated by one space. Examples: `context`, `artifact submit`, `prices set`, `run start`, `positions import`. A command the role's body tells the agent to run is listed, and a listed command is one the body uses. |
| `web` | whether it may use the web | boolean | `true` or `false` only. All five M0 roles are `false`: design 6.3 gives the open web only to the Research Analyst and the Scout. |
| `effort` | effort hint | string | Exactly one of `low`, `medium`, `high`. An adapter may map it to a model tier (design 6.4). The mapping belongs to CAP-039 and CAP-040, after CAP-002's facts. |
| `pack_budget_bytes` | (ADR-0008) | integer | A positive integer: the ADR-0008 initial budget in bytes. M0 values: Desk Lead 12288, Strategist 49152, Bookkeeper 32768, Portfolio Analyst 32768, Compliance Checker 32768. |

**2. Format.**
- The front matter is the file's first block: a line `---`, the YAML, then a line `---`.
- The file is UTF-8 with no BOM and LF line ends.
- (cap-039-arch) The closing `---` line ends with LF too. The front matter ends at the first LF `---` LF at or after byte offset 3; with none, the file is refused. A file whose closing `---` is its last line with no LF is therefore refused, by CAP-034's checker and CAP-039's reader alike (ADR-0031 decision 4).
- The YAML is block style. Every string value is in double quotes, list entries included; booleans and integers are plain. This matches `stringifyBook` output and avoids two traps: a plain `job` holding `: `, such as the Compliance Checker's "Independent gate: no broken rule ...", and a plain value read as another type, such as `null` or `true`.
- There are no anchors, aliases, tags or comments, so the front matter also parses under `parseBook` (ADR-0001 YAML rows) as well as under `yaml`'s `parse` with `schema: core` and `version: 1.2`.

**3. Exactly these keys.** All seven are required in every role file, M0 and later. A missing key, an extra key, or a value of the wrong type or outside its rule is an error:
- CAP-034's unit test fails;
- CAP-039's reader refuses the kit and generates nothing.

The generator runs at build and install time, not on the owner's book, so a loud refusal costs nothing at run time. Adding, renaming or removing a key is an amendment of this ADR.

**4. Meaning of `core_commands`.** The key states what the role's procedure runs. It is not an enforcement boundary.
- The core does not read it in M0. The boundary is the core's profile, the ledger and the gates (design 11, 12.4).
- CAP-039 and CAP-040 may turn it into per-role tool limits where the harness supports them, as an extra (design 12.4: per-role limits are not portable).
- A gate command still gets its ask-rule from the generator's gate list (design 11 tier 2, CAP-039 criterion 3), whatever the role lists.

**5. The charter is capped at 6144 bytes.**
- `kit/charter.md` may hold at most 6144 bytes (6 KiB, at 1 KiB = 1024 bytes), counted as the raw file bytes in UTF-8.
- This is the top of the ADR-0008 planning figure that the Desk Lead and Compliance budgets were reasoned from.
- It is enforced by a unit test in CAP-034's suite, next to the front-matter test: the test reads `kit/charter.md` as bytes and fails if its length is over 6144. The limit is a named constant in that test.
- The hand-off still records the measured size.
- Raising the cap is an amendment of this ADR by the Architect. The amendment checks the new figure against the Desk Lead and Compliance budgets (ADR-0008), because the charter is required in both.

## Alternatives

- **kebab-case keys (`core-commands`, `pack-budget-bytes`).** Rejected. Every YAML key in the ADRs and the core is snake_case, and ADR-0008 already named `pack_budget_bytes`.
- **Use the harness keys directly (`description`, `tools`, `model`).** Rejected. They are Claude Code's subagent keys, and they differ per harness (Codex uses TOML, design 12.3). The kit is harness-neutral, and the adapter maps the kit keys to each harness's keys (design 12.2).
- **`commands` instead of `core_commands`.** Rejected. "Commands" is ambiguous next to harness slash commands and shell tools. The design 6.4 field is the core commands.
- **`web` as `allowed`, `denied` or `if-available`.** Rejected for M0. Design 6.4 says "whether it may use the web": a yes or no. Whether a harness has a web tool is the capability statement's business (design 12.2 item 6), not the role's.
- **Allow extra keys, so that later roles can add their own.** Rejected. A misspelled key (`core-commands`) would pass silently, and CAP-039 would generate a role with no command list. A new key is an ADR amendment, which costs one line.
- **Leave the charter measured, with no cap** (the CAP-034 text before gf-arch71). Rejected. The charter is the one section in every pack. A slow growth would be found only by CAP-026 or CAP-027 golden packs, as a Desk Lead pack that drops its profile or fails `PACK_REQUIRED_OVER_BUDGET`, far from the file that grew. The test costs one assertion.
- **A cap of 4096 bytes.** Rejected for now. Nothing is measured yet, and design 6.2 lists eight rules before the ADR-0022, design 11 and gf-plan69 additions. 6144 is the figure the two budgets already assume.

## Consequences

- CAP-034 criterion 1 names the seven keys and their rules; its test checks:
  - the key set, the types and the rules of decision 1;
  - `name` equal to the file stem;
  - the M0 `workflows` values;
  - `web: false`;
  - each `core_commands` entry against the ADR-0007 M0 list, held as a constant in the test, because most of those commands are not built yet.
- CAP-034 gains a criterion for the charter cap (decision 5).
- CAP-039 reads the same keys under the same rules. Its scope or criteria name ADR-0028, and BA/PM applies that at its next re-check.
- CAP-026 reads `pack_budget_bytes` as an integer (unchanged).
- The pack-fit arithmetic at the cap is an estimate, not a measurement:
  - 12288 bytes, minus the fixed 1024-byte `## Omitted` reserve, minus a 6144-byte charter, leaves 5120 bytes;
  - those 5120 bytes hold the front matter, the section markers, the digest (about 3 KiB), the profile (about 2 to 3 KiB), the inbox and the workflow index;
  - so at the cap the Desk Lead pack would likely omit its profile.

  This is `UNKNOWN - verify` until the CAP-027 golden packs measure it on the example book. If the Desk Lead pack loses a standing section there, the remedy is a budget move (ADR-0008 Consequences: a front-matter change with golden updates), or a smaller charter. The cap is not raised to fix it.
- NFR-07 gains an early guard on the one section that is required everywhere.
- NFR-09 is unchanged: role files stay plain markdown.

## Rollback

The keys exist only in kit markdown and two readers (CAP-034's test and CAP-039's generator). A rename is one edit in each, plus regenerated adapter golden files, and an amendment here. The cap is a test constant: raise it by amending decision 5, or supersede this ADR to remove it.
