---
id: 20261214T001407Z-architect-design-decision-1839858d
kind: decision
by: architect-design
at: 2026-12-14T00:14:07.067Z
verified_by: 
confidence: high
refs:
  - CAP-031
  - ADR-0033
  - ADR-0003
  - ADR-0007
  - ADR-0010
  - ADR-0026
  - ADR-0030
  - FEAT-006
  - NFR-10
  - NFR-14
  - NFR-15
  - D-31-1
  - arch-030-031
  - 6b83d9ae
  - fe24d489
supersedes: 
seal: sha256:bff97fd112f63f71ec0556d2eb47bb48597f3943b9a52f439155bb0a52c959b4
---

Architect/Design, task arch-030-031 (routing 6b83d9ae), 2026-12-14. CAP-031 A-031-1 to A-031-4. Read at local main e906931a: src/core/codes.ts (one-kind registry), src/core/run/manifest.ts (RUN_ID, readManifest, core_version), src/core/book/input-file.ts; kit/roles/portfolio-analyst.md step 5; ADR-0003, ADR-0007 (gf-arch8/15/17/18/42), ADR-0010, ADR-0011 gf-arch52, ADR-0026 gf-arch14/15, ADR-0030 d5/d6/d11, FEAT-006. Written: memory-bank/50-decisions/ADR-0033-render-data-and-verify-modes.md (decisions 3-7), pointers in ADR-0003, ADR-0007, ADR-0010, ADR-0026, ADR-0030 Status; memory-bank/plans/tickets/CAP-031.md.

A-031-2 RULED (d3, accepted): two modes. Library verify takes the mode; artifact submit always passes `submit`. CLI `verify <file>` is `stored` exactly when step 1 accepted `run`, its manifest read had no fault, and SHA-256 of the one read's bytes equals the `hash` of an artifacts[] entry (ADR-0030 d11); else `submit`. No flag. A draft is checked as at submit, so the kit's draft check agrees with submit; an edited stored file is checked strictly (fail closed). If neither CAP-025 nor CAP-033 has added `hash`, CAP-031 adds it under d11's rule. Accepted consequence: owner-adopted strategy.md verifies in submit mode (UNKNOWN - verify whether M0 strategy holds blocks). Rejected: flag, path rule, always-submit.

A-031-1 DRAFTED FOR THE OWNER, item D-31-1 (d4, proposed). Both ways edit accepted decision text, which the delegation (28e33095, 4e367a7d) keeps with the owner.
- Option A (recommended): BLOCK_STALE stays an error (exit 2) for submit mode; new warning BLOCK_OUTDATED (kind warning, exit null, same file/line/field) for stored mode. Changes the later-warning code named in ADR-0003 step 4's last sentence and ADR-0010's "On a later verify" sentence; FEAT-006 rows follow. Registry rule untouched, as gf-arch52 kept it for OUT_OF_BAND_PENDING.
- Option B: BLOCK_STALE with both kinds; changes ADR-0007's one-kind registry rule, the CLI result check, the docs kind column and the codes test for every command (gf-arch52 rejected the same).
- Impact: neither code registered, verify not on main; no shipped output changes, nothing refused.
- On A: Architect writes the two sentences with the owner's date; CAP-031 provisional wording becomes final. On B: registry change goes into ADR-0007 and CAP-031's scope.

A-031-3 RULED (d5, accepted): step 1 codes VALUE_MISSING / VALUE_INVALID (file, field = key, line), YAML_MALFORMED for front matter that does not parse (parseBook), VERDICT_SUBJECT_INVALID unchanged. `run`: absent VALUE_MISSING; not a string VALUE_INVALID; fails RUN_ID or no manifest -> RUN_NOT_FOUND (ADR-0030 d5 shape, field run, data.run), all step 1 reasons. One readManifest read right after step 1's key checks, only when run passed RUN_ID (no path from an unchecked value); at submit reuse group 2's read. Gives core_version (to data.core_version, never a message), as_of (step 3), artifacts[] (mode, step 4). Other manifest faults are book read faults. gf-plan8 rule holds in effect: step 2 always runs (submit mode, core_version null when run refused); criterion 9 stands.

A-031-4 RULED (d6, accepted): readInputFile (gf-arch15 covers verify's positional as written), first own check, sole error, one read's bytes only. Per block, reasons of the first failing step only; one stale problem per moved derived ref (field = ref), else one with no field if the re-render differs. errors[] capped at 200 (gf-arch17), step then line order, data.errors_total, gf-arch42 cut line. Stale warnings not capped (bounded: about 4,100 blocks x 3 refs in 1 MiB, computed from the grammar, not measured; size UNKNOWN - verify, recorded). Book read faults (manifest except absence, instruments.yaml, prices listing/files, unknowns.yaml) end verify as the sole error, data {}. Reads once per render key (block as-of + stored refs), one key's figures at a time; many-key wall time UNKNOWN - verify, recorded never asserted.

d7 (accepted): verify is a read (no lock, readonly allowed), no --as-of (FLAG_NOT_APPLICABLE), order usage/NOT_A_BOOK/scan/config/input read/steps 1-5; data {mode, run, core_version} + errors_total on failure.

Ticket: criteria 2, 3, 9 pinned; 5 and 11 provisional on D-31-1 (BLOCK_OUTDATED); 12-18 added; dependencies (d11 hash, D-31-1), NFR-14/15 lines, Open questions, Readiness, Board notes. DoR (Architect view): not met only on D-31-1; CAP-031 STAYS IN BACKLOG (CAP-079 precedent; CAP-030 unbuilt anyway). Architect size estimate L; BA/PM re-sizes on the owner's yes.
