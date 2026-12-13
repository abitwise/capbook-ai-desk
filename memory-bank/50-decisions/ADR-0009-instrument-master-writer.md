# ADR-0009: Instrument master writer (`instruments set`)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch2). Amends ADR-0006 (instruments.yaml, setup order) and ADR-0007 (command list). Answers System Analyst question SA-Q27 (context `gf-analysis`).

Pointer (Architect/Design, subtask gf-arch22, 2026-11-28). ADR-0026 (gf-arch22), item 4, places `NO_CHANGE` last in group 5. Inside a run, a `NO_CHANGE` apply gives no `VERDICT_REQUIRED`. A `NO_CHANGE` dry run with `--run` records no proposal, and `data.proposal` is `null`. The text below is not edited.

Pointer (Architect/Design, subtask gf-arch25, 2026-11-28). ADR-0026 (gf-arch25) sets the codes of the policy check. On `policy validate` and `policy set`, the "both directions" below are `INSTRUMENT_UNKNOWN` for a vehicle instrument missing from the master and `SLEEVE_IN_USE` for an instrument sleeve the policy lacks. `SLEEVE_IN_USE` applies also at setup, when the sleeve was never in any policy. `SLEEVE_UNKNOWN` is used only by `instruments set`. `SLEEVE_IN_USE` gives one error per instrument, with `file: instruments.yaml` and `field: [i].sleeve`, and the pairs go in `data.sleeves_in_use[]`. The text below is not edited.

Amended 2026-11-30 (Architect/Design, subtask gf-arch76). Answers design items D2 and D3 of the CAP-011 Tech Lead plan (context `cap-011`, note 20261130T212127Z-tech-lead-decision-8f1ed072). Three paragraphs are added after "Sleeve unknowns": "The unknown entries `instruments set` writes" (D2), "Reading `unknowns.yaml`" and "The `unknowns.yaml` bound" (D3). Alternatives, Consequences and Rollback each gain entries. All are marked "(gf-arch76)". The codes are in ADR-0026 (gf-arch76); no new code. The bound narrows what `instruments set` accepts, so its lines are marked "(gf-arch76, owner-approved 2026-11-30)" and are not built until the owner approves (owner item U1 in the gf-arch76 note). The "Sleeve unknowns" paragraph's `UNKNOWN - verify` on exposure maps is answered: BA/PM queues them (context `gf-tickets`; CAP-011 scope and criterion 3).

Pointer (Architect/Design, subtask cap-128-arch, 2026-12-13). `id`s are unique in the ADR-0006 instruments schema, and the master read refuses a book master that repeats one (ADR-0006 cap-128-arch). So `instruments set` and its dry run refuse such a book at step 1 with that one `FILE_MODIFIED`. Before CAP-128 the dry run did not refuse: the repeated-id check below runs over the draft's entries, and a book entry the draft does not name was carried as read (code read at c40002d3, not probed). With a unique book master, the merged master is unique by construction (ADR-0006 Consequences, cap-128-arch). The text below is not edited.

Pointer (Architect/Design, subtask cap086-arch, 2026-12-13). Owner-approved 2026-12-13 (note 39721050). A replaced entry may change `currency` when recorded closes exist. Closes keep their own `currency`, and ADR-0017 (gf-arch8) values each close in it. The owner sees the change as `fields: currency` in the diff they approve. After such a change, `ledger adopt` of a hand addition to a date file that holds an older close of that instrument is refused with `CURRENCY_MISMATCH` at that close (ADR-0011 gf-arch53 stage 5). The remedy is `capdesk prices set`. To model a new listing in another currency, add a new instrument id. The text below is not edited.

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

(gf-arch76) **The unknown entries `instruments set` writes** (CAP-011 D2).
- **Which entries.** After the write, the entries of `unknowns.yaml` whose `subject` starts with `instrument:` are exactly the gaps of the merged master. For each master entry there is one unknown for `sleeve` when it is absent or `null`, and one for each of `exposures.sector`, `exposures.country` and `exposures.currency` that is absent. The set is computed over the whole merged master, not only over the input's entries. Entries with any other `subject` are carried forward unchanged; M0 writes none.
- **Values.** `id` follows ADR-0006: the first 16 hex of SHA-256 of `subject + "\n" + field`. The other keys are:
  - `subject`: `instrument:<id>`.
  - `field`: `sleeve`, `exposures.sector`, `exposures.country` or `exposures.currency`.
  - `reason`: `not in the instrument entry`. It is fixed ASCII, one text for all four fields, with no input text.
  - `raised_in`: `instruments set`, the writer's ledger `command` value (ADR-0004). It is never the run id, which the ledger entry already holds. So the same book and input give the same bytes with or without `--run`.
  - `first_seen`: the `seq` of the ledger entry whose change set added the unknown, an integer of 2 or more (`init` is `seq` 1).
