---
id: 20261127T214007Z-system-analyst-observation-4f1606a4
kind: observation
by: system-analyst
at: 2026-11-27T21:40:07.216Z
verified_by: 
confidence: medium
refs:
  - FEAT-004
  - FEAT-005
  - FEAT-006
  - FEAT-007
  - req:FR-04
  - req:FR-05
  - req:FR-06
  - req:NFR-01
  - req:NFR-03
  - req:NFR-07
  - ADR-0002
  - ADR-0003
  - ADR-0006
  - ADR-0008
supersedes: 
seal: sha256:02e0ec395d9a33aa4ed477163d3fb4cc52e99c9a327dc07e49401e41076fafe9
---

M0 behavior map, part 3: status flow, prices, compute, context packs, render/submit/verify (FEAT-004 to FEAT-007). Structure follows ADR-0002, ADR-0003, ADR-0006 and ADR-0008. Edge tables are in each FEAT file under `## Behavior`.

STATUS (Portfolio Analyst -> Compliance; no owner gate)
route -> mode -> `run start --workflow status` with ONE as-of for the run -> `context portfolio-analyst --run` -> the PA renders blocks, drafts in scratch with the blocks unchanged, and submits kind status-pack -> `context compliance-checker --subject <path> --run` -> a compliance-verdict artifact puts PASS/FAIL in the manifest -> run finish -> closing message (done / needs a decision / next).
Observable: the pack has the 8.1 sections; `verify` exits 0; the manifest holds both pack ids and the verdict.
Edges:
- First status -> "no earlier state", not an empty diff.
- Compliance FAIL -> the pack is already in reports/; what the owner sees and the revision bound: SA-Q18.
- Inbox content in M0: SA-Q15.
- The "what changed", "inbox" and "stale data" sections have no M0 block kind (ADR-0003 kinds: weights, drift, cash-buckets, caps, concentration, coverage, unknowns), so their figures would be unverified prose: SA-Q28.

PRICES. `prices set`, source manual. Adding is allowed; a conflicting value for the same instrument and date -> PRICE_CONFLICT (ADR-0006). Unknown instrument or non-positive value -> exit 2, book unchanged.

COMPUTE. The price selection is the latest close/FX on or before as-of; a later price is ignored; the clock is never read; the as-of is echoed and recorded. Outputs: weights, drift abs/rel (breach if either), cash buckets, cap at market (cap at cost is buy-only, so not M0), concentration with coverage %, gaps. Same inputs -> same bytes, also across TZ and locale.
Open:
- Missing price/FX -> unknown + gap; whether weights cover the priced subset or compute refuses: SA-Q7 (it changes every weight).
- Stale thresholds: the M0 policy schema has no monitoring block: SA-Q17.
- Unlabelled excess cash while labels are M1: SA-Q16.

CONTEXT PACKS. Budget fill per ADR-0008; skipped sections listed with a `capdesk show` call. With `--run`, the core stores the pack and records its id in the manifest. Kit rule: every workflow step passes `--run`, or NFR-03 is not met. Required sections over budget -> exit 2 PACK_REQUIRED_OVER_BUDGET. The Compliance pack holds no conversation.

VERIFY. Front matter (kind, run, role, as_of, context_pack). Blocks: MALFORMED / ALTERED / INPUT_MISSING / STALE. A later verify of a stored artifact passes with a STALE warning (ADR-0003). Referenced signal/decision/dossier ids must exist; none exist in M0, so any reference fails. Exact bytes are required inside blocks; whether agents on both harnesses copy them verbatim is unproven until the round-trip slice. Prose numbers are not checked (SA-Q23). Whether verify enforces required sections per kind: UNKNOWN - verify, and FEAT-007 acceptance needs it somewhere.
