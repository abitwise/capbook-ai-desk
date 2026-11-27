# ADR-0018: `positions add` — a confirmed batch of owner-stated trades becomes one position version

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch3), except the partial-sell cost-basis rule, which waits for the owner (see Decision 6). Records owner decision 12 of 2026-11-27 (context `owner-decisions`, note 20261127T215026Z-orchestrator-decision-66aefe35), which answers System Analyst SA-Q8. Fixes the `positions add` flags that ADR-0007 left to the ticket (CAP-020). Amends ADR-0006 (manual change scope, version `origin`) and ADR-0002 rule 5 (exact decimal arithmetic for values the core stores).

Amended 2026-11-27 (Architect/Design, subtask gf-arch8). The owner chose **average cost** for a partial sell (second decision set, item 3A, context `owner-decisions`, note 20261127T224416Z-orchestrator-decision-1ca3a5ae). Decision 6 is now decided, with the rounding rule below, and the whole ADR is accepted. CAP-020 is no longer blocked on it. The edited text is marked "(gf-arch8)".

Amended 2026-11-27 (Architect/Design, subtask gf-arch6), answering System Analyst SA-Q34 (context `gf-analysis3`). The `AS_OF_BEFORE_HEAD` check in Decision 4 now compares `--as-of` with each touched account's `accounts[].as_of`, not with the head's top-level `as_of`. Decision 7 states what the top-level `as_of` means. The edited sentences are marked "(gf-arch6)".

Amended 2026-11-27 (Architect/Design, subtask gf-arch13). Decision 2 names the codes for a figure that fails the pattern or its range, which this ADR left unnamed. They are the generic cell codes ratified in ADR-0026 (gf-arch13). The edited text is marked "(gf-arch13)". No new code.

## Context

FR-03: a position change described in conversation becomes a new position version. Invariant 7: agents do no arithmetic. ADR-0014 already binds the dry run to the apply with `--expect-head`, and ADR-0012 gates the apply behind an owner approval.

The owner decided on 2026-11-27. The owner supplies quantity, price, fees and currency. The core computes the cash change, and the agent only transcribes. Partial sells are allowed. One confirmed batch makes one position version.

A computed cash change is the first figure the core **stores** that nobody typed in. ADR-0002 computes in binary64 and rounds only at display. That is fine for reported figures, but it would put float error into an immutable record. In binary64, `5 × 101.23` is `506.15000000000003`, not `506.15`, and `7 × 19.99` is `139.92999999999998`, not `139.93`.

## Decision

**1. Command.**

```
capdesk positions add <file> [--dry-run] [--expect-head <id|none>]
                             [--approval <text> | --approval-file <path>] [--as-of <date>]
```

- `<file>` is a trade batch, drafted by the agent in `.capdesk/scratch/` from the owner's words.
- `--dry-run` writes nothing and returns `data.head` (ADR-0014).
- Apply requires `--expect-head` (a mismatch gives `HEAD_MOVED`) and an approval (ADR-0012, `APPROVAL_REQUIRED`).
- Profile: `interactive` only (`readonly` gives `PROFILE_DENIED`; `monitor` will too, NFR-04).
- `--as-of` and `--json` are the global flags of ADR-0007.

**2. Batch file (schema 1).** The batch file is untrusted input, parsed against its schema only (NFR-14).

```yaml
schema: 1
entries:                      # applied in this order
  - { action: buy,        account: ACC-1, instrument: ETF-WORLD, quantity: "5",   price: "101.23", fees: "1.00", currency: EUR }
  - { action: sell,       account: ACC-1, instrument: ETF-EM,    quantity: "2",   price: "40.10",  fees: "0.50", currency: EUR }
  - { action: deposit,    account: ACC-1, amount: "1000.00", currency: EUR }
  - { action: withdrawal, account: ACC-2, amount: "200.00",  currency: USD }
```

