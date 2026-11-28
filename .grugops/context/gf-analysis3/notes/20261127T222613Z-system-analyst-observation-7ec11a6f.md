---
id: 20261127T222613Z-system-analyst-observation-7ec11a6f
kind: observation
by: system-analyst
at: 2026-11-27T22:26:13.437Z
verified_by: 
confidence: high
refs:
  - EPIC-001
  - FEAT-001
  - FEAT-002
  - FEAT-003
  - FEAT-004
  - FEAT-005
  - FEAT-006
  - FEAT-007
  - FEAT-008
  - ADR-0005
  - ADR-0017
  - ADR-0020
  - ADR-0021
  - ADR-0022
  - CAP-032
  - CAP-037
  - CAP-038
  - CAP-042
  - CAP-046
  - NFR-02
  - NFR-03
  - NFR-10
  - memory-bank/plans/features/FEAT-002.md
  - memory-bank/plans/features/FEAT-008.md
supersedes: 20261127T221916Z-system-analyst-observation-d4eb54ec
seal: sha256:237d01b56854cfdc38274fbc4ec86ff8eed393e176bd0757b84f9ffb15ab3c14
---

Corrected in gf-analysis3; supersedes gf-analysis2 note 20261127T221916Z-system-analyst-observation-d4eb54ec. Only the last section changed: both gf-arch4 confirmations have landed, and the Architect's run-record question is answered.

M0 behavior map refresh, addendum: ADR-0020, ADR-0021 and ADR-0022 (gf-arch4) are folded into the FEAT `## Behavior` sections. Read this with parts 1 to 3 in context gf-analysis2: 20261127T221603Z-system-analyst-observation-eaa6ae4f, -823d9e2c and -ed072109. Where those say "open, gf-arch4" or "UNKNOWN - verify until gf-arch4 confirms", this note and the FEAT files win.

PRE-GATE COMPLIANCE (ADR-0021; FEAT-002, FEAT-003, FEAT-005, FEAT-006, FEAT-007)
- Every gated step in a workflow now runs in this order:
  1. a dry run with `--run`, which records a proposal: the exact bytes the apply would store, under runs/<id>/proposals/ and in the manifest's proposals[];
  2. `context compliance-checker --subject proposal:<id16>`;
  3. a compliance-verdict with `items` and `gate`;
  4. the owner gate;
  5. the apply, with `--run` and the approval.
- The apply is refused VERDICT_REQUIRED unless each item's latest verdict, matched by content hash, is PASS. A gated write without `--run` while a run is open gives RUN_FLAG_REQUIRED.
- Setup gate 1 (gate setup-1) uses `instruments set --dry-run`, the new `policy set --dry-run --instruments`, and the new `artifact submit --dry-run` for strategy, digest and profile.
- Setup gate 2 (gate setup-2) uses the import dry run.
- Update uses gate `update`, and the instruments route gets its own proposal and verdict.
- A refused (unmapped) dry run records no proposal.
- The gate-1 PASS covers the stored strategy, digest and profile artifacts at `run finish`, so no second review is needed.
- Draft revisions are bounded: 3 FAIL verdicts per item kind per run, then REVISION_LIMIT and a hand-back. An owner rejection does not count.
- "Owner rejects" now means no BOOK STATE changes, while run records do change. CONFIRMED in gf-analysis3 decision 20261127T222551Z-system-analyst-decision-b13b05bb, which lists both sets so a test can compare them. Run records are the manifest, packs, proposals, and the verdict artifacts in reports/compliance-verdict/. CAP-037 acceptance 2 needs that wording (BA/PM; gf-plan3 holds it).
- New edges mapped:
  - HEAD_MOVED after a verdict means a new proposal, verdict and confirmation, because the version bytes change with the parent;
  - VERDICT_SUBJECT_INVALID;
  - a PASS revoked by a later FAIL;
  - an owner's own terminal write with no run open needs no verdict.

FORCE SETTING (ADR-0020; FEAT-001, FEAT-005, FEAT-008)
- Config schema 1 is {schema, approval_mode chat, dispatch auto|role-load, git.autocommit}, with every key explicit. CONFIG_INVALID covers unknown or missing keys, and doctor reports it as a finding.
- `init --dispatch` sets the value. It changes only by a hand edit plus `ledger adopt`, and adopt validates schema 1. `spawn` cannot be forced: DISPATCH_SETTING_INVALID.
- `run start` resolves the mode:
  - under auto, it takes `--dispatch` (DISPATCH_REQUIRED if omitted);
  - under role-load, the run is always role-load (DISPATCH_FORCED warning if spawn was passed).
- The manifest gains dispatch_forced. The Desk Lead announces data.dispatch_mode from the result.

MENTIONS (ADR-0022; FEAT-006)
- A mention is the token `capdesk:<kind>/<id>`, outside computed block bodies and marker lines.
- Failures: REF_NOT_FOUND (every M0 token), REF_KIND_UNKNOWN, REF_MALFORMED, each reported with its line.
- A prose mention without the token is not detected. The FEAT-006 acceptance bullet "mentions a decision id" should say "token" (BA/PM).

CONFIRMED BY gf-arch4, NOW IN THE FEAT FILES (was pending in the superseded note)
- Install order: `init` in an empty directory, then `adapter generate`, then setup. ADR-0005 rule 7; gf-arch4 note 20261127T221855Z-architect-design-decision-4a4ac1cc.
  - The two commands run in a terminal before any session. `init` is never a setup step, and setup's first core call is `run start --workflow setup`.
  - Acceptance runs copy the example inputs into .capdesk/scratch/inputs/ only after both commands. Prices enter only through `prices set`.
  - FEAT-002 (precondition and step 2) and FEAT-008 (install-order paragraph) are updated. The UNKNOWN - verify markers are removed.
  - Correction to the record: the gf-analysis2 FEAT-002 step 2 already had no `init` in it. The Architect's correction was aimed at the first gf-analysis wording ("No book: init BEFORE run start"). Step 2 now states it explicitly.
- Missing prices: derived on read and never written to unknowns.yaml. ADR-0017 decision 5; gf-arch4 note 20261127T221855Z-architect-design-decision-b44a1325.
  - No command writes a missing-price unknown, and none should.
  - The gap clears when `prices set` adds the price.
  - FEAT-002 step 9 and FEAT-008 now say so. FEAT-004 already did.
  - Whether unvalued holdings count in the M0 inbox is still BA/PM's call (CAP-046; the Architect recommends yes).
