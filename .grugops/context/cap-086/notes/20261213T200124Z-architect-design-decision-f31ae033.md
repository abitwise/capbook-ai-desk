---
id: 20261213T200124Z-architect-design-decision-f31ae033
kind: decision
by: architect-design
at: 2026-12-13T20:01:24.879Z
verified_by: 
confidence: high
refs:
  - CAP-086
  - cap086-arch
  - ADR-0009
  - ADR-0011
  - ADR-0017
  - 20261213T195834Z-qe-e2e-decision-bc537db6
  - 20261213T195945Z-orchestrator-decision-e03f6bde
supersedes: 
seal: sha256:f0af7c6f68b533d3e1c516b1c9763262d85033915d0ac25822d6429542fca266
---

# Architect (cap086-arch): G-1, may `instruments set` change a currency once closes exist? Recommendation (a): allow. ADR-0009 stands. Not blocking CAP-086.

Question: routing note e03f6bde, from QE gap G-1 (note bc537db6) and the Architect observation in note fc16dd6d.

## Recommendation: option (a)
`instruments set` may change an instrument's `currency` when recorded closes exist. ADR-0009's decision is unchanged: an entry with an existing `id` is replaced whole, `currency` included. Today's behaviour stands and gets documented.

## Why
1. **The guard is already there: the owner's approval of a field-level diff.** ADR-0009 gates the apply (ADR-0012). The dry run and the apply both list `{id, fields}` for each changed entry, so a currency change shows as `instrument changed: <id>; fields: currency` before the owner approves. The design rule is "the owner decides". A currency change is an owner decision, made in view.
2. **No recorded number goes wrong.** ADR-0017 (gf-arch8) values each selected close in its own `currency` field, not the master's. Its premise is that the two agree *when the close is written*, and that still holds. The old close stays a true record: the price, in the currency it was in on that date. `compute` never reads the master currency for valuation. ADR-0011 (gf-arch81, Alternatives) already expects the master to change after closes are recorded. It rejected a master check in the prices reader because "a later master change would make dates already recorded unreadable".
3. **Option (b), refusing the change, is a one-way trap and costs too much.**
   - M0 cannot change or remove a recorded close (`PRICE_CONFLICT`; corrections come with CAP-045 / M2, ADR-0015). Under (b), a currency entered wrong at setup could never be corrected once a single close was recorded.
   - The check would need `instruments set` to scan every `prices/*.yaml` file. That ties the master writer to the prices class and adds a read count no bound covers (NFR-15).
   - By the same logic it would also have to look at position versions, whose rows carry a currency checked against the master at import.
   - Changing a listing (for example a re-domicile) is a real event. The right model for it is a new instrument id, but that is the owner's call, not a refusal the core should force.
4. **The one effect is narrow, fails closed, and has a working remedy.** After a currency change, adopting a hand addition to an older date file that holds that instrument's pre-change close is refused. The refusal is `CURRENCY_MISMATCH` at the kept close (adopt stage 5 checks every close on disk). The class-fault hint names `capdesk prices set`, and that works (QE probe: ok). Nothing wrong is accepted.

## Rejected
- (b) Refuse a currency change while recorded closes exist: see reason 3.
- (c1) A new warning code (for example `CURRENCY_CHANGED`) on `instruments set`. Rejected as gold-plating: the field diff already names `currency`, and a new code needs an ADR-0026 row and a docs row for no new information.
- (c2) Narrow adopt stage 5 to the closes that stage 7 does not match to a recorded entry (the additions only). That would make adopt agree exactly with `prices set`, which checks only the close it writes. Kept closes were already checked when they were written, and stage 7 holds them byte-equal. Not chosen now, for three reasons:
  - it changes the ADR-0011 stage order (stage 5 would need the stage 6 recorded entries first), and so the first-fault order per path;
  - it changes behaviour that CAP-086 has just passed QE on;
  - the case it relaxes is rare and already fails closed.
  It is kept as an optional follow-up (below), and it is the owner's call.

## Blocks CAP-086?
**No.** This is `instruments set` behaviour (ADR-0009, CAP-011, already shipped). CAP-086's stage 5 implements ADR-0011 as written, and the refusal fails closed. CAP-086 needs no change, no new criterion and no test. G-1 leaves no undecided behaviour pinned, because QE committed no test for it. CAP-086 continues In Security/NFR unchanged.

## Draft ADR text for the owner (no accepted decision changes; not applied by this task)
Pointer for ADR-0009, in the house pointer style (it goes under Status, and "The text below is not edited"):

> Pointer (Architect/Design, subtask cap086-arch, 2026-12-13). A replaced entry may change `currency` when recorded closes exist. Closes keep their own `currency`, and ADR-0017 (gf-arch8) values each close in it. The owner sees the change as `fields: currency` in the diff they approve. After such a change, `ledger adopt` of a hand addition to a date file that holds an older close of that instrument is refused with `CURRENCY_MISMATCH` at that close (ADR-0011 gf-arch53 stage 5). The remedy is `capdesk prices set`. To model a new listing in another currency, add a new instrument id. The text below is not edited.

One sentence for `docs/commands.md`, under `instruments set`, after the partial-upsert sentence: "Replacing an entry may change its `currency`. Recorded closes keep the currency they were written in."

## Proposed follow-up (BA/PM to cut; no ticket created here)
- **F-1 (proposed, small, docs-only).** Apply the ADR-0009 pointer and the `docs/commands.md` sentence above. Owner approval is needed for the ADR pointer. It can ride on any later docs or planning commit, or on CAP-086's docs edit if the owner prefers. It is not a CAP-086 criterion.
- **F-2 (optional, owner's call; not recommended now).** Option c2: narrow adopt stage 5 to the closes not matched to a recorded entry. Raise it only if an owner hits the G-1 refusal in practice. It would amend ADR-0011 gf-arch53 stages 5 to 7 and change the CAP-086 tests.

## NFR impact
None. NFR-10: every refusal still writes nothing. NFR-14: no new text. NFR-15: option (a) adds no read; (b) would have added one.

## Not verified
- The QE probe (note bc537db6 G-1) is the only run of this case. I made no runs: this was read-only design work, and batch 46 holds the suite lock.
- `src/core/compute/figures.ts` (on main) reads `close.currency` for the rate, as ADR-0017 gf-arch8 says. I read that in the source and did not test it.