- `action` is `buy`, `sell`, `deposit` or `withdrawal`. Unknown keys are refused.
- Every figure is a **quoted decimal string** matching the ADR-0002 pattern. A YAML number is refused with `DECIMAL_STRING_REQUIRED`, so YAML float parsing can never change a figure the owner stated.
- Ranges: `quantity` > 0, `price` > 0, `fees` ≥ 0, `amount` > 0. `currency` is ISO 4217.
- (gf-arch13) A quoted figure that fails the ADR-0002 rule 5 pattern (for example `"1,5"`) is refused with `DECIMAL_INVALID`. A figure outside its range is refused with `VALUE_INVALID` and a message stating the range. Each error has `field: entries[i].<field>`. A figure is checked for range only after it passes the pattern, and the range is decided on the string, never through a number (ADR-0026, "Sign of imported figures").
- `deposit` and `withdrawal` move cash with no computation. They are in schema 1 so that a buy funded by new money can be recorded without negative cash. BA/PM may schedule them in a later ticket without changing the schema.

**3. What the core computes.** The core computes with exact decimal arithmetic (Decision 5).
- `gross = quantity × price`.
- `buy`:
  - cash(account, currency) decreases by `gross + fees`;
  - the position's quantity increases by `quantity`;
  - its `cost_basis` increases by `gross + fees`. A position not held in that account is created.
- `sell`:
  - cash(account, currency) increases by `gross − fees`;
  - the quantity decreases by `quantity`;
  - a position sold to zero is removed. A partial sell's remaining cost basis follows Decision 6.
- `deposit` increases cash by `amount`, and `withdrawal` decreases it.
- A cash row the batch needs but the account lacks is created at `0`.
- The entries apply in file order, so a sell may draw on a buy earlier in the same batch.

**4. Validation.** The whole batch is validated against the head before anything is written. Every failing entry is listed as `entries[i].<field>`, with exit 2 and the book unchanged (NFR-10).
- `INSTRUMENT_UNKNOWN`: the instrument is not in the master. The hint gives the exact `capdesk instruments set <file> --dry-run` command (ADR-0009), as for a refused import (ADR-0007).
- `ACCOUNT_UNKNOWN`: the account is not in the head. Accounts come into being through `positions import`, and the hint says so. This catches a mistyped account, which would otherwise create a phantom account.
- `CURRENCY_MISMATCH`: the entry currency differs from the instrument's master currency, or from the currency of the held position row. Price and cost basis are in the instrument's currency. A trade settled from cash in another currency through broker FX cannot be expressed in M0 and is corrected by the next import (open item below).
- `POSITION_NOT_HELD`: a sell of an instrument the account does not hold at that point in the batch. `QUANTITY_EXCEEDS_HELD`: a sell larger than the quantity held then.
- `TRADES_EMPTY`: no entries. ~~`AS_OF_BEFORE_HEAD`: `--as-of` is earlier than the head version's `as_of`.~~ (gf-arch6) `AS_OF_BEFORE_HEAD`: `--as-of` is earlier than the `accounts[].as_of` (ADR-0014) of an account the batch touches. Every entry's account counts as touched, deposits and withdrawals included. There is one error per such account, naming the account and its date, with `field: entries[i].account` for the first entry that touches it. The same date is allowed. Reasons:
  - An account's `accounts[].as_of` is the date of its last full snapshot, an import. A trade dated before it is already in the broker's figures, so applying it would count it twice.
  - The head's top-level `as_of` can be another account's later import date (ADR-0014). Comparing with it would refuse a late-recorded trade in an untouched-since account that is perfectly valid.
  - Allowing the same date is an Architect default: the owner states whether the trade is in that day's snapshot. BA/PM may make it a refusal.
- `CASH_NEGATIVE` is a **warning** (exit 0), shown in the dry run for the owner to confirm. It is not a refusal, because brokers allow overdrafts and margin, and the core does not second-guess the owner's statement. This is an Architect default, and BA/PM may make it a refusal.

