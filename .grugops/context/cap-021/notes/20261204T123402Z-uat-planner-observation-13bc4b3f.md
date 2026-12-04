---
id: 20261204T123402Z-uat-planner-observation-13bc4b3f
kind: observation
by: uat-planner
at: 2026-12-04T12:34:02.910Z
verified_by: 
confidence: high
refs:
  - CAP-021
  - UAT-CAP-021
supersedes: 
seal: sha256:0d3e08b5d7bcd5a3aa0a4b9b475744d0a4b580bf9c2e073cc3a544af1af21ca6
---

CAP-021 owner acceptance at 9c83be1. Goal: record a close and a direct FX rate in a synthetic scratch book with ETF-WORLD in EUR. Expected: enter close 101.25 and USD/EUR 0.92 for 2026-11-27; each writes one dated entry, one ledger record and one commit. Repeat the identical close: NO_CHANGE and no write. Change the recorded value: PRICE_CONFLICT and no write. Required/invalid date, invalid currency and malformed decimal should refuse per the ticket. Evidence: QE 114/114 at 9c83be1 (note 648d4284); criterion 13 checked at this head by both 1536 MiB children in engineer note aef65cc8. CAP-045 owns corrections; Node 24 and macOS matrix evidence remains open. Exit: owner accepts the behavior and separately signs O-1 through O-11 in the ticket before integration. Rollback during acceptance: discard the synthetic scratch book and withhold acceptance.
