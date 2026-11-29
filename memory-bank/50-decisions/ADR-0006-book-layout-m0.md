# ADR-0006: Book layout and file formats for M0 (O-1, part 1)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). Covers only what M0 needs (design §17 M0). Later milestones add files and fields additively.

Amended by ADR-0009 (instrument master writer, setup order, `SLEEVE_IN_USE`), ADR-0010 (status-pack required blocks), ADR-0012 (owner approval records: the confirmation question in Consequences is answered there), ADR-0013 (manifest `status` values, `supersedes`, `outcome_reasons`), ADR-0014 (position `accounts[]`, `origin.source`, mapping file and order) and ADR-0015 (manual price corrections).

Amended 2026-11-27 (subtask gf-arch3) by owner decisions recorded in context `owner-decisions`. Decision 8: a refused import writes nothing, and `unknowns.yaml` is no longer written on refusal; the Generic CSV paragraph below is corrected in place. ADR-0016 adds a book `.gitattributes` to the layout. ADR-0017 adds `cash.excess_must_be_labelled` (optional, default false), the `monitoring` stale thresholds and materialised defaults to policy schema 1, and turns missing prices into derived coverage gaps. ADR-0018 lets one manual batch (`positions add`) touch several accounts and adds the `manual` origin. The edited sentences are marked "(gf-arch3)".

Amended 2026-11-27 (subtask gf-arch4). ADR-0020 defines `.capdesk/config.yaml` schema 1 and adds the manifest field `dispatch_forced`. ADR-0021 adds `runs/<id>/proposals/`, the manifest's `proposals[]`, the verdict entry fields, and the `compliance-verdict` front matter `items` and `gate`. The edited sentences are marked "(gf-arch4)".

Amended 2026-11-28 (Architect/Design, subtask gf-arch21). Ratifies Q1 and Q2 of the CAP-007 Tech Lead plan (context `cap-007`, note 20261128T213939Z-tech-lead-decision-0ac65d46), as the engineer built them (note 20261128T215952Z-software-engineer-observation-cf09e24a). The tree below is the M0 layout of a book. It is not the list of files `init` creates. A new paragraph, "(gf-arch21) What `init` writes", gives that list and the shape of `.capdesk/state.yaml`. No file format changes.

## Context

§9 fixes the separation of concerns and leaves file names and schemas to the builder. Invariant 2: position versions, imported files and valuation records are stored once, content-hashed, never rewritten. ADR-0003 needs every input a computed block refers to to be retrievable by its hash. FR-02: imports are all-or-nothing, unmapped rows go to unknowns, mappings are saved.

## Decision

**Layout created by `capdesk init` (M0 subset of §9).**

```
book/
  strategy.md            owner prose; the only file the owner may edit by hand
  strategy-digest.md     one page, submitted as an artifact
  profile.md             owner profile, submitted as an artifact
  policy.yaml            current policy (identical bytes to its file in policy/)
  policy/<NNNN>-<id16>.yaml        immutable policy versions
  instruments.yaml       instrument master
  positions/<NNNN>-<id16>.yaml     immutable position versions
  imports/<id16>.<ext>             raw imported files, immutable
  imports/mappings/<source>.yaml   saved symbol/ISIN → instrument mappings per source
  prices/<YYYY-MM-DD>.yaml         end-of-day closes and FX for that date
  unknowns.yaml          data the desk refused to guess
  reports/<kind>/<as-of>-<NNNN>.md submitted artifacts (status packs, verdicts)
  runs/<NNNN>-<workflow>/manifest.yaml  and  packs/<role>.md
  runs/<NNNN>-<workflow>/proposals/<kind>-<id16>.<ext>   pre-gate proposals, immutable (gf-arch4, ADR-0021)
  .capdesk/config.yaml   local settings, schema 1 (gf-arch4, ADR-0020)
  .capdesk/state.yaml    heads: current policy and position version ids
  .capdesk/ledger.jsonl  ADR-0004
  .capdesk/install.json  ADR-0005
  .capdesk/kit/          ADR-0005
  .capdesk/scratch/      agent drafting area; git-ignored, not ledgered
  .gitignore             contains .capdesk/scratch/ and .capdesk/lock
  .gitattributes         `* -text`: git never rewrites line endings of hashed files (gf-arch3, ADR-0016)
```

Directories for later milestones (`dossiers/`, `journal/`, `signals/`, `pipeline/`, `valuations/`, `drafts/`, …) are created by the milestone that first writes them.

**(gf-arch21) What `init` writes (CAP-007 plan Q1 and Q2).**
- **Ledgered in the genesis entry** (`seq: 1`), next to the ledger itself:
  - `.capdesk/config.yaml` (ADR-0020);
  - `.capdesk/state.yaml`;
  - `.gitattributes`;
  - `.gitignore`;
  - `instruments.yaml`, holding the empty list `[]`;
  - `unknowns.yaml`, holding the empty list `[]`.