**5. Exact arithmetic for stored values (amends ADR-0002 rule 5).** A value the core writes into a book record is computed exactly on decimal strings by `src/core/model/decimal.ts`. It uses the built-in `BigInt` as scaled integers and adds no dependency. The operations are add, subtract, multiply and compare. A result keeps its natural scale: the larger scale for add and subtract, the sum of scales for multiply. So `5 × 101.23 + 1.00` is `"507.15"` (binary64 gives `507.15000000000003`), and `12.5 × 101.23` is `"1265.375"`. Nothing is rounded, because rounding a stored amount would guess at the broker's own rounding. The next import replaces the account's cash with the broker's figure. Reported figures (weights, drift and the rest) stay binary64 and are rounded once at output (ADR-0002). The module is also a candidate base for the M1 solver rounding ADR. That ADR is still owed.

**6. Partial-sell cost basis: waiting for the owner.** BA/PM has already asked the owner (gf-tickets owner questions), and CAP-020 is blocked on the answer. The two options and what each costs structurally:
- **(a) Average cost.** Remaining basis = `cost_basis × remaining quantity ÷ previous quantity`. The core computes it, so the owner is asked nothing more (decision 12, NFR-11). This needs `decimal.ts` to gain a division with one stated rounding rule. The Architect proposes half-to-even at the scale of the existing `cost_basis` string, minimum 2 places, applied only here.
- **(b) The owner states the remaining basis.** A sell entry gains `cost_basis_after`, required for a partial sell and refused for a full sell. No division is needed, but the owner has one more figure to look up.

The Architect recommends (a), because it matches "the core computes" and costs the owner no time. No other part of this contract depends on the choice.

(gf-arch8) **Decided: (a) average cost** (owner, second decision set, item 3A). The rule:
- It applies to a `sell` that leaves a quantity above zero. A full sell removes the row and divides nothing.
- `q_prev` is the quantity held at that point in the batch, after earlier entries (Decision 3). `q_rest = q_prev − quantity`. `B_prev` is the position's `cost_basis` at that point.
- `B_rest = B_prev × q_rest ÷ q_prev`, computed exactly as a rational, then rounded **once**, **half to even**, to scale `s = max(scale(B_prev), 2)`, where `scale` counts the digits after the point in the stored string.
- The stored `cost_basis` becomes `B_rest`. The removed basis `B_prev − B_rest` is exact by construction, so `B_rest + removed = B_prev` holds with no rounding drift. M0 stores neither the removed basis nor a realised gain. The dry run shows each touched row before and after (Decision 8), so the owner sees the new basis.
- `decimal.ts` gains one operation, a division rounded half to even to a given scale, on `BigInt` scaled integers. It is used only here. Every other stored value stays unrounded (Decision 5).
- Worked examples, normative for the CAP-020 tests:
  - `B_prev "1234.56"`, `q_prev "12.5"`, sell `"5"`: `1234.56 × 7.5 ÷ 12.5 = 740.736`, so `"740.74"`.
  - `B_prev "1.00"`, `q_prev "8"`, sell `"7"`: `1.00 × 1 ÷ 8 = 0.125`, a tie, so `"0.12"` (half to even).
  - `B_prev "1.000"`, `q_prev "8"`, sell `"7"`: scale 3, so `"0.125"`, exact.
  - `B_prev "10"`, `q_prev "3"`, sell `"1"`: `20 ÷ 3`, scale `max(0, 2) = 2`, so `"6.67"`.
- Two partial sells in one batch apply in file order. The second divides the first's rounded `B_rest`, the value a later batch would also see.

