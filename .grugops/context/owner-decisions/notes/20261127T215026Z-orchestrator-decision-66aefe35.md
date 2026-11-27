---
id: 20261127T215026Z-orchestrator-decision-66aefe35
kind: decision
by: orchestrator
at: 2026-11-27T21:50:26.733Z
verified_by: 
confidence: high
refs:
  - .grugops/factory.config.json
  - memory-bank/20-product.md
  - NFR-10
  - NFR-11
  - ADR-0001
  - ADR-0006
  - ADR-0007
  - EPIC-001
  - EPIC-002
  - EPIC-007
  - FEAT-003
supersedes: 
seal: sha256:8443b89800c26a2a23029005a822ae5620e16a57bda4ec86bc235f50eba8ffe4
---

Owner decisions — Olger Oeselg, in chat, 2026-11-27, choosing from options the Orchestrator presented (recommended option was A for each). Recorded by the Orchestrator; the owner's own words are quoted where they differ from a bare letter.

1. Factory config (Architect O-15 proposal): A — applied. `.grugops/factory.config.json` nfr a11y_target / perf_p95_ms / availability set to "n/a" (removing the keys would fall back to the web defaults), environments ["dev","prod"] where prod = publishing a release; production_requires_human_confirmation stays true; quality gates unchanged.
2. Node runtime: "A or latest LTS" — floor is Node 24 LTS at minimum; the latest LTS line is acceptable too. Architect amends ADR-0001 (verify toolchain support; whether Node 26 is already LTS is UNKNOWN - verify).
3. Platforms: "A, later directly support Windows (same level of support as coding agents have)" — first release macOS + Linux, Windows via WSL; native Windows support comes later at parity with the coding-agent CLIs' own Windows support. BA/PM adds it to the plan (likely EPIC-007 portability).
4. CI: A — GitHub Actions.
5. Owner time (G6 / NFR-11): "Can be few hours" — the 30-minute monthly target is relaxed; a month may cost the owner a few hours. Orchestrator interpretation for a measurable target, pending owner confirmation: at most 3 hours in a normal month across the section 7.3 rhythm excluding quarterly and annual reviews. Setup-to-first-status-pack in one session is unchanged.
6. MVP: A — EPIC-001 + EPIC-002 (M0 + M1).
7. Pain statement in memory-bank/20-product.md: A — accepted as written (no longer an assumption).
8. Refused import vs unknowns.yaml (SA-Q1): A — a refused import writes nothing; the refusal lists every unmapped row and the exact command to add the missing instrument; the owner re-runs. NFR-10 holds unchanged; FR-02/FEAT-003 acceptance and ADR-0006/0007 are reworded to match.
9. Example book (SA-Q2): A — ship inputs (preset, synthetic broker CSV, prices); setup builds the book.
10. Compliance timing (SA-Q5): A — before every owner gate (design 6.3).
11. Missing price/FX at as-of (SA-Q7): A — use the last known price, shown with its date and flagged stale; an instrument never priced is excluded from weights and the coverage % is shown.
12. Trade described in chat (SA-Q8): A — owner supplies quantity, price, fees and currency; the core computes the cash change, the agent only transcribes; partial sells allowed; one position version per confirmed batch.
13. Unlabelled excess cash in M0 (SA-Q16): A — excess_must_be_labelled defaults to false in M0, turned on in M1.
14. Stale-data thresholds (SA-Q17): A — add stale_price_days (default 7) and stale_positions_days (default 45) to the M0 policy schema.
15. Interview setup (SA-Q20): A — preset-only setup in M0; interview path in M1.
16. Early agent evaluations (SA-Q23): A — a few agent-evaluation cases in M0 checking every figure in a report came from the core.
