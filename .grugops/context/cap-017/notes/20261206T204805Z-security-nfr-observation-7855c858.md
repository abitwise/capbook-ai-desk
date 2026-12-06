---
id: 20261206T204805Z-security-nfr-observation-7855c858
kind: observation
by: security-nfr
at: 2026-12-06T20:48:05.588Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - CAP-123
  - CAP-018
  - CAP-020
  - CAP-050
  - NFR-10
  - NFR-14
  - NFR-01
  - NFR-15
  - ADR-0007
  - ADR-0014
  - ASVS-V1.2.5
  - ASVS-V2.3.1
  - R-017-1
  - R-017-2
  - 8c06b4081623135b88150bbe7d73150a3e229587
  - 20261206T204801Z-security-nfr-decision-5f89c82a
  - 20261206T121602Z-security-nfr-observation-c1743028
  - 20261206T192559Z-orchestrator-decision-e38bebcc
  - 20261206T122019Z-compliance-officer-observation-aa257dc4
supersedes: 
seal: sha256:f14a466a55e4fc47d4b241d07a14b9aa9baf343c577e0fd5550ca372d952172b
---

Security/NFR, subtask cap-017-sec2, 2026-12-06. Trace line, risk status and hand-offs for the CAP-017 delta check at candidate 8c06b4081623135b88150bbe7d73150a3e229587 (diff 182f3d4..8c06b40). The rulings and evidence are in Security/NFR decision note 20261206T204801Z-security-nfr-decision-5f89c82a.

## Trace
- Delta result: PASS. No new risk, no required fix, no finding.
- Overall CAP-017 result at 8c06b40: PASS_WITH_RISKS. Nothing high, so nothing blocks under block_on: high.
- ASVS L1 items re-checked for the delta: V1.2.5, V1.2.3, V2.2.1, V8.2.1 and V2.1.1 all PASS; V2.3.1 unchanged with R-017-2. The other items in d3275519 are untouched by the diff and stand.
- NFRs re-checked: NFR-10, NFR-14 and NFR-01 PASS. NFR-15 is unchanged; CAP-123 still owes the durable evidence.

## The G-1 form
- CONFIRMED: `./` in place of `--` meets my forward condition (d3275519 section 5). It is better for this tool: a control flag added to the end of a returned command (`--profile readonly`, `--approval-file`, `--expect-head`) still parses as a flag.
- No disagreement between roles, and nothing goes to the owner on this point.
- The forward condition now reads (in the decision note):
  - `--<flag>=<value>` for every valued option;
  - `./` before a dash-leading file positional;
  - no `--`;
  - quoting by `joinCommand`;
  - a non-file positional that can start with `-` needs an ADR-0007 amendment first, and Security/NFR re-rates it there.
  - Binds CAP-018, CAP-020 and CAP-050.

## Accepted risks: unchanged
- R-017-1 (LOW), risk owner Olger Oeselg (e38bebcc). The conditions in c1743028 still hold: the account appears in a message only in CASH_NEGATIVE, never in a hint, on this one command.
- R-017-2 (LOW), risk owner Olger Oeselg (e38bebcc). Unchanged by the delta.

## New for the owner
Nothing new to decide.

## Hand-offs
- Compliance: in my view no re-check is needed. The delta handles no new data and stores nothing new. The file path echo only gains `./` for a dash-leading name, so CC-017-1 (aa257dc4) is unchanged. Whether to re-check is the Orchestrator's routing call.
- Still UNKNOWN - verify, as before:
  - zsh and macOS for criterion 23 and the G-1 round trip (quoted `--flag=` words should be immune to `magic_equal_subst`, but no run);
  - Node 24.11.
- Still open, not Security's: the Architect's question whether other master readers (prices set, the policy check, compute through `readInstruments`) pick the first entry for a repeated id over an unledgered master. Writes are refused by the scan and reads warn `OUT_OF_BAND_PENDING`. If a later pass finds a silent pick on a read that feeds an approval, Security/NFR wants to see it.
- Still pending:
  - The merge-order re-declaration with CAP-022 (codes.test.ts and book.test.ts).
  - If the rebase changes src/core/positions/import.ts, src/core/book/writer.ts or src/cli/commands.ts beyond the registry line, Security/NFR asks for a delta check of that diff only.

## Board
Recommendation only (this task edits no board or ticket): In Security/NFR -> Ready for UAT. Its conditions (the owner's name on R-017-1 and R-017-2, and the Compliance check) are met by e38bebcc and aa257dc4. The In UAT hold until CAP-123 is on local main stands (R-074-1, F-074-1).