**7. The version written.** One command makes one version, which is the "one position version per confirmed batch" of decision 12.
- `parent` is the head.
- `origin: {kind: manual, accounts: [<touched accounts, sorted>], file: sha256:<64hex>, format: trades}`. The batch file is stored once as `imports/<id16>.yaml`, immutable like a raw import, so the figures the owner stated stay beside the result the core computed. The approval record (ADR-0012) holds the owner's words.
- A batch may touch several accounts (amends ADR-0006's one-account scope for manual changes). Exactly the rows its entries name change. Every other row, in the touched accounts and in all others, carries forward byte-identical.
- The top-level `as_of` is `--as-of`. (gf-arch6) It is the as-of of the write that made the version, and it can be earlier than the parent's, as ADR-0014 already allows for imports. No M0 rule reads it for ordering or freshness: staleness reads `accounts[].as_of` (ADR-0017), and blocks pin versions by id (ADR-0010). `accounts[].as_of` (ADR-0014) is **not** advanced by a trade batch, because a delta does not re-confirm a whole account. `stale_positions_days` (ADR-0017) therefore keeps measuring from the last full snapshot, which is an import. This is an Architect default, and BA/PM may change it.
- One ledger entry covers `positions/<NNNN>-<id16>.yaml`, `imports/<id16>.yaml` and `.capdesk/state.yaml`.

**8. Dry-run result.**
- `data.head`.
- `data.entries[]`, each with its computed `gross` and `cash_change`.
- `data.rows[]`, each touched position and cash row before and after.
- `data.warnings`.

The agent shows these figures to the owner by quoting the JSON, never by computing them. The owner confirms that diff, and the apply passes `--expect-head` with the dry run's head.

## Alternatives

- **The owner or agent states the cash change.** Rejected by the owner: the core computes it.
- **One flag set per trade on the command line (`--buy … --quantity …`).** Rejected. A batch of several trades becomes fragile shell quoting. A file matches `policy set`, `instruments set` and `--approval-file`.
- **One account per batch.** Rejected. A conversation covering two accounts would need two confirmations and two versions, against "one version per confirmed batch".
- **binary64 for stored amounts.** Rejected (Context). **A decimal library** (`decimal.js` or `big.js`, MIT) would be a third runtime dependency for add and multiply, which `BigInt` already does exactly (NFR-09).
- **Round stored amounts to currency minor units.** Rejected. It needs a per-currency exponent table and guesses the broker's rounding. Display rounding already happens at output.
- **Refuse negative cash.** Kept only as BA/PM's option (Decision 4).
- **Advance `accounts[].as_of` on every trade.** Rejected. An account would look freshly confirmed after one trade.

## Consequences

- CAP-020 can name its flags, schema and codes from this ADR. ~~It stays blocked only on Decision 6.~~ (gf-arch8) Decision 6 is decided (average cost), so CAP-020 has no ADR blocker.
- (gf-arch8) Tests for Decision 6: the four worked examples byte for byte; two partial sells of one position in one batch; a property test that `B_rest + (B_prev − B_rest) = B_prev` exactly and that `B_rest` lies between 0 and `B_prev`; and the half-to-even tie.
- New codes, all exit 2 with the book unchanged: `DECIMAL_STRING_REQUIRED`, `ACCOUNT_UNKNOWN`, `CURRENCY_MISMATCH`, `POSITION_NOT_HELD`, `QUANTITY_EXCEEDS_HELD`, `TRADES_EMPTY`. New warning: `CASH_NEGATIVE`. Reused: `INSTRUMENT_UNKNOWN`, `HEAD_MOVED`, `AS_OF_BEFORE_HEAD`, `APPROVAL_REQUIRED`, `PROFILE_DENIED`.
- Tests needed:
  - the worked examples above, byte for byte;
  - a buy creating a position;
  - a full sell removing it;
  - a sell drawing on an earlier buy in the same batch;
  - a two-account batch leaving every other row byte-identical;
  - each refusal code, with the NFR-10 byte compare;
  - (gf-arch6) `AS_OF_BEFORE_HEAD` for a batch dated before a touched account's `accounts[].as_of`; a batch dated after that date but before the head's top-level `as_of` accepted; the same date accepted;
  - `CASH_NEGATIVE` in the dry run;
  - a property test that `decimal.ts` add, subtract and multiply agree with exact rational arithmetic.
- Open items, not decided here (BA/PM with the System Analyst): first positions stated in conversation with no export (an opening-balance entry); a trade settled from another currency's cash through broker FX; `positions close` (design 10.1) for a removal that is not a sale, such as a transfer out or a delisting. A full `sell` already covers closing by sale.

## Rollback

Before M7: change the batch schema (bump `schema`), regenerate the golden files, and supersede this ADR. Stored versions and stored batch files are immutable and keep their `schema` value. The exact-arithmetic rule can only be loosened by a new ADR, because stored amounts depend on it.