- **Created empty and not ledgered:** `policy/`, `positions/`, `imports/mappings/`, `prices/`, `reports/`, `runs/` and `.capdesk/scratch/`. Git does not track empty directories. Every writer creates missing parent directories, so a clone that lacks them still works.
- **Not written by `init`.** Each of these either has no valid empty form or belongs to another command:
  - `strategy.md`, `strategy-digest.md` and `profile.md` (`artifact submit`);
  - `policy.yaml` and `policy/<NNNN>-<id16>.yaml` (`policy set`; `policy.yaml` must equal a stored version);
  - every file under `positions/`, `imports/`, `prices/`, `reports/` and `runs/` (their own commands);
  - `.capdesk/install.json` and `.capdesk/kit/` (`adapter generate`, ADR-0005).
- **`.capdesk/state.yaml`** holds exactly two keys, `policy` and `positions`.
  - Each value is a full `sha256:<64hex>` version id, or `null`. `init` writes both as `null`.
  - The names match the manifest's `policy` and `positions` fields, which also record `null` for a missing version (ADR-0013).
  - CAP-010 and CAP-015 move the heads.
- **Not layout files:** `.capdesk/lock` and the break guard `.capdesk/lock.break` (ADR-0004, gf-arch21). Both exist only while a command holds them.

**Identity.** A version id is `sha256:<64hex>` of the file bytes as the core wrote them. `<id16>` in a filename is its first 16 hex characters; `<NNNN>` is a zero-padded sequence giving the order (it widens past 9999). Readers resolve a full id by prefix and then check the full hash. Rewriting an existing content-addressed file with different bytes is refused (ADR-0004 step 3).

**policy.yaml (M0 schema 1).** Fields: `schema: 1`, `base_currency` (ISO 4217), `sleeves[] {id, target, vehicles?[] {instrument, weight}}`, `drift_band {abs_pp, rel_pct}`, `cash {floor, excess_must_be_labelled}`, `limits {position_max_at_cost, position_max_at_market, sector_max, country_max, non_base_currency_max}`. Rules: sleeve ids unique; targets in [0, 1] summing to 1 within 1e-9; vehicle weights summing to 1 within a sleeve; every vehicle instrument exists in `instruments.yaml`. Unknown keys are refused (catches typos, NFR-10). Later fields from §9.1 (contributions, rebalancing, valuation, challenger, sourcing, cadences, and the rest of monitoring) are added to schema 1 additively by their milestones; `schema` increments only on an incompatible change. (gf-arch3, ADR-0017) M0 additions: `cash.excess_must_be_labelled` is optional, default `false` (labels arrive in M1); an optional `monitoring {stale_price_days, stale_positions_days}` block, integers >= 0, defaults 7 and 45, the design §9.1 monitoring block cut to its two M0 fields. `policy set` stores every defaulted field explicitly, so a stored version never relies on a default. Writes go through `policy set <file>` (validate, store version, update `policy.yaml` and heads); the approval flow for policy changes is the decision journal (M1).

**instruments.yaml.** A list of `{id, name, type, currency, sleeve, isin?, symbol?, exchange?, exposures?}`. `type`: `etf | fund | stock | bond | cash`. `id` matches `[A-Z0-9][A-Z0-9._-]*`. `sleeve` must name a policy sleeve; a missing sleeve is an unknown, not an error. `exposures` (owner-confirmed, §18 look-through default): `{sector?, country?, currency?}`, each a map of name → share summing to 1; missing maps are coverage gaps in `compute`.

**Position version.**

```yaml
schema: 1
parent: sha256:<64hex>        # null for the first version
origin: { kind: import, account: ACC-1, file: sha256:<64hex>, mapping: generic-csv }   # or kind: manual | init
as_of: 2026-11-27
positions:                    # sorted by account, then instrument
  - { account: ACC-1, instrument: ETF-WORLD, quantity: "12.5", cost_basis: "1234.56", currency: EUR }
cash:                         # sorted by account, then currency
  - { account: ACC-1, currency: EUR, amount: "500.00" }
```

A full snapshot. An import is scoped to one account: it replaces that account's rows and carries the others forward (§9.2). (gf-arch3, ADR-0018) A manual batch (`positions add`) changes exactly the rows its entries name, in one or more accounts, carries every other row forward byte-identical, and records `origin: {kind: manual, accounts, file, format: trades}`. Decimal strings per ADR-0002.

**Generic CSV (M0).** RFC 4180, UTF-8 (a leading BOM is stripped), comma separator, `.` decimal point, header row required. Columns: `account` (required, must equal `--account`), `type` (`position` | `cash`), `instrument` or `isin` or `symbol` (at least one for a position row), `quantity`, `cost_basis` (total, in `currency`), `currency`, `amount` (cash rows). A position row maps by `instrument` id, then a saved mapping, then a unique ISIN, then a unique symbol. Any unmappable or invalid row refuses the whole import (exit 2) and lists every failing row with its line number. (gf-arch3, owner decision 8) A refused import writes nothing: no position version, no `imports/` file, no saved mapping and no `unknowns.yaml` entry (NFR-10 holds with no exception). Unmapped identifiers appear only in the result: the dry-run data and the errors, each with the exact command to add the instrument (ADR-0007 refusal contract). Semicolon separators and decimal commas are refused with a readable error in M0. The generic JSON shape (FR-02) is not M0 (design §17 M0: "positions (manual and CSV)"); when it comes, it is the same rows as a JSON array through the same mapper, in the milestone BA/PM assigns.

