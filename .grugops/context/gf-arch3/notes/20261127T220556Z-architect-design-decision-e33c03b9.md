---
id: 20261127T220556Z-architect-design-decision-e33c03b9
kind: decision
by: architect-design
at: 2026-11-27T22:05:56.899Z
verified_by: 
confidence: high
refs:
  - ADR-0018
  - memory-bank/50-decisions/ADR-0018-positions-add-trade-batch.md
  - ADR-0002
  - ADR-0006
  - ADR-0007
  - ADR-0012
  - ADR-0014
  - NFR-01
  - NFR-10
  - NFR-14
  - CAP-020
  - EPIC-001
  - FEAT-003
supersedes: 
seal: sha256:65092f04bf991c28af595569bebe0184f2e627bdeec695563d6eb34865750e6e
---

ADR-0018 positions add, trade batch: accepted except the partial-sell cost-basis rule, which waits for the owner. Records owner decision 12, which answers System Analyst SA-Q8, and fixes the CAP-020 flags. File: memory-bank/50-decisions/ADR-0018-positions-add-trade-batch.md. Amends ADR-0006 (manual scope, origin) and ADR-0002 rule 5.

- Command: `capdesk positions add <file> [--dry-run] [--expect-head <id|none>] [--approval|--approval-file] [--as-of]`. It is gated (ADR-0012), allowed in interactive only, and checks the head (ADR-0014).
- Batch file, schema 1: entries[] with action buy|sell|deposit|withdrawal and an account each. Trades carry instrument, quantity, price, fees and currency, as quoted decimal strings; a YAML number gives DECIMAL_STRING_REQUIRED. Unknown keys are refused. It is untrusted input (NFR-14).
- The core computes gross = quantity x price. A buy changes cash by -(gross+fees), quantity by +q, and cost_basis by +(gross+fees). A sell changes cash by +(gross-fees) and quantity by -q, and a position sold to zero is removed. Entries apply in file order.
- Exact arithmetic for stored values: src/core/model/decimal.ts uses BigInt with natural scale and never rounds. Example: 5 x 101.23 + 1.00 = "507.15", where binary64 gives 507.15000000000003. Reported figures stay binary64, rounded once at output.
- Refusals (exit 2, book unchanged, every failing entry listed): INSTRUMENT_UNKNOWN (hint: the exact instruments set command), ACCOUNT_UNKNOWN, CURRENCY_MISMATCH (entry currency must equal the instrument's master currency), POSITION_NOT_HELD, QUANTITY_EXCEEDS_HELD, TRADES_EMPTY, AS_OF_BEFORE_HEAD. CASH_NEGATIVE is a warning, not a refusal; this is an Architect default and BA/PM may harden it.
- One command makes one version, which is the "one version per confirmed batch". A batch may touch several accounts; only the named rows change. origin is {kind: manual, accounts, file, format: trades}, and the batch is stored once as imports/<id16>.yaml. accounts[].as_of is NOT advanced by a trade batch; this is an Architect default.
- Partial-sell cost basis is BLOCKED on the owner (already asked by BA/PM; CAP-020 waits). Option (a) is average cost: the core computes it, which needs a division with half-to-even rounding at the cost_basis scale, minimum 2 places. Option (b) is the owner stating cost_basis_after. The Architect recommends (a). Nothing else depends on the choice.
- Open, for BA/PM with the System Analyst: opening balances stated in chat, cross-currency settlement through broker FX, and positions close for a non-sale removal.
