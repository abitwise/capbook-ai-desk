---
id: 20261206T121602Z-security-nfr-observation-c1743028
kind: observation
by: security-nfr
at: 2026-12-06T12:16:02.055Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - CAP-123
  - NFR-15
  - NFR-14
  - NFR-10
  - NFR-01
  - ADR-0007
  - ADR-0014
  - ASVS-V5.2.1
  - ASVS-V5.3.2
  - ASVS-V1.2.5
  - ASVS-V2.3.1
  - R-017-1
  - R-017-2
  - 20261206T121556Z-security-nfr-decision-d3275519
  - 20261206T100756Z-orchestrator-decision-61daf04d
  - 20261129T113703Z-compliance-officer-decision-0c8593ba
supersedes: 
seal: sha256:3cf5e09ff6773f902fd96ce265350ad92b4a9e0271c4124b1bae71e728f3f3e0
---

Security/NFR, subtask cap-017-sec, 2026-12-06. Accepted risks, hand-offs and the trace line for CAP-017 at candidate 182f3d4427390438c2d0d2224673db3ac164557f. The rulings and evidence are in Security/NFR decision note 20261206T121556Z-security-nfr-decision-d3275519.

## Trace
- Result: PASS_WITH_RISKS. No required fix, no finding. Nothing high, so nothing blocks under block_on: high.
- ASVS L1 items reviewed:
  - PASS: V5.2.1, V5.3.2, V1.2.3, V1.2.5, V1.3.2, V2.1.1, V2.2.1, V2.2.2, V5.2.2, V8.2.1, V11.4.1, V15.3.1.
  - PASS with R-017-2: V2.3.1.
- NFRs reviewed:
  - NFR-14 PASS.
  - NFR-10 PASS.
  - NFR-01 PASS (QE evidence).
  - NFR-15: probe evidence that the dry run's peak equals the apply's, and that F-074-1 holds. CAP-123 still owes the durable 1536 MiB child evidence (the R-074-1 condition), and the In UAT hold stands.
- Security/NFR L1 (gate condition), L3 (with the two A2 kinds), L4 and L5: PASS.

## Accepted risks: each needs the owner's name
Both are LOW, so the Orchestrator may record them under the owner's standing delegation for low items (ecadf64c, as applied in 065d6b6f), naming Olger Oeselg as risk owner.

R-017-1, LOW (L3 narrowed by ADR-0007 A2, cap-017-arch): the caller's `--account` value appears in the CASH_NEGATIVE `message`.
- What: an account id is any non-empty string (FEAT-003). The rows stage forces it to equal the file's account cell, and in the agent flow the agent may copy it from the export. So free text from outside can reach `message`, which was fixed text before this ticket. An agent that acts on `message` text, rather than on `code` and data slots, could be steered by it.
- Controls in place:
  - escaped in both modes (probe P1: LF, U+202E, ESC and BEL all escaped, one `capdesk:` line);
  - never in a hint;
  - one warning code only, on one command;
  - volume bounded by the 1 MiB input;
  - the same value already appears in `data` and `retry_command`.
- Conditions:
  - the exception stays limited to `positions import`, to the argv value and to `message`;
  - any other command or code that wants a caller value in `message` needs its own ADR-0007 amendment and a Security/NFR review;
  - kit roles keep reading `code` and data slots, not message prose, as instructions.
- Deadline: none, while the conditions hold.

R-017-2, LOW (V2.3.1; ADR-0014 residual A5, cap-017-arch): the apply is not bound to the dry run's file outside a run.
- What: the owner approves after reading the dry-run diff. If the file changes before the apply, the apply stores the new bytes. Only the head binds the two steps.
- Controls in place:
  - `origin.file` records the stored bytes' sha256, so the change shows in the version, the diff and the ledger;
  - inside a run, VERDICT_REQUIRED binds by content hash (ADR-0021);
  - `policy set` and `instruments set` have the same gap.
- Why the owner must name it: ADR-0014 records it as accepted by the Architect. The owner's 61daf04d acceptance covers B2 and A4 only, so A5 has no named owner yet.
- Fix direction, if ever wanted: an additive `--expect-file sha256:<hex>` (ADR-0014).
- Deadline: none for M0. Re-rate before any unattended or scheduled apply outside a run.

## Ruled not a security issue (no risk record)
- QE G-1: the exact commands do not round-trip a dash-leading account or file name. Every probed variant fails closed (exit 2, usage error, book byte-identical), and none can become a write. It is a functional defect for the Tech Lead and then the owner, and the fix QE proposed is cheap. Forward condition: later exact commands that are not dry runs, or that carry cell text in an option-value slot, use `--flag=value` and `--`.
- QE G-2: dry run only, warned, and the apply is refused. It is an FR-02 item for the Architect.
- 64-bit imports/ name prefix: a crafted collision gives FILE_IMMUTABLE with nothing written. INFO.

## Hand-off required before the ticket leaves In Security/NFR: Compliance Officer check or the owner's waiver
Role stop rule: the change handles financial data. The CAP-015 precedent ran a check (0c8593ba). New with CAP-017:
- The raw broker export is stored byte for byte as imports/<id16>.csv in the book and in its git history. It holds account ids that may be real account numbers (0c8593ba classification). Compliance C1 (no erasure of immutable history) now covers imports/ too.
- The file path as given is echoed in `retry_command` and `map_command`. The ticket's test notes keep "whether a stored run artifact can quote a dry-run result" as UNKNOWN - verify, for the Compliance Officer.
- Compliance C5 (origin.source from `--source` only) is met: criterion 26, QE.
compliance_regime is [], so it is likely ADVISORY only. That is the Compliance Officer's call, not mine.

## Still open (not Security blockers)
- UNKNOWN - verify: zsh/macOS for criterion 23, Node 24.11, and the NFR-15 margins on macOS.
- Host protection: main is unprotected (QE 1d396c11). A human confirms before merge.
- CAP-123 must land before CAP-017 leaves In UAT (R-074-1, F-074-1).
- A merge-order re-declaration with CAP-022 is pending (codes.test.ts O-3 69 -> 78). If the rebase changes src/core/positions/import.ts, src/core/book/writer.ts or src/cli/commands.ts (beyond the registry line), Security/NFR asks for a delta check of that diff only.

## Board
Recommendation only (this task edits no board): In Security/NFR -> Ready for UAT once (1) the owner's name is on R-017-1 and R-017-2, and (2) the Compliance check or the owner's waiver is recorded.
