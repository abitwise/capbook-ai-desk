---
id: 20261128T175814Z-security-nfr-decision-beeb88c4
kind: decision
by: security-nfr
at: 2026-11-28T17:58:14.073Z
verified_by: 
confidence: high
refs:
  - CAP-006
  - CAP-055
  - CAP-004
  - CAP-017
  - ADR-0002
  - ADR-0007
  - NFR-01
  - NFR-04
  - src/cli/main.ts
  - docs/commands.md
supersedes: 
seal: sha256:04b5e9c62b748099c7b16966053ccff41e6a5afd00b271ecd63a910656fb6b21
---

Accepted risks for CAP-006, Security/NFR step 13 (subtask cap-006-sec, 2026-11-28). Result PASS_WITH_RISKS at 970eb0f on grugops/ticket-to-pr-CAP-006; the evidence is in the Security/NFR observation note published with this one. There are no required fixes.

Each risk below names an owner. The human owner confirms the list at merge (Workflow 04; humans hold merge). None of these risks is an ASVS L1 failure, so no default severity is overridden.

A1. Untrusted-text echo in output. LOW now. It becomes MEDIUM once non-argv content is echoed.
- What: usage messages and `as_of` on a refusal echo the caller's argv as given.
  - In --json, C1 controls, DEL, and bidi, zero-width and tag characters are written raw (N1/N2).
  - In text mode, bidi, zero-width and tag characters are written raw.
  - In text mode, an LF inside an echoed value starts a forged `capdesk:` line on stderr (L4).
- Probed at 970eb0f:
  - JSON as_of bytes `c2 9b 33 31 6d e2 80 ae e2 80 8b`;
  - `frob\ncapdesk: OK: forged line` printed a separate `capdesk: OK: forged line` line.
- Also: on a refusal, `as_of` is any argv string, so it is a date only when `ok` is true (docs/commands.md `## Output`).
- Why accepted: in CAP-006 only the caller's own argv reaches these paths, and the caller already controls the process. C0, DEL and C1 are escaped in text mode, and no ESC byte is written.
- Fix: CAP-055, under ADR-0002 rule 4 and ADR-0007 Output (gf-arch15). It must land before CAP-017 exposes broker CSV content, and before M0 exit. CAP-007 keeps entry names in `data`, per ADR-0007.
- Owner: tech-lead (routing to CAP-055).

A2. Stack trace on stderr. LOW.
- What: INTERNAL_ERROR writes the thrown value's stack, with absolute paths, to stderr in both modes. stdout carries err.message.
- Why accepted: a local, single-user CLI with no remote consumer, and the stack aids diagnosis. V16.5.1 (generic message) is L2, not L1.
- Revisit when a later ticket wraps library errors whose messages quote file content.
- Owner: tech-lead. This carries over from the early read 20261128T001206Z-security-nfr-observation-6fc7d2c5 and re-plan 20261128T001624Z-tech-lead-decision-007f0bcf.

A3. Last value wins for repeated non-profile flags. LOW.
- What: `--book`, `--as-of` and a command's own flags keep the last value given.
- Why accepted: none of them is a safety control. `--profile` is (NFR-04), and it now resolves to its most restrictive value (S2 closed).
- Owner: tech-lead (re-plan 007f0bcf).

A4. NFR-01 platform coverage. LOW.
- What: the Node 24.11.0 floor, macOS, and whether Node 24.11 has a Temporal global, are UNKNOWN - verify. Every determinism result here is on Node v26.12.1 on Linux only.
- Why accepted: CAP-004's CI matrix is where NFR-01's "every CI Node version on Linux and macOS" is measured.
- Owner: tech-lead, until CAP-004 runs.

Not an accepted risk, advisory for the `run start` ticket: a command that redeclares `profile` in its own options overrides the global's type. Probed: as a string, the most-restrictive rule holds; as a boolean, it fails closed. That spec should not redeclare `profile`.

Ask the owner once at merge: "CAP-006 Security/NFR PASS_WITH_RISKS: accept A1 (argv echo of escape-set characters and LF in text mode until CAP-055), A2 (stack traces on stderr), A3 (last-wins for non-profile flags) and A4 (Node 24.11 and macOS unverified until CAP-004), each owned by the Tech Lead — yes or no?"
