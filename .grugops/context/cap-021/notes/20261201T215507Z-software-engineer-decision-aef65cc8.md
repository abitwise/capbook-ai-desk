---
id: 20261201T215507Z-software-engineer-decision-aef65cc8
kind: decision
by: software-engineer
at: 2026-12-01T21:55:07.054Z
verified_by: 
confidence: high
refs:
  - CAP-021
  - ADR-0026
  - ADR-0011
  - NFR-15
supersedes: 
seal: sha256:79095f520e3c094a26851507444a5ee8b450697937f5a6172ad2bbff2850fe5b
---

Software Engineer (senior), subtask cap-021-dev, CAP-021 `prices set`. Built to the Tech Lead plan (note c1c6a798) on branch grugops/ticket-to-pr-CAP-021, base df8f6f1, head 9c83be1. Not pushed, not merged.

## What was built
- src/core/prices/file.ts: the prices schema (strict `{closes, fx}`, strict entries, no repeated instrument or pair), `readPricesFile(root, date, maxBytes)` with the 7 ADR-0011 gf-arch81 messages (missing file = new date), `buildPricesFile` (sorted, keys in schema order, both lists always present).
- src/core/prices/set.ts: `planPrice` (group 5 steps 1-7, W1 write check: bytes, then parse work) and `setPrice` through `applyChangesOrUnchanged`. Data `{seq, file}`, `seq: null` on NO_CHANGE.
- src/cli/commands.ts: `CommandSpec.checkFlags?` hook and `pricesSetCommand` (not gated, mutates, 2 positionals, required `date`, `currency`), registered after `instrumentsSetCommand`. src/cli/main.ts runs `checkFlags` after the FLAG_MISSING loop.
- src/core/codes.ts: DECIMAL_INVALID and PRICE_CONFLICT (error, exit 2). docs/commands.md: two rows, six reused cells gain `prices set`, a `prices set` section, one usage-stage sentence (not prettier-written; the base file already fails prettier --check).

## Decisions and deviations from the plan
- Task order: T3 and T4 before T2 and T5, so the CLI spec had a real handler. Each task still has a red commit before its green commit.
- Messages not fixed by the plan: INSTRUMENT_UNKNOWN `the instrument is not in instruments.yaml` (the policy check's hint); CURRENCY_MISMATCH `--currency is not the instrument's currency in the master` / `--currency is not the pair's quote currency`, each with its own hint. No argv or book text, except the recorded value in PRICE_CONFLICT.
- No self-parse of the built file (setInstruments has one): it would double the peak at the NFR-15 size. Bytes and parse work are checked, and the schema holds by construction.
- planPrice throws TypeError on a date that is not YYYY-MM-DD. This guards the path for core callers; the CLI already refuses such a date with FLAG_VALUE_INVALID.
- The owner commit (O-1..O-11) is last, as one commit, with the plan's text unchanged. The suite passes only at that head: the codes count pin, the book.test.ts and out-of-band-write.test.ts pins, and heavy-files.test.ts all need it. No other existing assertion moved.

## Evidence
- Gate at 9c83be1 (CAP-099 form, kill bound 1500 s, under the suite lock): npm ci, eslint, typecheck, build and licences exited 0. Vitest exited 0: 8404/8404, 300 files, N = 0, coverage 98.7% lines. The skip registry check found nothing. `npm test` alone exited 0: 8404/8404.
- Criterion 13 (heavy, 1536 MiB heap, 120 s SIGKILL), both cases exit 0:
  - case 1, 201365 rates plus one, built 15303837 bytes, parse work 144178491: maxRSS 1531 MiB, 11.1 s in run;
  - case 2, a master of 192841 entries (12534665 bytes), 192840 closes plus one, built 16777188 bytes: maxRSS 1419 MiB, 17.2 s.
  - The heavy file took 76 s in the gate.
- The W1 counts match the Tech Lead's and gf-arch81's figures.

## Risk for the Architect (NFR-15, not a failure)
- Case 1's whole-command maxRSS is 1531 MiB. The heap cap is 1536 MiB of V8 heap, so there was no abort, but process RSS is within 5 MiB of the cap figure (the parse-only figure from gf-arch81 was 1288 MiB).
- The `UNKNOWN - verify` on the whole-command peak is now measured. Its headroom is thin, and should be judged against the NFR-15 target.
- Not checked: Node 24 and macOS; the heavy peak was measured once in the heavy-only run, then again in each of the 2 suite runs.
