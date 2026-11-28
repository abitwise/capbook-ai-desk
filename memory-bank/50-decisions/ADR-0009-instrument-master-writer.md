# ADR-0009: Instrument master writer (`instruments set`)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch2). Amends ADR-0006 (instruments.yaml, setup order) and ADR-0007 (command list). Answers System Analyst question SA-Q27 (context `gf-analysis`).

Pointer (Architect/Design, subtask gf-arch22, 2026-11-28). ADR-0026 (gf-arch22), item 4, places `NO_CHANGE` last in group 5. Inside a run, a `NO_CHANGE` apply gives no `VERDICT_REQUIRED`. A `NO_CHANGE` dry run with `--run` records no proposal, and `data.proposal` is `null`. The text below is not edited.

Pointer (Architect/Design, subtask gf-arch25, 2026-11-28). ADR-0026 (gf-arch25) sets the codes of the policy check. On `policy validate` and `policy set`, the "both directions" below are `INSTRUMENT_UNKNOWN` for a vehicle instrument missing from the master and `SLEEVE_IN_USE` for an instrument sleeve the policy lacks. `SLEEVE_IN_USE` applies also at setup, when the sleeve was never in any policy. `SLEEVE_UNKNOWN` is used only by `instruments set`. `SLEEVE_IN_USE` gives one error per instrument, with `file: instruments.yaml` and `field: [i].sleeve`, and the pairs go in `data.sleeves_in_use[]`. The text below is not edited.

## Context

ADR-0007 lists no command that writes `instruments.yaml`, but M0 needs one in two places. In setup, the instrument entries drafted with the policy must reach the book. In update, an import refused for an unknown symbol (ADR-0006) can only proceed once the owner adds the instrument. The core is the only writer of the book (§9). Under `monitor`, instruments may not change (§10.4, NFR-04). An instrument with no sleeve is an unknown, not an error (§9.1, ADR-0006).

Validation also has a circular dependency. ADR-0006 requires every policy vehicle to exist in `instruments.yaml`, and every instrument `sleeve` to name a policy sleeve. At setup neither file exists yet, so neither can be validated alone.

## Decision

**Command.** `capdesk instruments set <file> [--dry-run] --approval <text> | --approval-file <path>`. The approval flags are covered in ADR-0012.
- `<file>` holds a YAML list of instrument entries in the ADR-0006 shape. It is a **partial upsert**: an entry whose `id` is new is added, and an entry whose `id` exists replaces that entry whole. Entries not named in the file are carried forward unchanged. M0 has no delete. The core writes the full new `instruments.yaml`, sorted by `id`. Agents never copy the whole master to change one entry.
- `--dry-run` writes nothing. It returns the added and changed ids with a field-level diff, plus the unknowns the write would add or clear.
- A merged result identical to the current master returns `NO_CHANGE` as a warning, exits 0 and writes nothing.
- The change set is one ledger entry: `instruments.yaml`, plus `unknowns.yaml` when the sleeve unknowns change (below). The whole set is validated before anything is written (ADR-0004 step 3). Any failure gives exit 2 and leaves the book unchanged (NFR-10).
- Profile: `interactive` only. `readonly` gives `PROFILE_DENIED`, and so will `monitor` in M2.

**Validation, applied to the merged master.** Each entry is checked against the ADR-0006 schema, and unknown keys are refused. `id`s are unique, and `isin` is unique across the master when present. Exposure maps each sum to 1 within 1e-9. The cross-file rules are:
- If a policy head exists, every `sleeve` present names a policy sleeve (`SLEEVE_UNKNOWN`, exit 2). Every policy vehicle instrument must still exist after the merge, which always holds because M0 has no delete.
- If no policy head exists (setup, before `policy set`), `sleeve` values are checked for syntax only and the result carries the warning `SLEEVES_UNCHECKED`. `policy set` then checks both directions (below).

**Sleeve unknowns.** For each instrument without a `sleeve`, the same change set ensures an unknown `{subject: "instrument:<id>", field: "sleeve"}` exists in `unknowns.yaml`, with its ADR-0006 derived id. When a later `instruments set` supplies the sleeve, that unknown is removed in the same change set. This is a successful write, so it does not depend on how BA/PM resolves the refused-import contradiction (SA-Q1). Whether missing exposure maps also become queued unknowns, rather than only coverage gaps in `compute` (ADR-0006), is a behaviour call for BA/PM: `UNKNOWN - verify`.

**Policy side (amends ADR-0006 policy rules).** `policy set` and `policy validate` also refuse a policy that drops or renames a sleeve still named by an instrument (`SLEEVE_IN_USE`, naming the instruments). `policy validate <file> --instruments <draft>` validates the policy against the current master merged with the draft upsert, without writing anything. Setup uses this to check the policy and instrument drafts as a pair before the owner sees them.

**Setup order (amends ADR-0006).** Draft both files in scratch, run `policy validate <policy> --instruments <instruments>`, then pass owner gate 1. After that, `instruments set` (warns `SLEEVES_UNCHECKED`), then `policy set`, which checks both directions. Each write carries its own approval record (ADR-0012).

**Update route after a refused import.** Draft the entry in scratch, run `instruments set <draft> --dry-run`, get the owner's confirmation, run `instruments set <draft> --approval …`, then re-run the import dry run. The row now maps by unique ISIN or symbol (ADR-0006 mapping order). A broker symbol that differs from the master's is bound with `--map` on the import instead (ADR-0014).

**Versioning.** `instruments.yaml` stays a single mutable file, as in ADR-0006. It is not a content-addressed version series. Blocks that read it carry a derived `instruments=` ref (ADR-0010), so a later change is reported, not hidden.

## Alternatives

- **A versioned series** (`instruments/<NNNN>-<id16>.yaml` with a head, like policy). This would allow exact recomputation of old blocks after a master change. It was rejected for M0 because a derived ref plus git history covers auditability (ADR-0010) and the series adds a directory, a head and a reader. It can be revisited before M7 if old-artifact recomputation becomes a requirement.
- **Full-file replace** (`instruments set` takes the whole master). Rejected: agents would copy the whole master to change one entry, which risks silent edits to entries the owner did not review.
- **Separate `instruments add` and `instruments update` commands.** Rejected: one upsert with a dry-run diff shows the owner exactly what changes, with fewer verbs.
- **Hand edit plus `ledger adopt`.** Rejected: it bypasses validation and the sleeve-unknowns sync, and ADR-0011 makes `instruments.yaml` not adoptable.
- **A joint `policy set --instruments`.** One command would close the circularity, but it couples two items the owner confirms separately and gives each approval record two subjects. Rejected in favour of the warning plus the two-way check in `policy set`.

## Consequences

- Setup and the refused-import route both have a core writer, and the Bookkeeper's "instrument entries, with unknown fields queued" (§6.3) maps onto one command.
- Between `instruments set` and `policy set` at setup, the book briefly holds instruments whose sleeves are unchecked. Nothing can compute in that window because no policy head exists.
- An owner's hand edit of `instruments.yaml` blocks writes (ADR-0011). The remedy is to copy the edit to scratch, revert, and run `instruments set`. The Desk Lead guides this.
- Tests needed: upsert merge, `NO_CHANGE`, sleeve unknown added and removed, `SLEEVE_UNKNOWN`, `SLEEVE_IN_USE`, the `SLEEVES_UNCHECKED` path, a `readonly` denial, and exit 2 with an unchanged book on every refusal.

## Rollback

Before M7: change the command or switch to a versioned series, regenerate the golden files, and supersede this ADR. The ledger keeps every past `instruments.yaml` hash, and git keeps the bytes.
