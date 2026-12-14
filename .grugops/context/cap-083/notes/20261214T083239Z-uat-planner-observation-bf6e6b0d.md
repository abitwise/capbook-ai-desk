---
id: 20261214T083239Z-uat-planner-observation-bf6e6b0d
kind: observation
by: uat-planner
at: 2026-12-14T08:32:39.739Z
verified_by: 
confidence: high
refs:
  - CAP-083
  - cap083-uat
  - UAT-CAP-083
  - 3751712d
  - bee62b88
  - 78e02bd8
  - R62-2
  - NFR-10
  - S83-2
  - S83-3
  - memory-bank/plans/uat/UAT-CAP-083.md
supersedes: 
seal: sha256:0334e32e177c4b81036510918713ae6cbc4f33b3741a657b9c43b252a60ef4b3
---

# UAT-CAP-083 pack for bee62b88 (pack pointer; observation, not artifact-ref: no gate run exists at bee62b88 to bind); CAP-083 Ready for UAT -> In UAT

Pack: `memory-bank/plans/uat/UAT-CAP-083.md` (ref UAT-CAP-083), task cap083-uat, routing 3751712d. Candidate `bee62b88` on `grugops/qe-CAP-083` (product `78e02bd8` on `grugops/ticket-to-pr-CAP-083` plus the QE file `test/cli/cap083-qe.test.ts`, 20 cases). Accepting human: the owner, Olger Oeselg. No sign-off recorded; no agent signs.

## Scenarios (7, owner-run, synthetic scratch book from the example accounts DEMO-A-0001/DEMO-B-0002; made-up ids X=1111222233334444, Y=5555666677778888; damaged files `broken <n>`)
- U1 setup (git archive, npm ci, build, init); U2 two versions and the clean V1->V2 two-reference diff (exit 0, 5 lines, commits 4).
- U3 criterion 1: X and Y at 201 each -> exit 2, 402 errors: X's 200, X's count(201), Y's 200, Y's count(201).
- U4 the text form: stderr count lines at lines 401 and 803, 400 mismatch lines, empty stdout.
- U5 criterion 2 (Y says 205) and the bound (250+250 -> still 402).
- U6 criterion 3 both orders (X with sha256:X+b*48, and reversed): 202, files once, two count lines; X at exactly 200 + Y 201 -> 401, only Y's count line (boundary guard).
- U7 criterion 4, CAP-082: `chmod 000 positions` -> 1 error, `the directory cannot be listed (EACCES)`; clean-up, diff and doctor clean, commits 4 throughout.
- Listing-fault orders (race and reverse race, S83-1): test evidence only (one listing of four must fail; needs the seam); optional single-file runs of the two CAP-083 test files in the pack.

## Limitations L1-L10
S83-2 INFO (prefix matching); S83-3 / QE G-1 INFO (no gate at bee62b88: expected 342 files, 9107 tests, N=0, UNKNOWN - verify, batch gate covers it); QE G-2 INFO; listing-fault orders test-only; OUT_OF_BAND_PENDING warnings one per hand-placed file (existing scan, out of scope); CAP-062/CAP-082 rules unchanged; no docs change; no E-lines; no compliance hand-off; zsh/macOS not rehearsed, U7 not valid as root.

## Acceptance question (verbatim)
"Olger, do you accept CAP-083 (positions diff keeps the count problem of every reference whose read stopped: 402 errors, not 401; R62-2) at candidate bee62b887bb59c37208a246c8c58024100a43ce2 on grugops/qe-CAP-083 (product head 78e02bd80562c4c6b4c4304d8c0d4dbacbeba89c on grugops/ticket-to-pr-CAP-083), on the evidence of scenarios U1 to U7 and the listing-fault orders on test evidence, with limitations L1 to L10 (S83-2 and S83-3 INFO under your delegation, no gate run at bee62b88 yet, no E-lines)? Answer accept, accept with notes, or hold (name the scenario), with your name, the date and your shell."

## Board
Ready for UAT -> In UAT (owner: Human owner). Awaiting the owner's answer. Lean mode: the ticket stays In UAT for the Orchestrator after sign-off.