**Prices and FX.** `prices/<date>.yaml`: `{closes: [{instrument, close, currency, source}], fx: [{base, quote, rate, source}]}`, sorted. M0 writes only through `prices set` with `source: manual`. Adding an entry is allowed; changing an existing entry for the same instrument (or pair) and date is refused (`PRICE_CONFLICT`); corrections are decided with the price provider (M2). The **price selection** for an as-of is, per instrument in the position version, the latest close on or before the as-of, plus the FX rates needed to convert to `base_currency` on the same rule. Its id (ADR-0003 `prices=`) is the SHA-256 of the canonical JSON of that selection. (gf-arch3, ADR-0017) A missing price or rate is a coverage gap, reported by `compute` and by the `coverage` and `stale` blocks and never stored in `unknowns.yaml`; it is never a guess. A held instrument with no close on or before the as-of, or with no FX rate to the base currency, is unvalued and excluded from weights.

**unknowns.yaml.** A list of `{id, subject, field, reason, raised_in, first_seen}` sorted by `id`, where `id` = first 16 hex of SHA-256 of `subject + "\n" + field`. Entries leave when the data arrives. (gf-arch3) It holds gaps about data the book already holds and that a successful write recorded, such as an instrument with no sleeve (ADR-0009). It is never written by a refused command.

**Run manifest** (`runs/<NNNN>-<workflow>/manifest.yaml`, §9.5): `run`, `workflow`, `status` (`open | finished | failed`), `started_at`, `finished_at`, `as_of`, `profile`, `dispatch_mode` (`spawn | role-load`), `harness`, `model` (or `null`), `core_version`, `kit_version`, `policy`, `positions`, `prices`, `roles[] {role, pack, pack_bytes, omitted[]}`, `artifacts[] {path, kind, role}`, `verdicts[] {gate, artifact, verdict, reasons}`. Run ids are `<NNNN>-<workflow>`, sequential per book; no randomness. (gf-arch4) The manifest also has `dispatch_forced` (`true | false`, ADR-0020) and `proposals[] {kind, id, path}` (ADR-0021). (gf-arch12) A `mapping` entry also carries `source` (ADR-0025). Each `verdicts[]` entry is `{gate, artifact, items, verdict, reasons, record}`: `artifact` is the reviewed stored artifact path or `null`, `items` lists the reviewed proposals (empty for a review after submit), and `record` is the verdict artifact's own path.

**Artifacts.** Agents draft in `.capdesk/scratch/` and submit with `capdesk artifact submit <file> --kind <kind> --run <id> --role <role>`. M0 kinds: `strategy`, `strategy-digest`, `profile`, `status-pack`, `compliance-verdict`. Required front matter: `kind`, `run`, `role`, `as_of`, `context_pack` (the pack id the role read); a `compliance-verdict` also has `subject` (artifact path) and `verdict` (`PASS | FAIL`), and its submission appends to the manifest's `verdicts`. (gf-arch4, ADR-0021) A `compliance-verdict` carries exactly one of `subject` (a stored artifact) or `items` (proposals recorded in the same run), plus `gate` (`[a-z0-9-]+`, named by the kit workflow). `strategy` replaces `strategy.md`; the other kinds are stored under `reports/<kind>/`.

## Alternatives

- Full 64-hex filenames: unreadable listings for no integrity gain (the full hash is checked on read).
- A database file (SQLite): against §9 (plain files in git) and not diffable.
- Policy history only in git: verify must be able to recompute old blocks without reading git objects.
- Floats in data files: YAML float parsing and printing would make the stored value differ from the input text.

## Consequences

- Every block input is retrievable from the book alone.
- How the owner's confirmation of the first policy and profile is recorded in M0, before the decision journal exists in M1, is a behaviour question for the System Analyst (`UNKNOWN - verify`).
- The book format becomes costly to change after the first public release (M7). Until then it may change freely; afterwards each change needs a versioned migration (its command is decided then) and a new ADR.
- (gf-arch21) CAP-007 criterion 1's "every ADR-0006 M0 path" means the gf-arch21 list of what `init` writes. BA/PM names the paths in the criterion; this ADR edits no ticket.

## Rollback

Before M7: change the format, regenerate the example book and golden files, supersede this ADR. After M7: a versioned migration that writes new files and ledgers the change, never rewriting immutable inputs in place.

(gf-arch21) Before M7, adding a file to `init`'s genesis list means editing one list and regenerating the golden files. Books made earlier lack the file, so the command that owns it must create it when it is missing. That already holds for every file `init` does not write.
