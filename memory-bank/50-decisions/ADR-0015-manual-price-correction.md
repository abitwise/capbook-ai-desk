# ADR-0015: Correcting a manual price (`prices set --correct`)

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch2) as the structure. Amends ADR-0006 ("corrections decided in M2") and ADR-0007 (`prices set` flags). Answers the structural part of System Analyst question SA-Q29 (context `gf-analysis`). **Whether the correction ships inside EPIC-001 is BA/PM's scope call.** The Consequences section states what M0 looks like without it.

Pointer (Architect/Design, subtask gf-arch81, 2026-12-01). For `prices set` without `--correct` (CAP-021), ADR-0026 (gf-arch81) fixes the FX pair form `<BASE>/<QUOTE>`, with `--currency` equal to the quote, and the re-set comparison. "Equal" there is byte equality of the decimal strings, so `101.250` over a recorded `101.25` is `PRICE_CONFLICT`, not `NO_CHANGE`. This ADR's "a value equal to the existing one" is read the same way unless CAP-045's design rules otherwise; a decimal comparison here must also move ADR-0011 stage 7. The prices file is capped at the write (ADR-0006, gf-arch81; owner decision pending, W1), and a correction that replaces a value with a longer one goes through the same check. The text below is not edited.

## Context

M0 has manual prices only, so an owner's typo is the most likely data error in M0. ADR-0006 refuses a different value for an existing instrument and date (`PRICE_CONFLICT`) and deferred corrections to M2. The System Analyst found that the only remaining route was an out-of-band edit plus `ledger adopt`. Older artifacts then failed verify with `BLOCK_INPUT_MISSING`.

Two later decisions change that picture.
- ADR-0010 makes `prices=` a derived ref, so older artifacts now verify with a `STALE` warning, not a failure, whatever route corrects the price.
- ADR-0011 refuses to adopt a changed existing price entry. Without a core route, a committed typo could not be corrected at all.

## Decision

`capdesk prices set <instrument|pair> <value> --date <d> --currency <c> --correct --reason <text>`.
- `--correct` replaces the existing `manual` entry for that instrument (or FX pair) and date. `--reason` is required and must be non-empty.
- `--correct` with no existing entry is refused with exit 2 `NOTHING_TO_CORRECT`.
- A value equal to the existing one gives the warning `NO_CHANGE`, exit 0, and nothing is written.
- Without `--correct`, a differing value is still `PRICE_CONFLICT`.
- The same validation as `prices set` applies: the instrument is known, the value is positive, and the currency is present.

**Record in the date file.** The corrected entry keeps its history, oldest first:

```yaml
closes:
  - { instrument: ETF-WORLD, close: "101.20", currency: EUR, source: manual,
      corrections: [ { previous: "1012.0", reason: "typo, extra digit" } ] }
```

- The ledger entry records the command, run, profile and time as usual (ADR-0004). Git keeps the earlier bytes.
- The price selection, and therefore the `prices=` ref, hashes only `{instrument, close, currency, source}` (or the FX equivalent). It never hashes `corrections`, so the history does not change selections that did not use the corrected value.
- **Not gated** (ADR-0012), like `prices set`. The owner supplies prices in M0, and the required reason plus the kept history are the audit.

**Verify after a correction.** Artifacts rendered with the old value pass a later `verify` with a `BLOCK_STALE` warning that names `prices` (ADR-0010). Submitting in a run that rendered before the correction is refused as `BLOCK_STALE`, and the agent re-renders.

**One route.** A hand edit plus `ledger adopt` of a changed existing price entry stays refused (ADR-0011), so every correction carries a reason in the book.

Provider-sourced prices (M2) bring their own correction rules. This ADR covers `source: manual` only.

## Alternatives

- **Edit plus adopt as the M0 route** (System Analyst option a). Rejected: no reason is recorded, the edit blocks all writes until adopted, and the edit route is the one the ledger exists to flag.
- **A new dated entry instead of replacing** (for example, re-dating the close). Rejected: it falsifies the date, and the typo stays selected for earlier as-ofs.
- **A separate `prices correct` verb.** Equivalent. A flag keeps one command and one validation path.
- **Gate corrections with an owner approval.** Rejected for M0. `prices set` is not gated, and gating only the correction adds friction without closing a gap: an agent could already set a wrong price on a new date.

## Consequences

- If BA/PM puts the ticket in EPIC-001, M0 has a ledgered correction with a reason, and old artifacts degrade to `STALE` warnings.
- If BA/PM leaves it out, M0 has **no** way to correct a committed price. Adopt refuses it, and `PRICE_CONFLICT` refuses a re-set. The typo stays selected until a later-dated price supersedes it in selections. I recommend including it. It is one flag on a command M0 already builds (UNKNOWN - verify sizing, Tech Lead).
- Tests needed: correct an existing close and an FX rate, `NOTHING_TO_CORRECT`, `NO_CHANGE`, the reason required, `corrections` appended in order, the selection hash unchanged for unrelated instruments, and a later verify `STALE` warning on an old artifact.

## Rollback

Before M7: drop the flag or move corrections to a separate record, migrate or keep `corrections` (readers ignore unknown history), and supersede this ADR.
