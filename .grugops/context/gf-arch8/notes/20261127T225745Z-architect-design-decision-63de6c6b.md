---
id: 20261127T225745Z-architect-design-decision-63de6c6b
kind: decision
by: architect-design
at: 2026-11-27T22:57:45.011Z
verified_by: 
confidence: medium
refs:
  - ADR-0027
  - ADR-0006
  - ADR-0017
  - CAP-013
  - CAP-014
  - CAP-037
  - CAP-043
  - CAP-049
  - FEAT-002
  - EPIC-001
  - NFR-11
  - req:FR-01
  - memory-bank/50-decisions/ADR-0027-m0-passive-core-preset.md
supersedes: 
seal: sha256:631544c1fcd8d39fe0b0d4adcb34ab46eb29dce98afc1d04f081c91f310b2702
---

PROPOSAL, not accepted: the M0 passive-core preset (owner decision 2A, second set). Written as ADR-0027, status "proposed — awaiting owner approval", in memory-bank/50-decisions/ADR-0027-m0-passive-core-preset.md. The owner approves or adjusts it in one pass, through the Orchestrator. On approval, CAP-013, CAP-014, CAP-037, CAP-043 and CAP-049 lose their preset blocker.

POLICY DRAFT (kit/presets/passive-core/policy.yaml, M0 schema 1 only)
- base_currency: EUR (the design's only worked example; the owner changes it at gate 1).
- sleeves, no vehicles: equity-global 0.60, equity-em 0.10, bonds 0.25, cash 0.05 (sum 1.00).
- drift_band: abs_pp 5, rel_pct 25 (the design example band, the common "5/25" rule). equity-em and cash trigger on the relative band first (2.5 pp, 1.25 pp); equity-global and bonds on the absolute band (5 pp). So the example book can show both band types.
- cash: floor 0.05 (equal to the cash target), excess_must_be_labelled false (owner decision 13).
- limits: position_max_at_cost 0.60, position_max_at_market 0.65, sector_max 0.30, country_max 0.50, non_base_currency_max 0.75.
- monitoring: stale_price_days 7, stale_positions_days 45 (owner decision 14).

WHY THESE LIMITS. The design 9.1 example (caps 0.06/0.10, country 0.20, currency 0.30, a stocks sleeve) would breach on day one for one global index fund held by a euro investor. A preset that breaches at target teaches the owner to ignore breaches (NFR-11). The position cap at market equals the largest target plus its band, so it breaches when that sleeve does. The currency cap equals the equity share plus its band, because bonds and cash are euro. Sector and country are set so broad index funds at target stay under them. Whether a given world index stays under 50% in one country is UNKNOWN - verify against the owner's real funds.

WHY NO VEHICLES. A vehicle must name an instrument in the owner's master (ADR-0006), so a preset cannot know it, and M0 has no solvers to read vehicles. The Strategist adds vehicles at gate 1 only when the owner names the funds.

STRATEGY SENTENCES. ADR-0027 section 3 gives one sentence per policy field (CAP-013 criterion 2, the Strategist bar). `schema` is exempt as a format field. The citation mechanism (for example a YAML comment label) is CAP-013's choice; `policy set` re-serialises, so comments never reach the book.

EXAMPLE BOOK (CAP-014, constraints only): every fixture instrument's sleeve is one of the four ids; the example policy is the approved preset; the second-currency holding is a non-euro fund. A deliberate drift breach in the example is BA/PM's call.

DEPENDS ON an accepted structural rule, not part of the proposal: cash rows count in the sleeve `cash` (ADR-0017 decision 8, gf-arch8).

Rejected: the design example values; three sleeves or 80/20 (the relative band would never trigger first on the example); a cash target of 0 with a floor; vehicles in the preset; the owner supplying every value (the owner chose A).
