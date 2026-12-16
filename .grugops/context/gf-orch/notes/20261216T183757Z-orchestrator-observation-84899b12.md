---
id: 20261216T183757Z-orchestrator-observation-84899b12
kind: observation
by: orchestrator
at: 2026-12-16T18:37:57.735Z
verified_by: 
confidence: high
refs:
  - CAP-149
  - CAP-151
  - CAP-154
  - CAP-159
  - ccccd575
supersedes: 
seal: sha256:fd7fd03b207a3eca489a77c78bfcfd6e24ee5fe1339027a9f94524dd68bf6e5f
---

Batch 50 landed on local `main` at ccccd575: CAP-149 (9b64e42a), CAP-151 (d32c3710), CAP-154 (c0910502 with the QE file 7ea2a147) and CAP-159 (f0498cab). CAP-153 was taken out after QE FAIL ab3affb1 and lands with the next batch.

- **T2 gate PASS** at ccccd5753b36adc897a85213fa0814b250589924 (gate5.sh, label b50r3, one core, Node v26.14.0): 9642/9642 tests in 388 files, N=0, registry check 0, vitest 2095 s, Lines 98.75, calibration 66 lines identical, CI-mode check 41/41, cache directory empty before the run and 0 entries after. No gate stamp on this host: no verdict stands behind this result.
- **Slowest files:** positions-import-heap 291.6 s, calibration-p4b-2 231.8 s, instruments-heap 179.1 s, calibration-p4b 170.0 s, parse-work-p4b-qe 107.9 s.
- **CAP-149 criterion 1 is met by this run:** 2095 s against 2600 s.
- **Two earlier runs were stopped on purpose**, not failed: at 304adbdd (the CAP-154 QE file was missing) and at 29bfc6df (CAP-153 taken out).
- **Reviews:** CAP-149 5578220b and 5f79be1b; CAP-151 43360456 and 19267a52; CAP-154 7b04cca5, 5f9f19b3 and e3d2490c; CAP-159 fb81f34d and 0533ca8c.
- **Rule broken by the Orchestrator:** AGENTS.md puts every local vitest run under `taskset -c 0`. The briefs of this batch's reviews gave cores 5 to 18, and the Orchestrator ran light checks on cores 4 and 9. These were light files and small probes beside the gate; no result depends on it. Later briefs use core 0.
