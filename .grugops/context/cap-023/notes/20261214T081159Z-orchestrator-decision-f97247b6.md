---
id: 20261214T081159Z-orchestrator-decision-f97247b6
kind: decision
by: orchestrator
at: 2026-12-14T08:11:59Z
verified_by: 
confidence: high
refs:
  - CAP-023
  - cap023-sec
  - 3c3dac0b
  - f48355af
supersedes: 
seal: sha256:4a7820886e8be92e9911d782805de3e248fda4eecbc5664954abfd0696f800a7
---

Routing cap023-sec -> grugops-security-nfr. CAP-023 is In Security/NFR after QE PASS with gaps (3c3dac0b, 3de00c24, 489ff15b) at product baa7e488, QE branch grugops/qe-CAP-023 27fc430f (27 QE cases; must merge with the ticket). Review NFR-15 (criterion 7: heavy child not re-run by QE; engineer evidence f48355af: maxRSS 1562 MiB at the 1536 MiB heap limit, 1392 MiB at 1280 MiB), NFR-01 determinism, the data-key / names-from-data rule (prototype and integer-like names, text quoting), NFR-14 fixed text if applicable, and the decision-15 behaviour change QE flagged (cash line out of range now disables weight figures in a cash-sleeve book). Note QE gap G-4: CAP-128 G-3 applies where CAP-023 and CAP-128 meet. Single-file vitest under `taskset -c 0` only; do not take the suite lock (overnight chain, then batch 47); no heavy re-run - if NFR-15 evidence is insufficient, say what run is needed and the Orchestrator schedules it under the lock. Never `git stash`, push, or touch main. Outcome PASS / PASS_WITH_RISKS / FAIL; risks rated; move to Ready for UAT (or back); Board line; stage only your own files; `claim.js done cap023-sec`. LOW risks may be accepted by the Orchestrator under ecadf64c; MEDIUM needs a written recommendation.
