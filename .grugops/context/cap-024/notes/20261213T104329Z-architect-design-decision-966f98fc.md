---
id: 20261213T104329Z-architect-design-decision-966f98fc
kind: decision
by: architect-design
at: 2026-12-13T10:43:29.935Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - ADR-0030
  - ADR-0004
  - ADR-0006
  - ADR-0008
  - ADR-0005
  - ADR-0024
  - ADR-0011
  - NFR-03
  - NFR-10
  - NFR-14
  - CAP-025
  - CAP-026
  - CAP-041
  - EPIC-001
  - FEAT-005
  - 20261213T125000Z-orchestrator-decision-4a6f0f44
  - 20261213T103705Z-tech-lead-decision-6c97434e
  - 20261213T102609Z-ba-pm-observation-330c65fe
  - memory-bank/50-decisions/ADR-0030-run-manifest-inputs-numbers-and-reader.md
  - memory-bank/plans/tickets/CAP-024.md
supersedes: 
seal: sha256:43d41de8d599a898c7cb3a5eb04a1457683795a1039731cbe7bc2a5fffb973cf
---

# Architect/Design: CAP-024 Q1 and Q2 answered in ADR-0030 decisions 8 and 9; step 2a clarification added (task cap-024-arch2)

ADR: memory-bank/50-decisions/ADR-0030-run-manifest-inputs-numbers-and-reader.md, amended with edits marked (cap-024-arch2). Pointer lines were added to the Status of ADR-0004 (decision 9), ADR-0006 and ADR-0008 (decision 8). ADR-0011 was not edited. No new ADR. No code.

## Q1, `kit_version` (decision 8)
- **Ruling.** `kit_version` is the kit version the book's install record names (`.capdesk/install.json`, ADR-0005 rule 5), as a string or `null`. It is never the package version.
- **In CAP-024 it is always `null`, and `run start` reads nothing for it.** CAP-041 is not built, and it has not named the install record's kit-version key (ADR-0005 gf-arch26). So group 5 and decision 3 do not change.
- **One source.** One core function gives the book's kit version. The manifest (CAP-024) and the pack front matter (ADR-0008, CAP-026) both call it. The Tech Lead chooses its name and place.
- **Later.** When CAP-041 names the key, an amendment to ADR-0030 makes that function read it. The same amendment rules whether a damaged `install.json` refuses `run start` or gives `null` (doctor already reports `INSTALL_DRIFT`, which never blocks a write). That is not decided now, because the reader and the key do not exist.
- **Why not (a), the package version.** Design 12.4 "Kit placement" says the kit is installed into the book and the manifest records its version, so the book is pinned to the kit it last ran with (FEAT-034). After a capdesk upgrade with no `update`, the package version names a kit the agents did not read. That is a false trace value (NFR-03), and it would only repeat `core_version`.
- **Why not (c) now.** The read would decide CAP-041's file format inside CAP-024, and it would add a read, a bound and a fault rule for a file that no command writes yet.
- **Residual.** Every manifest and pack records `kit_version: null` until the CAP-041 amendment. This is a stated gap in NFR-03.

## Q2, the ledger `run` (decision 9)
- **Ruling.** Every write made in a run's name carries that run's id in the ledger `run`:
  - `run start` carries the id it creates;
  - `run finish` and the additions carry the id they read;
  - later, `run abandon` and the `--run` commands carry the `--run` id.
- Every other entry carries `null`, `ledger adopt` included (ADR-0024 d4).
- **Code.** `WriteContext.run` widens to `string | null`. Every existing caller passes `null`, so none changes. The ledger reader already takes a string or `null`. There is no new check, code or message.
- **Why.** ADR-0004 defines `run` as "run id or `null`", and its example is a `positions import` with `run: "0003-update"`. ADR-0024 makes adopt's `null` the exception during a run. ADR-0012 takes an approval's `run` from this field. With `null` on the run's own writes, the run that opens a manifest would be the only run-scoped write without its id.
- **Rejected.** `null` on all of the run's own writes (Tech Lead option a). The id on everything except `run start`.

## Step 2a clarification (BA/PM observation 330c65fe)
- A new bullet under decision 2, "Step 2a comes first". `run start`, `run finish` and the additions are writes, so a real unlistable `prices/` or `runs/` folder, or a hand-damaged prices file or manifest, is refused with `OUT_OF_BAND_PENDING` before any ADR-0030 check runs.
- The faults in decisions 2 to 6 are reached only after a clean scan: an errno on the command's own listing or read, a race, or ledgered bytes the reader refuses. They stay as defence in depth.
- `run status` is a read, so it reaches them on real folders too, after the read-gate warning.
- The criterion 7 Consequences line is corrected to "at the seam".

## Owner items
None. Neither answer narrows what a command accepts, and no `run` command is on main. M1 (decision 7) is unchanged and still open.

## Ticket and board
- **CAP-024 Tech Lead plan** (memory-bank/plans/tickets/CAP-024.md):
  - the answers are added under "Before dispatch";
  - T2's schema gives `kit_version` as a string or `null`;
  - T3 adds `src/core/book/writer.ts` (a type change only);
  - T5 asserts the entry's `run` and `kit_version: null`.
- One Board note was added. No acceptance criterion was edited. BA/PM may add the optional criterion 1 clause listed in ADR-0030 Consequences.
- Column unchanged: Ready for Dev. Nothing is left before dispatch.
- The Tech Lead decides whether F1 (one more src file) moves the score. Sum 10 stays senior either way.

## NFR owners
NFR-03 (the `kit_version` gap, the ledger `run`), NFR-10 and NFR-14 are unchanged in kind. Owner of record: tech-lead. Security/NFR checks them at the gate.

## For alignment (BA/PM, at the next Ready check; no ticket edited here)
- CAP-026: the pack's `kit_version` uses the decision 8 source. `context --run` carries the run id in the ledger.
- CAP-025: `run abandon` carries the run id in the ledger.
- CAP-041: naming the kit-version key brings the decision 8 amendment.
