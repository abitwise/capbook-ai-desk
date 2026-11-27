# ADR-0006: Book layout and file formats for M0 (O-1, part 1)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch). Covers only what M0 needs (design §17 M0). Later milestones add files and fields additively.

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
  .capdesk/config.yaml   local settings
  .capdesk/state.yaml    heads: current policy and position version ids
  .capdesk/ledger.jsonl  ADR-0004
  .capdesk/install.json  ADR-0005
  .capdesk/kit/          ADR-0005
  .capdesk/scratch/      agent drafting area; git-ignored, not ledgered
  .gitignore             contains .capdesk/scratch/ and .capdesk/lock
```

Directories for later milestones (`dossiers/`, `journal/`, `signals/`, `pipeline/`, `valuations/`, `drafts/`, …) are created by the milestone that first writes them.

**Identity.** A version id is `sha256:<64hex>` of the file bytes as the core wrote them. `<id16>` in a filename is its first 16 hex characters; `<NNNN>` is a zero-padded sequence giving the order (it widens past 9999). Readers resolve a full id by prefix and then check the full hash. Rewriting an existing content-addressed file with different bytes is refused (ADR-0004 step 3).

**policy.yaml (M0 schema 1).** Fields: `schema: 1`, `base_currency` (ISO 4217), `sleeves[] {id, target, vehicles?[] {instrument, weight}}`, `drift_band {abs_pp, rel_pct}`, `cash {floor, excess_must_be_labelled}`, `limits {position_max_at_cost, position_max_at_market, sector_max, country_max, non_base_currency_max}`. Rules: sleeve ids unique; targets in [0, 1] summing to 1 within 1e-9; vehicle weights summing to 1 within a sleeve; every vehicle instrument exists in `instruments.yaml`. Unknown keys are refused (catches typos, NFR-10). Later fields from §9.1 (contributions, rebalancing, valuation, challenger, sourcing, cadences, monitoring) are added to schema 1 additively by their milestones; `schema` increments only on an incompatible change. Writes go through `policy set <file>` (validate, store version, update `policy.yaml` and heads); the approval flow for policy changes is the decision journal (M1).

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

A full snapshot. An import or a manual change is scoped to one account: it replaces that account's rows and carries the others forward (§9.2). Decimal strings per ADR-0002.

**Generic CSV (M0).** RFC 4180, UTF-8 (a leading BOM is stripped), comma separator, `.` decimal point, header row required. Columns: `account` (required, must equal `--account`), `type` (`position` | `cash`), `instrument` or `isin` or `symbol` (at least one for a position row), `quantity`, `cost_basis` (total, in `currency`), `currency`, `amount` (cash rows). A position row maps by `instrument` id, then a saved mapping, then a unique ISIN, then a unique symbol. Any unmappable or invalid row refuses the whole import (exit 2) and lists every failing row with its line number; unmapped identifiers are recorded in `unknowns.yaml` and the dry-run result. Semicolon separators and decimal commas are refused with a readable error in M0. The generic JSON shape (FR-02) is not M0 (design §17 M0: "positions (manual and CSV)"); when it comes, it is the same rows as a JSON array through the same mapper, in the milestone BA/PM assigns.

**Prices and FX.** `prices/<date>.yaml`: `{closes: [{instrument, close, currency, source}], fx: [{base, quote, rate, source}]}`, sorted. M0 writes only through `prices set` with `source: manual`. Adding an entry is allowed; changing an existing entry for the same instrument (or pair) and date is refused (`PRICE_CONFLICT`); corrections are decided with the price provider (M2). The **price selection** for an as-of is, per instrument in the position version, the latest close on or before the as-of, plus the FX rates needed to convert to `base_currency` on the same rule. Its id (ADR-0003 `prices=`) is the SHA-256 of the canonical JSON of that selection. A missing price or rate is an unknown and a coverage gap, never a guess.

**unknowns.yaml.** A list of `{id, subject, field, reason, raised_in, first_seen}` sorted by `id`, where `id` = first 16 hex of SHA-256 of `subject + "\n" + field`. Entries leave when the data arrives.

**Run manifest** (`runs/<NNNN>-<workflow>/manifest.yaml`, §9.5): `run`, `workflow`, `status` (`open | finished | failed`), `started_at`, `finished_at`, `as_of`, `profile`, `dispatch_mode` (`spawn | role-load`), `harness`, `model` (or `null`), `core_version`, `kit_version`, `policy`, `positions`, `prices`, `roles[] {role, pack, pack_bytes, omitted[]}`, `artifacts[] {path, kind, role}`, `verdicts[] {gate, artifact, verdict, reasons}`. Run ids are `<NNNN>-<workflow>`, sequential per book; no randomness.

**Artifacts.** Agents draft in `.capdesk/scratch/` and submit with `capdesk artifact submit <file> --kind <kind> --run <id> --role <role>`. M0 kinds: `strategy`, `strategy-digest`, `profile`, `status-pack`, `compliance-verdict`. Required front matter: `kind`, `run`, `role`, `as_of`, `context_pack` (the pack id the role read); a `compliance-verdict` also has `subject` (artifact path) and `verdict` (`PASS | FAIL`), and its submission appends to the manifest's `verdicts`. `strategy` replaces `strategy.md`; the other kinds are stored under `reports/<kind>/`.

## Alternatives

- Full 64-hex filenames: unreadable listings for no integrity gain (the full hash is checked on read).
- A database file (SQLite): against §9 (plain files in git) and not diffable.
- Policy history only in git: verify must be able to recompute old blocks without reading git objects.
- Floats in data files: YAML float parsing and printing would make the stored value differ from the input text.

## Consequences

- Every block input is retrievable from the book alone.
- How the owner's confirmation of the first policy and profile is recorded in M0, before the decision journal exists in M1, is a behaviour question for the System Analyst (`UNKNOWN - verify`).
- The book format becomes costly to change after the first public release (M7). Until then it may change freely; afterwards each change needs a versioned migration (its command is decided then) and a new ADR.

## Rollback

Before M7: change the format, regenerate the example book and golden files, supersede this ADR. After M7: a versioned migration that writes new files and ledgers the change, never rewriting immutable inputs in place.
