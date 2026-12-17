---
id: 20261217T022207Z-software-engineer-observation-e51fffb1
kind: observation
by: software-engineer
at: 2026-12-17T02:22:07.980Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - ADR-0030
  - S24-2
  - NFR-10
  - NFR-14
  - 20261214T224930Z-tech-lead-decision-fa2b8330
  - d939ee78
supersedes: 
seal: sha256:cf5dc064655f4c70a9eb0fd6e3f0efd4e71f31ddad5bb737aedfe44ba9376342
---

CAP-025 checks at d939ee78, tree clean. lint, typecheck, build exit 0.
T1 gate: PASS. node v26.14.0, taskset -c 0, 1 worker. base main, merge base fdc9d3db. vitest exit 0, 398 files, 10043/10043, N = 0, registry exit 0, Lines 98.77, wall 3027 s. CAPDESK_T1_EXCLUDE = parse-work-calibration-p4b-2, parse-work-calibration, parse-work-p4b-qe (as the selector printed); every other heavy file ran, run-heap.test.ts included.
Earlier runs: 24556757 RED (1 failure, test/build/invisible-chars: raw U+202E and U+200B in the new test file, fixed at 1a76173c); 1a76173c green 10043/10043.
New tests on the base src: 61 of 67 red; criterion 19 red. 9 mutations of src/core/run/commands.ts: all caught.
Files: src/core/run/{manifest,commands}.ts, src/core/codes.ts, src/cli/commands.ts, docs/commands.md; tests test/core/run/cap025-outcome, test/cli/cap025-run, test/cli/cap025-seams, test/cli/run-heap (appended), test/helpers/cap025.ts.
Not checked: macOS; hosted CI; a merge with CAP-026; a real dry run, verdict, gated store and finish end to end (CAP-050, CAP-051); heap of `run start` reading a near-limit latest manifest (R-024-3 stays carried).