- **Why a ledger `seq`, not a date.** `instruments set` takes no `--as-of`. The core never reads the clock, and the injected `now` is for audit timestamps only (ADR-0002 rule 1). The `seq` is in the book and deterministic. It names the ledger entry, whose `at` and git commit (`Capdesk-Ledger-Seq` trailer, ADR-0004) give the time.
- **Carried forward.** An entry whose gap stays open is kept byte-identical: its `reason`, `raised_in` and `first_seen` do not change, even when its instrument is replaced whole. An entry whose gap closes is removed. If the gap opens again later, it gets a new entry with the new `seq`.
- **Seq source.** The apply reads the ledger's last `seq` under the book lock, in the build, and adds 1. The dry run lists the unknowns it would add without `first_seen`, because only the apply fixes the `seq`. It lists the ids it would clear.
- **Form.** Written through `stringifyBook`, with keys in the ADR-0006 order `id`, `subject`, `field`, `reason`, `raised_in`, `first_seen`, and the list sorted by `id` with `byCodeUnit`. An empty list is `[]`, as `init` writes it. `unknowns.yaml` is in the change set only when its bytes change.

(gf-arch76) **Reading `unknowns.yaml`.** Every reader, from `instruments set` (CAP-011) on, reads it as `readInstruments` reads the master (CAP-010). It reads through the book read (ADR-0004 gf-arch24, never through a link) with (gf-arch76, owner-approved 2026-11-30) the bound below. Then come UTF-8, `parseBook` (P4 included) and the schema. The schema is a list of strict maps with exactly the six keys:
- `id`: 16 lowercase hex, strictly ascending in `byCodeUnit` order;
- `subject`, `field`, `reason` and `raised_in`: non-empty strings;
- `first_seen`: a safe integer of 1 or more.

Any fault is one error with `file: unknowns.yaml` and no `field` or `line` (ADR-0026 gf-arch76 rows), with one of these fixed messages:

| Fault | Code | Message |
|---|---|---|
| missing | `FILE_MISSING` | `the unknowns list is missing` |
| not a regular file | `FILE_MODIFIED` | `the unknowns list is not a regular file` |
| (gf-arch76, owner-approved 2026-11-30) larger than 16777216 bytes, never decoded or parsed | `FILE_MODIFIED` | `the unknowns list is larger than 16777216 bytes` |
| cannot be read | `FILE_MODIFIED` | `the unknowns list cannot be read (<ERRNO>)` |
| not UTF-8 | `FILE_MODIFIED` | `the unknowns list is not valid UTF-8` |
| over the parse-work budget | `FILE_MODIFIED` | `the unknowns list needs more parse work than the limit allows` |
| does not parse | `FILE_MODIFIED` | `the unknowns list is not valid YAML` |
| fails the schema | `FILE_MODIFIED` | `the unknowns list does not fit the unknowns schema` |

`instruments set` reads it among its book reads, right after `instruments.yaml`. A fault is the sole error, as for the master (ADR-0026 gf-arch25 C5). NFR-15: the master and the unknowns list are parsed one after the other. The first file's parsed document is released before the second parse; only the plain values are kept.

(gf-arch76, owner-approved 2026-11-30) **The `unknowns.yaml` bound** (CAP-011 D3).
- **Why.** No read bound, write cap or parse-work rule covered `unknowns.yaml`. Each master entry can add 4 unknowns of about 183 bytes each in the canonical form, so the list can be about 17 times the size of a minimal flow-style input. Measured (gf-arch76, yaml 2.9.1, Node 26.12.1):
  - one 1 MiB flow-style input of 24416 minimal entries on a fresh book builds a 17500944-byte `unknowns.yaml`;
  - a master at the gf-arch57 limit of minimal entries (205676) implies 822704 unknowns, 151391260 bytes (144.4 MiB);
  - a canonical file of 16776707 bytes (91580 entries) parses in a `--max-old-space-size=1536` child, at 978 MiB maxRSS in 10.6 s.
