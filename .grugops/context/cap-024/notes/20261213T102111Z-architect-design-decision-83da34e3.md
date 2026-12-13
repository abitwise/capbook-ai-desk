---
id: 20261213T102111Z-architect-design-decision-83da34e3
kind: decision
by: architect-design
at: 2026-12-13T10:21:11.106Z
verified_by: 
confidence: high
refs:
  - CAP-024
  - ADR-0030
  - ADR-0006
  - ADR-0013
  - ADR-0017
  - ADR-0026
  - NFR-15
  - NFR-10
  - NFR-14
  - NFR-03
  - CAP-025
  - CAP-026
  - CAP-082
  - EPIC-001
  - FEAT-005
  - 20261213T101244Z-ba-pm-decision-1de2eab4
  - 20261213T102000Z-orchestrator-decision-1031e482
  - memory-bank/50-decisions/ADR-0030-run-manifest-inputs-numbers-and-reader.md
supersedes: 
seal: sha256:ee8363d1f55e56991ef73891ea01cb0d5294a3d546931f9d82ee7483b1972696
---

# Architect/Design: CAP-024 A1 to A4 answered in ADR-0030 (one owner item, M1)

ADR: memory-bank/50-decisions/ADR-0030-run-manifest-inputs-numbers-and-reader.md. Accepted, except decision 7. One pointer line each in ADR-0006, ADR-0013, ADR-0017 and ADR-0026 Status. NFR-15 "Applies to" gains `run start`. No ticket, board or code edited.

## Answers
- **A1 (decision 1).** `prices` is `null` exactly when `policy` or `positions` is `null`. Otherwise it is the selection id at the run's `as_of`, from `buildSelection`. A read fault never gives `null`. Tradeoff: the empty-selection id can be computed when the positions head is missing, but `compute`, blocks and packs refuse that book, so no artifact could ever match the id. And without a policy the needed rates are undefined. One invariant instead of a split rule.
- **A2 (decisions 2 and 3).** Yes, `run start` reads, but only when both heads are present. It reads ADR-0017 d14's order without `instruments.yaml`: policy version, position version, the `prices/` listing, then prices files dated on or before the as-of. It uses `compute`'s readers through one shared read path, and `compute`'s own order and results do not change. A fault **refuses** `run start` and is never recorded. It is a **group 5** check, so the config check, `RUN_OPEN` and `DISPATCH_REQUIRED` come first. The result is the same single error `compute` gives, exit 2, nothing written. Group 5 order: the `runs/` listing, state.yaml, the selection reads, then the build. Tradeoff: one extra retry on an already damaged book, against a second exception to the ADR-0026 group order and a full prices read before cheap refusals. A damaged master refuses `compute` but not `run start`, because it is not a selection input.
- **A3 (decision 4).** Yes, the CAP-082 rule holds. An unlistable `runs/` gives one `FILE_MODIFIED`, `file: runs`, `the directory cannot be listed (<ERRNO>)`, and no number. A missing `runs/`, or a `not-dir` one, is empty. The next number is the max over entry names matching `^([0-9]{4,})-`, of any kind, plus 1. Every listing of `runs/` follows the rule.
- **A4 (decisions 5 to 7).**
  - The reader follows the unknowns.yaml pattern: book read, then the 16777216-byte bound (`VERSION_FILE_MAX_BYTES`), then UTF-8, `parseBook` with aliases and P4, and a strict schema in which `run` equals the folder name. Each fault is one `FILE_MODIFIED` with `file: runs/<id>/manifest.yaml` and a fixed message (table in decision 6).
  - An absent manifest, or an id not in the form `^[0-9]{4,}-(setup|update|status)$`, is the new code **`RUN_NOT_FOUND`**, exit 2. This is criterion 4's code. It also applies to `--run` in CAP-026's shared check, and `RUN_NOT_OPEN` stays for an existing run that is not open.
  - `--workflow` outside `setup|update|status` is `FLAG_VALUE_INVALID`, `field: workflow`, at step 1. Reason: argv text otherwise becomes a `runs/` folder name, and `a/b` nests.
  - The write check is **owner item M1, not approved** (decision 7). The precedent is P1, U1 and W1: a write check that narrows what a writer accepts goes to the owner.

## Owner question M1 (for the Orchestrator to put to the owner; not decided here)
Should every run manifest writer run the byte check and the P4 check on what it built, refusing with `VERSION_TOO_LARGE`?
- **Option A (recommended), with a reserve.** `run start` and the library additions refuse above 15728640 bytes, or above 135168000 parse work (15/16 of `PARSE_WORK_MAX`). `run finish` and `run abandon` refuse only above the full limits. So a full run can always be abandoned, and ADR-0013's one-open-run rule never locks the book.
- **Option B.** One cap on every write. A near-full run may then be impossible to close, and `runs/**` cannot be adopted, so every `run start` gives `RUN_OPEN`.
- **Option C.** No check. The core can write a manifest its own reader refuses.
- How likely an oversized manifest is: `UNKNOWN - verify`. There is no measurement.
- CAP-024 does not need M1 answered to be Ready. If approved later, a small follow-up ticket, as P1 was.

## For BA/PM (fold and re-check)
ADR-0030 Consequences lists the criteria: criterion 7 gains `prices: null` plus the one-head-missing cases and an unlistable `prices/` on a fresh book; a read fault; the order case (`DISPATCH_REQUIRED` only); an unlistable `runs/`; `RUN_NOT_FOUND` for criterion 4 plus a malformed id; the `--workflow` list; the reader faults. Size is `UNKNOWN - verify` and is BA/PM's call. NFR-15 adds one measurement, which may reuse CAP-022's harness. CAP-025 and CAP-026 need alignment for `RUN_NOT_FOUND` and the reader. Board unchanged: CAP-024 stays in Backlog for the BA/PM re-check, so there is no In Design to Ready for Dev move.

## NFR owners
NFR-15, NFR-10 and NFR-14: tech-lead (owner of record). Security/NFR checks them at the gate. NFR-03 unchanged.
