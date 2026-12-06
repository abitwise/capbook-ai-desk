---
id: 20261130T162407Z-architect-design-decision-7a35b244
kind: decision
by: architect-design
at: 2026-11-30T16:24:07.234Z
verified_by: 
confidence: high
refs:
  - CAP-034
  - CAP-039
  - ADR-0008
  - ADR-0024
  - FEAT-007
  - ADR-0028
  - ADR-0005
  - ADR-0011
supersedes: 
seal: sha256:8bcccc7bbd96cb2798392e8f67b0b5fdd072536ed0975c9904c38e8a9b734712
---

# gf-arch71: CAP-034 front-matter keys and charter cap (ADR-0028); ADR-0024 rule 5 and FEAT-007 status step 1 now follow the quoted hint

Answers the two `UNKNOWN - verify` items on CAP-034 and the ADR-0024 and FEAT-007 observations in the BA/PM note 20261130T161821Z-ba-pm-decision-9327bdc7 (context `gf-plan73`). Every ADR line added is marked "(gf-arch71)". All three rulings are within the rules. None needs the owner.

## Ruling 1: role-file front-matter keys (new ADR-0028)
The front matter has exactly seven keys, all required, written in this order, with no others:

| Key | YAML type | Rule |
|---|---|---|
| `name` | string | The role id, kebab-case, equal to the file stem. |
| `job` | string | One printable-ASCII line, from the design 6.1 roster. |
| `workflows` | list of strings | Non-empty, unique, sorted by code unit. Equals the role's ADR-0026 builder workflows (see below). |
| `core_commands` | list of strings | Non-empty, unique, sorted by code unit. Each entry is an ADR-0007 M0 command name with no flags or arguments, for example `prices set`. |
| `web` | boolean | `false` for all five M0 roles. |
| `effort` | string | `low`, `medium` or `high`. |
| `pack_budget_bytes` | integer | Positive. |

The M0 `workflows` values:
- `desk-lead`: `[setup, status, update]`;
- `strategist`: `[setup]`;
- `bookkeeper`: `[setup, update]`;
- `portfolio-analyst`: `[status]`;
- `compliance-checker`: `[setup, status, update]`.

**Format.** Block YAML. Every string is double-quoted; booleans and integers are plain. No anchors, aliases, tags or comments. The file is UTF-8 with no BOM and LF line ends. Double quotes are needed: the Compliance Checker's `job` holds `: `.

**Errors.** A missing key, an extra key, or a bad value fails CAP-034's test. CAP-039's reader refuses the kit and generates nothing.

**`core_commands`.** It states what the role's procedure runs. The core does not enforce it in M0. CAP-039 and CAP-040 may map it to per-role tool limits as an extra (design 12.4).

**Naming.** Keys are snake_case, like `pack_budget_bytes`, `as_of`, `budget_bytes` and `context_pack`. Values that are ids are kebab-case.

**Where it lives.** ADR-0028. ADR-0008 is the pack-budget ADR, not a kit ADR. ADR-0008 and ADR-0005 each gain a one-line pointer.

**Within the rules.** Design 18 "Left to the builder" covers exact file names and schemas.

## Ruling 2: the charter is capped at 6144 bytes (ADR-0028 decision 5)
- `kit/charter.md` may hold at most 6144 raw UTF-8 bytes. That is the top of the ADR-0008 estimate the Desk Lead and Compliance budgets were reasoned from.
- It is enforced by a CAP-034 unit test next to the front-matter test, with the limit as a named constant. The hand-off still records the measured size.
- Raising the cap is an ADR-0028 amendment, checked against both budgets.

**Within the rules.** Design 6.2 asks for "one short file". The cap is a test constant, not product behavior.

**Observation: `UNKNOWN - verify`.** The 12288-byte Desk Lead pack, minus the 1024-byte reserve and a 6144-byte charter, leaves 5120 bytes. That likely drops the owner profile. CAP-027 golden packs measure it. If the profile is dropped, the fix is a budget move under ADR-0008, not a raised cap.

## Ruling 3: ADR-0024 rule 5 and FEAT-007 status step 1
"Revert or adopt" is struck through in both. The step now says:
- Quote each finding (`errors[]`: code, file, hint).
- Offer `ledger adopt` only where that finding's hint offers it, which means the hint contains `capdesk ledger adopt`. "ledger adopt cannot record ..." is not an offer.
- The summary `warnings[]` hint is never the basis for an offer.
- An adopt still needs the owner's words (ADR-0012).
- For any other finding, offer only the hint's own remedy: restore from git, move a new file out, or make the file readable (gf-arch67 H1).
- The Desk Lead never edits, restores, moves or deletes a book file.

ADR-0024 Consequences gains one matching line.

**Within the rules.** It changes kit prose only. No code, exit or check order changes, and it brings ADR-0024 in line with ADR-0011 gf-arch58, gf-arch64 and gf-arch67.

## CAP-034 text changes (for BA/PM or the Orchestrator)
1. **Scope, role-files bullet.** After "(name, job, workflows, allowed core commands, web use, effort) plus `pack_budget_bytes` (ADR-0008)", add: "; the YAML keys are `name`, `job`, `workflows`, `core_commands`, `web`, `effort`, `pack_budget_bytes`, exactly these seven, per ADR-0028 (gf-arch71)".
2. **Criterion 1.** Replace the paragraph "The YAML key names for the 6 fields are `UNKNOWN - verify` ... Only `pack_budget_bytes` is named (ADR-0008)." with: "(gf-arch71) The keys are those of ADR-0028 decision 1. The test checks:
   - the exact key set, the types and the rules;
   - `name` equal to the file stem;
   - `workflows` equal to the M0 values in ADR-0028;
   - `web: false`;
   - every `core_commands` entry is in the ADR-0007 M0 command list, held as a constant in the test;
   - the lists are sorted and unique;
   - every string is double-quoted."
3. **Criterion 5, first sentence.** Replace "(stop, quote findings and hints, ask to revert or adopt with the owner's own words, resume the same run)" with "(stop, quote each finding's code, file and hint, ask the owner to take the remedy that finding's hint names with an adopt only on the owner's own words, resume the same run; ADR-0024 rule 5 as corrected in gf-arch71)". Append: "The summary `warnings[]` hint is never the basis for an adopt offer, and a hint reading `ledger adopt cannot record ...` is not an offer."
4. **New criterion 9.** "(gf-arch71, ADR-0028 decision 5) **Given** `kit/charter.md`, **when** the unit suite reads it as bytes, **then** its length is at most 6144."
5. **Test notes.** Replace "No hard cap is set. A size above 6144 bytes goes to the Architect as an observation, not as a test failure. Whether a cap is wanted is `UNKNOWN - verify`, for the Architect." with "(gf-arch71) The unit suite fails above 6144 bytes (ADR-0028, criterion 9). The measured size is still recorded in the hand-off."
6. **Dependencies, downstream line.** Change "and their front-matter keys" to "and their ADR-0028 front-matter keys".
7. **Readiness.** The line "Open, not a blocker ... (test notes)" becomes: "Resolved by gf-arch71 (ADR-0028): keys named; charter capped at 6144 bytes." Criteria count: 9.
8. **Trace.** Add ADR-0028 (gf-arch71).

## Follow-ups for other roles (no edit made)
- **CAP-039 (BA/PM, next re-check).** Name ADR-0028 in its scope: the reader uses the seven keys and refuses a kit that breaks them.
- **`memory-bank/30-architecture.md` ADR log (Orchestrator or Architect).** Add "Subtask gf-arch71: ADR-0028 kit role-file front-matter keys and charter cap".