- **Rule.** Every reader of `unknowns.yaml` names the bound 16777216 bytes (`VERSION_FILE_MAX_BYTES`, imported, never a second literal). A larger file is refused as in the table above. `instruments set` does not write an `unknowns.yaml` larger than the bound. It refuses such a write with `VERSION_TOO_LARGE`, check 3 of ADR-0026 (gf-arch76), on the dry run and the apply alike, and nothing is written. Exactly 16777216 bytes is accepted. There is no parse-work check on this write (ADR-0026 gf-arch76: the byte check always binds first).
- **What it refuses.** A write whose merged master has more gaps than fit. That is about 22900 instruments with all four gaps (91580 entries, 16776707 bytes measured), and more with fewer gaps. A write that only fills gaps never grows the list, so the remedy, giving the missing fields, is always accepted.
- No new constant. The cap reuses the master's bound and code.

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
- (gf-arch76) **`first_seen` as a date** (the injected `now`, or an `--as-of` added to `instruments set`). Rejected. `now` would put a clock value into book data, which ADR-0002 rule 1 reserves for audit timestamps. An `--as-of` would be a flag the owner must fill in for no computed result. The ledger `seq` points at the same time through the ledger entry.
- (gf-arch76) **`raised_in` as the run id.** Rejected. The same book and input would give different bytes with and without `--run`, and the ledger entry already records the run.
- (gf-arch76) **A `reason` text per field.** Rejected. `field` already names what is missing, and one fixed text keeps every entry the same shape.
- (gf-arch76) **Derive the instrument gaps on read and store none** (as ADR-0017 does for missing prices). This needs no bound, because the master is already bounded. Not chosen. It reverses this ADR's sleeve unknowns, the BA/PM exposure decision, CAP-011 criteria 2 and 3 and the design's "instrument entries, with unknown fields queued" (§6.3), to guard against a size no real book reaches. It is the owner's option B on U1 (gf-arch76 note).
- (gf-arch76) **A smaller bound for `unknowns.yaml`, or an entry-count cap.** Rejected. Either one is a second constant. The 16 MiB bound is the one every book file already has, and a file of that size parses within NFR-15 (measured above). The reader bounds bytes, so the writer caps bytes.
- (gf-arch76) **No bound** (U1 declined with no option B). Rejected. One 1 MiB input can build an unknowns list that no later read is sized for. A book can reach about 144 MiB of unknowns, and its next reader aborts on heap (NFR-15).

## Consequences

- Setup and the refused-import route both have a core writer, and the Bookkeeper's "instrument entries, with unknown fields queued" (§6.3) maps onto one command.
- Between `instruments set` and `policy set` at setup, the book briefly holds instruments whose sleeves are unchecked. Nothing can compute in that window because no policy head exists.
- An owner's hand edit of `instruments.yaml` blocks writes (ADR-0011). The remedy is to copy the edit to scratch, revert, and run `instruments set`. The Desk Lead guides this.
- Tests needed: upsert merge, `NO_CHANGE`, sleeve unknown added and removed, `SLEEVE_UNKNOWN`, `SLEEVE_IN_USE`, the `SLEEVES_UNCHECKED` path, a `readonly` denial, and exit 2 with an unchanged book on every refusal.
- (gf-arch76) CAP-011 builds the `unknowns.yaml` reader and the sync. BA/PM words the criteria; this ADR edits no ticket.
  - Criteria 2 and 3 gain the entry values: `reason`, `raised_in`, and `first_seen` equal to the new ledger entry's `seq`.
  - A carried-forward case: setting the instrument again, still with no sleeve but with a new `name`, leaves its unknown byte-identical, `first_seen` included.
  - A dry-run case: the list to add has no `first_seen`.
  - A `--run` case: the bytes are equal with and without `--run`.
  - Reader cases, one per row of the reading table.
  - (gf-arch76, owner-approved 2026-11-30) Once U1 is approved: the check 3 refusal and the 16777217-byte read case (ADR-0026 gf-arch76 Consequences).
  - Criterion 18 (NFR-15) also places `unknowns.yaml` at its largest accepted size, built through the core writer, next to the largest master.
- (gf-arch76) Later readers of `unknowns.yaml` (for example the Desk Lead pack's open-unknowns count, CAP-028; the `unknowns=` ref, CAP-030; the inbox, CAP-046) use the same reader. They add no second schema.

## Rollback

Before M7: change the command or switch to a versioned series, regenerate the golden files, and supersede this ADR. The ledger keeps every past `instruments.yaml` hash, and git keeps the bytes.

(gf-arch76) The entry values change before M7 by an amendment here, plus the CAP-011 tests and golden files. Entries already written keep their values, because open entries are carried forward byte-identical; a later reader must accept both forms, or the change ships with a one-time rewrite in the same change set. Removing the `unknowns.yaml` bound needs the owner and reopens the NFR-15 gap above. The refusal writes nothing, so no book data changes.
