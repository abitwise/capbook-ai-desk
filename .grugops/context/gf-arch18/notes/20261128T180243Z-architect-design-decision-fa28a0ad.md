---
id: 20261128T180243Z-architect-design-decision-fa28a0ad
kind: decision
by: architect-design
at: 2026-11-28T18:02:43.862Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - ADR-0026
  - ADR-0022
  - ADR-0009
  - ADR-0006
  - CAP-019
  - CAP-010
  - CAP-011
  - CAP-017
  - CAP-031
  - CAP-032
  - CAP-033
  - NFR-01
  - NFR-10
  - req:FR-02
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
supersedes: 
seal: sha256:01fc3f24eadb911c1ae7e9e2957af55539108910da589c60abcc7e391a1474d8
---

Architect/Design, gf-arch18, ruling 2 of 3: the 200-error cap and the shared input-file reader for CAP-019, CAP-010 and CAP-011. Answers BA/PM note 20261128T174534Z-ba-pm-observation-ffd12b69 items C and D, and the "Open" item of gf-arch17 note 20261128T173337Z-architect-design-decision-646da54f. ADR-0007 Output is amended, marked (gf-arch18): Status, two sub-bullets under "The error list is capped at 200", one clause on "Nor is any other command", Alternatives, Consequences and Rollback. ADR-0026 is not edited.

CAP-019 (generic JSON import):
- Reader: yes, already. CAP-019 is positions import with a JSON file, and ADR-0026 "Reading an input file" names the <file> positional of positions import. No amendment.
- Cap: yes, already, because the cap covers positions import's row check. Amended only to state the order: the JSON stage takes the place of the CSV and header stages; the rows stage runs in array order; the input file read comes first and is part of the check.
- UNKNOWN - verify, for CAP-019 analysis, not decided here: whether a JSON row error carries line, or a field such as [3].quantity (NFR-10 asks for file, line or field).

CAP-010 (policy validate and policy set) and CAP-011 (instruments set):
- Can they exceed 200 from a 1 MiB file? Yes. Each check lists every fault it finds (ADR-0026 gf-arch13). Measured 2026-11-28 with yaml 2.9.1 and zod 4.6.7 (lockfile versions), Node v26.12.1, Linux, scratch script outside the repository, with stand-in schemas written from ADR-0006 (not CAP-010 or CAP-011 code, which does not exist):
  - instruments file, 1 MiB of "- 1" lines: 262,144 faults; of "- {id: a}" lines: 419,428 faults; under 1 s; up to 612 MB RSS;
  - policy whose sleeves fill 1 MiB with "- {id: a, target: 2}": 45,590 faults.
- So the cap extends to them: the check of the named policy file in policy validate <file> and policy set <file> (dry run and apply; ADR-0006 schema and rules, ADR-0009 SLEEVE_IN_USE and the --instruments merged-master check), and the merged-master validation of instruments set <file> (dry run and apply), each including the input file reads before it. Same constant, same data.errors_total, no data.unmapped[]. Errors kept in the order the check builds; the Tech Lead plan names it and a test asserts it (NFR-01). Text-mode line, for example: "200 of 1234 errors shown; fix these and run the command again to see the rest."
- Reader: CAP-010 and CAP-011 already carry it (gf-plan9 criteria). Confirmed here, as BA/PM asked in CAP-011: policy validate <file> --instruments <draft> reads both files the same way as policy set --dry-run --instruments, every file fault listed, the positional first (ADR-0026 says "one check needs two files"; it applies to both commands).
- No owner decision changes: "lists every fault" for these checks is an Architect rule (ADR-0026 gf-arch13), not owner decision 8. gf-arch17's rejection of "one cap in fail() for every command" stands; this names two more checks.

Not ruled, for a later Architect pass: verify reports every failing record mention in file order (ADR-0022 rule 3), so a 1 MiB artifact could give thousands of REF_* errors (CAP-032, CAP-033); the CAP-031 block checks may too. Both UNKNOWN - verify; named in ADR-0007 Consequences (gf-arch18).

NFR impact: NFR-10 holds (exit 2, codes, book unchanged); NFR-01 holds (no new sort, deterministic order). Output size of these refusals falls from tens of MB to about 34 KB.
