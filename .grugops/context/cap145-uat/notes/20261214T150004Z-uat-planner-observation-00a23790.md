---
id: 20261214T150004Z-uat-planner-observation-00a23790
kind: observation
by: uat-planner
at: 2026-12-14T15:00:04.829Z
verified_by: 
confidence: high
refs:
  - CAP-145
  - UAT-CAP-145
  - S24-1
  - R-024-1
  - R-024-3
  - SN145-1
  - SN145-2
  - SN145-3
  - NFR-10
  - NFR-14
  - b32e5a69
  - 3edf5351
  - 5a0e8522
  - memory-bank/plans/uat/UAT-CAP-145.md
  - 20261214T145205Z-orchestrator-decision-a9143bca
  - 20261214T145124Z-security-nfr-observation-df462ad2
  - 20261214T094221Z-qe-e2e-decision-64191f12
supersedes: 
seal: sha256:0b6904706a8939b51cd3f38b443c427c4ee52ed792a598360bdc5a64fdc99dda
---

# UAT-CAP-145 pack ready (cap145-uat): memory-bank/plans/uat/UAT-CAP-145.md at 5a0e8522, awaiting the owner

Candidate b32e5a69c2a2bd5f94f054e0ca6d924ebe7e4677 (grugops/qe-CAP-145); product head 3edf5351ee720baf0dda820833aabc023b41e266 (grugops/ticket-to-pr-CAP-145); base 8d00af88, whose src/test/docs equal local main f77493e4. Accepting human: Olger Oeselg. No agent signs.

- Scenarios: 5 (U1 setup plus 4).
  - U2: a normal run start (the control).
  - U3: `run start --harness` with a lone surrogate, sent through run() because a POSIX argv cannot carry one (its bytes arrive as U+FFFD, shown). One FLAG_VALUE_INVALID on field harness, exit 2, as JSON and text, in the book and in a non-book folder (no NOT_A_BOOK). The book fingerprint is unchanged.
  - U4: RUN_NOT_OPEN in the registry (exit 2) and the docs row. The open-run check is called through a stand-in `probe open` command plugged into run(), the same shape as QE's test, because no command calls it yet (QE G1). The finished run gives RUN_NOT_OPEN on run and on id, with the id only in data. Unknown and `../x` ids give RUN_NOT_FOUND. The fingerprint is unchanged.
  - U5: next run is 0002-status, doctor clean, commits 4.
- S24-1 (criterion 4), the 0-fs-call seam, abandoned/failed/damaged manifests and run-heap are on test evidence only, with an optional step that runs the six light CAP-145 files singly.
- Rehearsal: U1 to U5 ran twice, end to end, from the pack's own blocks.
  - The runs used dash and then bash, each in a fresh scratch folder built with git archive, npm ci and npm run build.
  - Each output was diffed against the expected blocks, with only today's date, the hash and the head filled in. Both runs matched.
  - Optional step on the same build: 2, 38, 8, 3, 6 and 18 tests passed (taskset -c 0, --maxWorkers=1).
  - At base 8d00af88 the same surrogate --harness gave exit 0 and a committed run, which `run status` then refused (FILE_MODIFIED, not valid YAML). That is R-024-1 and is cited as the before picture.
- Limitations: L1 to L13.
  - L1 SN145-1: LOW, accepted under delegation ecadf64c.
  - L2 SN145-2: carries R-024-3.
  - L3 SN145-3: advisory to CAP-025, CAP-033 and CAP-050.
  - L8 (QE G6): no gate at b32e5a69 yet, UNKNOWN - verify.
  - L9: E-1.
- Before merge:
  - The owner signs "CAP-145 E-1" on a separate line.
  - The QE files ride along.
  - The batch gate runs twice (+2 files, +44 tests).
  - CAP-145 merges before CAP-025 and CAP-026.
  - The trial merge with main f77493e4 and with integration-batch-47 eb430dec is clean.
  - Hosted CI is green.
- UAT result: pending the owner. Board not edited; the ticket stays for the Orchestrator (lean mode).
