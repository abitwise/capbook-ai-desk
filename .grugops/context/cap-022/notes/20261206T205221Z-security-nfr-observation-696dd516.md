---
id: 20261206T205221Z-security-nfr-observation-696dd516
kind: observation
by: security-nfr
at: 2026-12-06T20:52:21.026Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - CAP-023
  - CAP-068
  - NFR-01
  - NFR-10
  - NFR-15
  - NFR-14
  - NFR-08
  - NFR-04
  - ADR-0011
  - ADR-0017
  - ADR-0006
  - ASVS-V1.2.3
  - ASVS-V1.2.5
  - ASVS-V1.3.2
  - ASVS-V2.1.1
  - ASVS-V2.2.1
  - ASVS-V2.2.2
  - ASVS-V2.3.1
  - ASVS-V5.2.1
  - ASVS-V5.2.2
  - ASVS-V5.3.2
  - ASVS-V11.4.1
  - ASVS-V15.1.1
  - ASVS-V15.2.1
  - ASVS-V15.3.1
  - R-022-1
  - R-022-2
  - 20261206T205215Z-security-nfr-decision-be801775
  - 20261129T100240Z-orchestrator-decision-ecadf64c
  - 20261129T235119Z-security-nfr-decision-5e1168e7
  - 20261129T235220Z-orchestrator-decision-f9cf5371
supersedes: 
seal: sha256:932f1d329bc5b7407c6d02e4dc07c2f4c3dc17606a81390eaefc2d4259d48f35
---

Security/NFR, subtask cap-022-sec, 2026-12-06. Result, trace line, accepted risks and hand-offs for CAP-022 at candidate c0900a97229012a86e061e898ffb27fa999dc113. Evidence and rulings: Security/NFR decision note 20261206T205215Z-security-nfr-decision-be801775.

## Trace
- Result: PASS_WITH_RISKS. No required fix and no finding. Nothing is high, so nothing blocks under block_on: high. Ready for UAT on Security/NFR grounds once the compliance step below is settled.
- ASVS L1 reviewed:
  - PASS: V1.2.3, V1.2.5, V1.3.2, V2.1.1, V2.2.1, V2.2.2, V2.3.1, V5.2.1, V5.2.2, V5.3.2, V11.4.1, V15.1.1, V15.2.1, V15.3.1.
  - Every other L1 item: not applicable (local CLI read).
- NFRs reviewed:
  - NFR-01: PASS on Linux and Node 26.12.1; macOS and Node 24.11 are UNKNOWN - verify until the branch runs on CI.
  - NFR-10: PASS.
  - NFR-15: PASS. The peak heap is 1152-1280 MiB in all three master shapes, against the 1536 MiB cap.
  - NFR-14: PASS.
  - NFR-08: PASS (no network or telemetry import).
  - NFR-04: PASS (readonly allowed, nothing written).

## Accepted risks: each needs the owner's name
Both are LOW. The Orchestrator may record them under the owner's standing delegation for low items (ecadf64c, as applied in 065d6b6f and for R-017-1/R-017-2), naming Olger Oeselg as risk owner.

R-022-1, LOW (integrity of figures; ADR-0011 read rule). A valid `prices/<d>.yaml` dated on or before the as-of that was edited or placed by hand, and not adopted, is used in the figures with only OUT_OF_BAND_PENDING warnings. The same holds for a hand-edited valid `instruments.yaml` (SA-Q77).
- Why: reads warn and still answer (ADR-0011 line 134). Only an invalid or non-regular dated file fails closed (criteria 17 and 30). QE ca46c105 saw V move to 99.00 with only the warning.
- Controls in place:
  - one OUT_OF_BAND_PENDING per finding, with no cap, in both output modes;
  - the `prices=` id (data.inputs.prices) changes with any close or rate used, so a later verify can see it;
  - the kit's Desk Lead refuses `run start` and handles a mid-run OUT_OF_BAND_PENDING (kit/roles/desk-lead.md section 7);
  - a submit is a write, and it refuses while findings pend;
  - a link in place of prices/ is never followed (no prices, plus the scan warning), and a date-named link, FIFO or directory is FILE_MODIFIED.
- Conditions:
  - reads keep the per-finding warning;
  - CAP-027, CAP-028 and CAP-030 never store or render figures while OUT_OF_BAND_PENDING is pending;
  - kit roles that quote compute figures (Portfolio Analyst, Bookkeeper) surface the warning before quoting.
- Deadline: none, while the conditions hold.

R-022-2, LOW (availability and wall time; no NFR target, perf_p95_ms is n/a). compute's read time is quadratic in the number of dated prices files.
- Cause: readPricesFile goes through readBookFile, whose locate() lists the book root and prices/ again for every file. So prices/ is listed 1 + N times, not once.
- Measured on the built dist (20 closes per file): 1000 files 0.96 s, 3650 files 5.2 s, 7300 files 14.1 s, 14600 files 77.3 s.
- Impact: a book with many years of daily manual prices, or a hand-placed flood of dated files, makes compute slow. Each hand-placed file is also flagged by the scan. Memory stays flat. Nothing is wrong in the result.
- Follow-up (not required for this ticket): read each listed entry without listing again. That means readListedFile (ADR-0006 gf-arch41) inside the CAP-021 reader, or the index or cache that d14 "Cost" defers.
- For the Architect, one question, non-blocking. ADR-0017 d14 and docs/commands.md:274 say compute lists prices/ "once". Does a re-listing per file read meet that? If not, amend the text or put the follow-up on the backlog. The Tech Lead (NFR owner) should also correct the linear "about 1.1 ms per file" reading in fb7e5b60.
- Deadline: none.

## Covered by an existing owner approval (no new name needed)
- NFR-15 headroom of 256 to 384 MiB (17 to 25%), and process RSS up to 1632 MiB. This is the same band the owner approved in gf-arch44 P3, and RSS is outside the target.
- Condition: the criterion 18 heavy child stays never-skipped. CAP-023 (which extends data) re-runs it, preferably with the CAP-011 canonical block master, the NFR-15 evidence-of-record shape. My bracket of that shape is in the decision note.

## Merge-time checks for the human (not findings)
- The ADR-0016 CI matrix (macOS, Node 24.11) is green on the branch. This covers NFR-01, the criterion 24 conversion vector, and the SA-Q80 timing of the 24-run matrix.
- Re-declare E-1 and E-4 if CAP-017 merges first (fde74343).

## Compliance Officer hand-off
Yes, under the role's stop rule: CAP-022 handles the owner's financial data. It reads holdings, cash, prices and FX, and outputs V, weights and the stored strings. It stores nothing new: no file, ledger entry or commit, and no new recipient, network call or telemetry. Its output reaches the model provider in the agent flow, the same exposure as CAP-062's `positions diff`. That exposure is CAP-015 Compliance C5, placed in CAP-068 (docs/privacy.md, still in Backlog).
- The precedent route applies (CAP-062: Security 5e1168e7, Orchestrator f9cf5371). The Orchestrator either routes a short Compliance Officer check, or records that C5 is already placed and covers compute's output. Either settles it.
- My recommendation is the second route: compute adds no data category, store or recipient beyond what C5 already names.
