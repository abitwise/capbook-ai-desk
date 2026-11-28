# ADR-0024: `context --run` is a write; a run blocked by an out-of-band edit, and `ledger adopt` during a run

## Status

accepted (2026-11-27, Architect/Design, subtask gf-arch6). Amends ADR-0008 (pack storage), ADR-0011 (read and write commands) and ADR-0021 (rule 5, `RUN_FLAG_REQUIRED` and `VERDICT_REQUIRED`). Answers System Analyst SA-Q33 (context `gf-analysis2`, carried in `gf-analysis3` note 20261127T222636Z-system-analyst-observation-c6ef7519).

Amended 2026-11-27 (Architect/Design, subtask gf-arch8). Rule 2's order gains two earlier steps: the CLI usage checks, then `NOT_A_BOOK`, both before `PROFILE_DENIED` (ADR-0026, gf-arch8, SA-Q40). Decision 4 (the `ledger adopt` exemption) is now also written into ADR-0021 rule 5 and ADR-0012, so the three ADRs agree.

Amended 2026-11-27 (Architect/Design, subtask gf-arch10). In rule 2's order the config check (`CONFIG_INVALID`, ADR-0020) is the first check of step 3, after the step 2a scan (ADR-0026, gf-arch10, SA-Q44). So with an invalid config edit pending and a run left open, `run start` reports `OUT_OF_BAND_PENDING` first, as rule 2 already says.

## Context

ADR-0011 lists `context` among the read commands, which warn on a blocking out-of-band finding and still answer. ADR-0008 makes `context … --run <id>` write the pack to `runs/<id>/packs/<role>.md` and add it to the manifest. That is a ledgered change set through the guarded writer. ADR-0021 states that a dry run given `--run` is a write. `context --run` has no matching statement (SA-Q33).

The System Analyst also mapped a consequence. An out-of-band edit made mid-run refuses every later write in that run, including `artifact submit`, `run finish` and `run abandon`. The run cannot be closed while the edit is pending.

Checking that path found a gap. The remedy ADR-0011 offers is `ledger adopt`. Adopt is gated (ADR-0012), but takes no `--run`. ADR-0021 rule 5 says "a gated write without `--run` while a run is open is refused with `RUN_FLAG_REQUIRED`". Read literally, that refuses adopt whenever a run is open, so the owner's only way out would be a git revert. ADR-0021 rule 1 already says adopt "takes no `--run` and is not a workflow gate", but rule 5 does not exempt it.

## Decision

**1. `context <role> … --run <id>` is a write.** It goes through the guarded writer like a dry run given `--run` (ADR-0021):
- profile check: `readonly` denies it (`PROFILE_DENIED`);
- the book lock;
- the ADR-0011 step 2a scan: a blocking finding refuses it with exit 2 `OUT_OF_BAND_PENDING`, and no pack is stored;
- `RUN_NOT_OPEN` for a run that is not open (ADR-0013).

`context` without `--run` stays a read. It prints the pack, with the blocking findings in `warnings[]`, and stores nothing.

Reason: a pack built from a hand-edited `instruments.yaml`, price file or mapping would be stored as the run's record of what the agent was shown, and the agent would reason on unrecorded state. ADR-0011 rejected "warn and continue" for exactly that case.

**2. The order of refusals at a write.** The ADR-0004 steps run in order: profile, lock, step 2a scan, then step 3 validation. So with an edit pending and a run left open, `run start` reports `OUT_OF_BAND_PENDING` first. Only after the findings clear does it report `RUN_OPEN`.

**3. A run blocked by a pending edit is not closed by the edit.** While a blocking finding is pending, every write in the run is refused, `run finish` and `run abandon` included. There is no exemption. The run stays `open`. The ways out belong to the owner:
- revert the edit with git (always possible: restore a modified or deleted file, delete an untracked one, restore the ledger for `CHAIN_BROKEN`, per ADR-0011);
- or `ledger adopt` the path, where its class allows it (ADR-0011 table).

Once the scan is clean, the same run continues from the step that was refused. Records stored before the edit stay valid. If an adopt moved a derived ref (a price date file or a mapping), the next `artifact submit` of a block rendered before it gives `BLOCK_STALE`, and the agent re-renders (ADR-0010). If the owner wants to stop, `run abandon` works once the scan is clean.

**4. `ledger adopt` while a run is open.** Adopt is exempt from `RUN_FLAG_REQUIRED` and from `VERDICT_REQUIRED` (amends ADR-0021 rule 5). It takes no `--run`, and its ledger entry has `run: null`. It still needs the owner's approval (ADR-0012), stays all-or-nothing, and still refuses on `CHAIN_BROKEN` (ADR-0011). Every other gated write keeps rule 5 unchanged.

**5. Kit rule (Desk Lead).** On `OUT_OF_BAND_PENDING` mid-run:
- stop the workflow;
- quote each finding's code and file and the hint from `errors[]`;
- ask the owner to revert or adopt. An adopt needs the owner's own words as the approval;
- resume the same run at the refused step once the scan is clean.

If the session ends first, the run stays open. The next session sees `OUT_OF_BAND_PENDING`, then `RUN_OPEN` (rule 2), and the Desk Lead reports the abandoned run as ADR-0013 requires.

## Alternatives

- **Treat `context --run` as a read that warns.** Rejected (rule 1 reason). It would also make `context --run` the only command that writes the ledger without the scan.
- **Exempt `run abandon` from step 2a, like `ledger adopt`.** Rejected. It buys nothing, because the next `run start` is refused until the findings clear anyway. It would also let the core write while unrecorded state exists, and if the edited file is that run's own `manifest.yaml`, abandon would overwrite the hand edit.
- **Abandon the run automatically when a finding appears.** Rejected. A run that the owner can resume after one revert would be lost, and a write would happen as a side effect of a scan.
- **Leave `ledger adopt` under `RUN_FLAG_REQUIRED`.** Rejected. A pending `strategy.md` edit during a run could then only be reverted, never adopted, which takes away the owner's edit as a choice (invariant 5).

## Consequences

- No M0 command that writes the ledger skips the step 2a scan, except the three ADR-0011 exemptions (`init`, `adapter generate`, `ledger adopt`).
- An owner edit made mid-run costs one revert or one adopt, and then the same run goes on.
- NFR-03 is unaffected: packs are still recorded with `--run`, only never on top of a pending edit.
- Tickets: CAP-026 (`context --run` through the guarded writer), CAP-009 (adopt with an open run, `run: null`), CAP-012 (rule 5 exemption for adopt), CAP-024 and CAP-025 (refusal order at `run start`; finish and abandon refused while blocked).
- Tests needed:
  - `context --run` refused `OUT_OF_BAND_PENDING` with no pack stored, and `context` without `--run` warning;
  - `context --run` under `readonly` refused `PROFILE_DENIED`;
  - with a run open and an edit pending: `run start` gives `OUT_OF_BAND_PENDING`, then `RUN_OPEN` after a revert;
  - `artifact submit`, `run finish` and `run abandon` refused while blocked, then accepted after a revert;
  - `ledger adopt strategy.md` accepted with a run open and no `--run`, with `run: null` in its ledger entry;
  - another gated write without `--run` with a run open still gives `RUN_FLAG_REQUIRED`.

## Rollback

Before M7: move `context --run` back to the read list, or add an abandon exemption, and supersede this ADR. No stored format depends on these rules.
