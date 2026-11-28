---
id: 20261127T230452Z-system-analyst-observation-cdd7c710
kind: observation
by: system-analyst
at: 2026-11-27T23:04:52.846Z
verified_by: 
confidence: medium
refs:
  - EPIC-001
  - FEAT-001
  - FEAT-004
  - FEAT-005
  - FEAT-006
  - ADR-0007
  - ADR-0008
  - ADR-0010
  - ADR-0011
  - ADR-0017
  - ADR-0020
  - ADR-0021
  - ADR-0024
  - ADR-0025
  - ADR-0026
  - ADR-0027
  - NFR-11
  - CAP-006
  - CAP-007
  - CAP-014
  - CAP-022
  - CAP-051
supersedes: 20261127T224454Z-system-analyst-observation-c57730ad
seal: sha256:a4af33be96ca863ffb967a4182e137b3aa06720f54afc0c52ea9f1ddfd1f9981
---

Open questions after gf-analysis5. This replaces the open list in gf-analysis4 note 20261127T224454Z-system-analyst-observation-c57730ad for the items below. Items from that note not listed here are unchanged. Nothing here is guessed.

RESOLVED (gf-arch8, context gf-arch8 note 20261127T225745Z-architect-design-decision-5922bf87). Each is folded into the FEAT `## Behavior` text.
- SA-Q39, inbox refs: ADR-0010 (gf-arch8 row) and ADR-0017 decision 2. Refs are policy, positions, prices and unknowns, with no instruments=, because a close is valued in its own currency. In FEAT-006 and FEAT-004.
- SA-Q40, NOT_A_BOOK order: ADR-0026 section "Where NOT_A_BOOK sits in the refusal order", and ADR-0024 rule 2. The order is usage checks, then NOT_A_BOOK, then PROFILE_DENIED. In FEAT-001.
- SA-Q41, head-refusing builders: ADR-0026 section "Which M0 pack builders refuse on a missing head". A builder refuses only on a required section; a non-required one shows the fixed "Not available" line. In FEAT-005.
- SA-Q43, the second account's mapping proposal: confirmed with no rule change, ADR-0025 status (gf-arch8), owner decision 7A. In FEAT-005.
Also closed: the stale reading (owner 5A, ADR-0017 decision 6); the ungated --dry-run code, FLAG_NOT_APPLICABLE (ADR-0007, gf-arch8); the Compliance budget of 32 KiB (ADR-0008; measurement still UNKNOWN - verify).

STILL OPEN
- SA-Q42 (BA/PM). REVISION_LIMIT scope across accounts, and now also across the three gate-1 artifacts that share item kind `artifact`. The Architect recommends a per-item revision scope (gf-arch8 note 5922bf87). ADR-0021 rule 7 is unchanged until BA/PM decides; CAP-051 implements the decision.

NEW
- SA-Q44 (Architect, low-medium). Where does CONFIG_INVALID sit in the full refusal order? ADR-0020 rule 1 says every command that opens a book loads and validates the whole config and exits 2 on failure. Two other rules point the other way. ADR-0020 rule 3 says an unadopted config hand edit gives OUT_OF_BAND_PENDING at `run start` "whether the new value is valid or not (step 2a runs before validation)". ADR-0011 says reads answer with the finding as a warning. ADR-0026's full order (gf-arch8) has no config step. Cases it must decide:
  (a) `run start` with an invalid hand-edited config: OUT_OF_BAND_PENDING or CONFIG_INVALID?
  (b) `compute` with the same edit: answer with the warning, or exit 2?
  (c) `--profile readonly` plus a write: PROFILE_DENIED or CONFIG_INVALID first?
  (d) `ledger adopt strategy.md` while config is invalid: refused, so the config must be reverted first? `ledger adopt .capdesk/config.yaml` itself is refused with the field code either way.
  FEAT-001 records it as open. Consumers are CAP-006 (order), CAP-007 and the ADR-0020 config tickets.
- SA-Q45 (owner, through the Orchestrator, in the ADR-0027 approval pass; BA/PM for the CAP-014 and CAP-022 golden files; low). Owner decision 13 turned the unlabelled-excess breach off in M0 so excess cash does not breach. Under ADR-0017 decision 8, cash in a policy `cash` sleeve still counts in that sleeve's drift. With the proposed preset (cash target 0.05, band 5 pp or 25% relative), the cash sleeve breaches on drift above 6.25% or below 3.75% of V. So new money waiting to be invested shows as a breach in the status pack. ADR-0027 section 4 calls this the intended "honest signal", so it is not a contradiction between ADRs. But it is a breach the owner will see often, which bears on NFR-11. The owner should confirm it knowingly when approving ADR-0027, or adjust it: a wider cash band is not possible per sleeve in schema 1, so the options are no `cash` sleeve ("Cash (no sleeve)" line) or a different target. FEAT-004 records it.
- SA-Q46 (Architect, low; best before CAP-006 merges, two-way). No ratified code covers a missing required flag. Examples: `artifact submit` without --run, --kind or --role; `prices set` without --date or --currency; `context` or `run start` without --workflow. ADR-0007 (gf-arch8) defines ARGUMENT_MISSING for positionals only and FLAG_VALUE_INVALID for a flag with a missing or malformed value. RUN_FLAG_REQUIRED covers only a gated write with a run open. The options: extend ARGUMENT_MISSING to required flags, add one code (for example FLAG_REQUIRED, field naming the flag), or let each command validate with its own code. FEAT-006 and FEAT-004 now show the gap. The CAP-006 strict-parse step would carry the answer.
