---
id: 20261129T171455Z-orchestrator-decision-8a14f4cf
kind: decision
by: orchestrator
at: 2026-11-29T17:14:55.261Z
verified_by: 
confidence: high
refs:
  - CAP-070
  - CAP-066
  - CAP-008
supersedes: 
seal: sha256:067fdb724668a89bdce0e165a19a63b0aa56bc232c7e34c4ad2be1cdb59649de
---

Security/NFR result applied, 2026-11-29 (note 20261129T171420Z-security-nfr-decision-6a8f404e; cap-070-sec closed). PASS_WITH_RISKS at 82c1d2b, with no required fix. R-066-2 is closed for config.yaml once CAP-070 merges to main. The `.capdesk` directory-swap residual (LOW) stays on CAP-008/009 under the existing CAP-066 deadline.
Accepted under the owner's delegation (owner set 66b50c2e item 5(c), extended by 5f3bcc59). Risk owner: the owner.
- QE gap 1, LOW: a socket swapped in after the lstat gives ENXIO, and the CLI reports INTERNAL_ERROR. It fails closed: nothing is read and nothing hangs. Home: CAP-008. When it moves the config read onto readBookFile, it maps ENXIO (Linux) and EOPNOTSUPP (macOS) to "not a regular file", and updates the QE pin in test/core/book/config-race-qe.test.ts (~l.224) as a declared change. Deadline: the CAP-008 config-read move or M0, whichever is first. BA/PM adds this to CAP-008.
- QE gap 2, INFO: a swap to another regular file or a hard link passes fstat. No new control: a dev/ino compare would not catch a hard link already in place.
- QE gap 3, INFO: macOS. It closes on the first macOS CI run of a pushed main that contains CAP-070; a failing race test there reopens CAP-070. Deadline: M0.
- INFO: on Windows the flags are 0. Windows is not in the CI matrix.
Moved In Security/NFR -> Ready for UAT. Accepted under UAT option A at 82c1d2b (per-ticket UAT option A is delegated; the owner said "decide best recommendations"). It stays in Ready for UAT, because In UAT is over its limit (6/4, note ab7c9d61) and I said no ticket enters until In UAT is back under 4. After the owner pushes, CAP-070 moves to In UAT, merges into local main with the full gate, and then CAP-008 can start.
