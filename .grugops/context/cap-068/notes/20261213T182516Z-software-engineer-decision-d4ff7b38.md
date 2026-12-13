---
id: 20261213T182516Z-software-engineer-decision-d4ff7b38
kind: decision
by: software-engineer
at: 2026-12-13T18:25:16.375Z
verified_by: 
confidence: high
refs:
  - CAP-068
  - UAT-CAP-068
  - NFR-08
  - 15dee2ac
  - branch:grugops/ticket-to-pr-CAP-068
  - docs/privacy.md
  - 20261213T183000Z-orchestrator-decision-6018bdb4
supersedes: 
seal: sha256:f1194e9379b60da8f4dd7b65ab7bd0d7d3d6dd867523cb74902f1239b13fa160
---

# Software Engineer cap068-dev2: W-2 edit done, one commit 15dee2ac on grugops/ticket-to-pr-CAP-068 (parent a4072b0b)

Owner ruling "W-1 keep, W-2 change, W-3 keep" (Orchestrator 6018bdb4). Changed only `docs/privacy.md` line 49.

- Old: "Reads still run and report the same finding: `capdesk positions diff` gives the error `FILE_MISSING` and the warning `OUT_OF_BAND_PENDING`."
- New: "Two reads were measured and both refuse: `capdesk doctor` (above) and `capdesk positions diff`, which exits 2 with the error `FILE_MISSING` and the warning `OUT_OF_BAND_PENDING`. Other reads were not measured."
- Both facts come from the criterion 4 measurement table (doctor exits 2 with FILE_MISSING and UNCOMMITTED; positions diff exits 2 with FILE_MISSING and OUT_OF_BAND_PENDING). The "(above)" points to the table row; no new measurement was made.
- W-1 (backup refs/reflog sentence) and W-3 (later-release network promise) untouched.
- `test/docs/privacy.test.ts` did not pin the old sentence (it checks headings, link, section words, IMMUTABLE prefixes, and that codes are present in the section), so no test edit. Diff: 1 file, 1 insertion, 1 deletion. No existing test edited.

Runs: `timeout 300 taskset -c 0 npx vitest run test/docs/privacy.test.ts` 5/5 green (3.7 s); `npx prettier --check docs/privacy.md` clean. Ticket Board notes line added in CAP-068.md Trace on grugops/planning.

Not checked: `test/cli/cap068-removal.test.ts` (src and the table it reads are unchanged by this edit), the full suite and skip registry (gate), macOS. The page's "(above)" wording was not re-read by QE; that is the delta for cap068-qe2. No pushing, no merge.
