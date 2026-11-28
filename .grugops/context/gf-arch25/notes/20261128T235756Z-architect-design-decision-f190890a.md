---
id: 20261128T235756Z-architect-design-decision-f190890a
kind: decision
by: architect-design
at: 2026-11-28T23:57:56.987Z
verified_by: 
confidence: high
refs:
  - CAP-010
  - CAP-015
  - CAP-062
  - CAP-011
  - CAP-020
  - FEAT-002
  - ADR-0026
  - ADR-0006
  - ADR-0007
  - ADR-0009
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
  - memory-bank/50-decisions/ADR-0006-book-layout-m0.md
  - memory-bank/50-decisions/ADR-0007-cli-contract-m0.md
  - memory-bank/50-decisions/ADR-0009-instrument-master-writer.md
  - 20261128T234720Z-tech-lead-decision-7b741391
  - 20261128T234714Z-tech-lead-decision-36c74e48
supersedes: 
seal: sha256:53aaadde38f4490892038098afe90c589c251f0def9dc69552aeeb84f76435f6
---

Architect/Design, subtask gf-arch25, 2026-11-28. A ratification pass on the two Tech Lead plans of gf-tl5:
- CAP-010 (context cap-010, note 20261128T234720Z-tech-lead-decision-7b741391): the default fault codes and the stage order of the policy check;
- CAP-015 (context cap-015, note 20261128T234714Z-tech-lead-decision-36c74e48): readings R1 to R4.

Read against ADR-0026 (the table and the sections gf-arch13, gf-arch14, gf-arch15 and gf-arch22), ADR-0007 Output (gf-arch15, gf-arch17, gf-arch18), ADR-0009, ADR-0006 (the policy and instruments schemas, gf-arch22 item 4, gf-arch24), ADR-0004 gf-arch24, ADR-0018 decision 4 (gf-arch14), ADR-0014, ADR-0017, ADR-0001, FEAT-002 Behavior, the CAP-010 ticket's criteria, parseBook on ff1d081, and codes.ts on main 1c360d5.

No ticket, feature, board or code was edited. ADR-0002 was not touched.

## CAP-010: the policy check. Ratified, with five corrections
Every code already exists, and no new code is added. The rules are in ADR-0026, section "(gf-arch25) The policy check: codes and stages".

Ratified as written:
- YAML_MALFORMED (adopted from ADR-0018) alone, with file and line.
- VALUE_MISSING for a missing required key.
- VALUE_INVALID for:
  - a wrong type, range or pattern;
  - schema not 1;
  - an unknown key at its own path (KEY_UNKNOWN stays rejected);
  - a duplicate sleeve id, at `sleeves[i].id` for each later duplicate;
  - the targets sum, as one error at `sleeves[].target`;
  - the weights sum, at `sleeves[i].vehicles[].weight`.
- INSTRUMENT_UNKNOWN (ADR-0014) at `sleeves[i].vehicles[j].instrument`.
- SLEEVE_IN_USE (ADR-0009) for an instrument sleeve the policy lacks, with file instruments.yaml.
- FILE_MISSING and FILE_MODIFIED (file instruments.yaml, one error, no field) for a broken book instruments.yaml. The ADR-0026 FILE_* rows now name instruments.yaml.
- The stages:
  - S1 input file read, 1 error;
  - S2 decode and parse, 1 YAML_MALFORMED;
  - S3 shape, every fault sorted by path: known keys in schema order, then unknown keys in input order, indices ascending;
  - S4 rules D1 to D5, all run, in rule order, each in document order.

  A failing stage stops the check. Under the 200 cap, data.errors_total is present whenever the check fails, S1 included. Criterion 13 gives 250 S3 faults and a total of 250.
- Added for clarity: every policy-file error carries `file` = the argument as given, as CAP-017 does for import errors (ADR-0026 gf-arch13). Sums use binary64 `+` in list order, with |sum - 1| <= 1e-9. The 1e-9 bound now also covers vehicle weights, which ADR-0006 left unstated.

Corrections:
- C1. Empty values.
  - A document that is not a mapping (an empty file included) is VALUE_INVALID with no field (ADR-0018 precedent).
  - null counts as absent. On a required key it gives VALUE_MISSING. On an optional key it is omitted, the default is materialised, and the path is listed in defaults_applied.
  - "" on a required string gives VALUE_MISSING.
  - An empty sleeves list fails D2, and an empty vehicles list fails D3.
- C2. One error per path. A wrong type gets no range error, and a container of the wrong type is not looked into. So the same-path tiebreak by code never fires.
- C3. An unknown key's segment in `field` is input text, so the ADR-0007 gf-arch15 64-code-point cut applies, and the message says so. Sorting uses the uncut path. The same cut covers ADR-0018 batch keys (CAP-020) and the instruments set file (CAP-011).
- C4. SLEEVE_IN_USE:
  - the field is `[i].sleeve`, not `instruments[i].sleeve`, because instruments.yaml is a top-level list;
  - one error per instrument;
  - data.sleeves_in_use[] follows the kept errors under the cap, as data.unmapped[] does (gf-arch17);
  - it is the only policy-side code for this fault, at setup too. SLEEVE_UNKNOWN belongs only to instruments set. FEAT-002 setup step 7 lists SLEEVE_UNKNOWN for policy set. It should read INSTRUMENT_UNKNOWN and SLEEVE_IN_USE (System Analyst).
- C5. The book's instruments.yaml is read first in S4. A fault there is the only error (errors_total 1), and D1 to D3 do not run. The plan's "stops S4" left this open.
- policy validate with no <file>:
  - the head check and the version read replace S1, and their refusals carry no errors_total;
  - intact stored bytes that fail S2 or S3 give one FILE_MODIFIED (R1);
  - S4 then runs, with policy-side errors carrying file = the version path.

## CAP-015: readings R1 to R4
- R1 CONFIRMED and made general. An intact stored version that does not parse or fails its kind's schema gives one FILE_MODIFIED naming its path. This holds for every kind and every reader, policy show and policy validate with no file included. A newer-schema version is not an M0 case.
- R2 CONFIRMED. Per reference:
  - first, FILE_MODIFIED for each non-intact candidate;
  - then FILE_MISSING, only if that reference got no FILE_MODIFIED and no intact candidate matches.

  So one changed byte gives exactly 1 error, which matches the gf-arch22 case table, CAP-010 c20 and CAP-015 c12. ADR-0026 gf-arch22 item 1.2 is read so.
- R3 CORRECTED (CAP-062).
  - In the two-argument read check, a reference with any non-intact candidate gets no REF_* error, whether its FILE_MODIFIED was reported at this reference or at the earlier one. A file is reported once.
  - REF_NOT_FOUND there is only for a full id whose candidates are all intact and none matches (a 64-bit collision, as item 2 says).
  - Changed V1, `<V1 id16> <V1 full id>`, gives exactly 1 error: FILE_MODIFIED at `a`, nothing for `b`. That is 1, not the plan's 2.
- R4 CONFIRMED. An account id is any non-empty string, kept exactly as written: no pattern, no trim and no normalisation. That holds in versions, CSV cells, batch entries and --account. So CAP-015 criterion 7's U+202E, U+200B and U+0085 case applies. Written in ADR-0006 (gf-arch25).

## ADRs amended (all dated gf-arch25 sections or pointers; earlier text not rewritten)
- memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md:
  - a Status paragraph;
  - the FILE_MODIFIED and FILE_MISSING rows widened to instruments.yaml;
  - two new sections, "The policy check: codes and stages", with a case table, and "Stored-version read: how many errors";
  - 7 Alternatives, Consequences and Rollback.
- memory-bank/50-decisions/ADR-0006-book-layout-m0.md: a Status paragraph, an item 4 bullet (R1) and an "Account ids" paragraph (R4).
- memory-bank/50-decisions/ADR-0007-cli-contract-m0.md: a Status pointer. The 64-code-point cut covers unknown-key paths, and data.sleeves_in_use[] follows errors[].
- memory-bank/50-decisions/ADR-0009-instrument-master-writer.md: a Status pointer. The "both directions" are INSTRUMENT_UNKNOWN and SLEEVE_IN_USE, and SLEEVE_UNKNOWN belongs to instruments set only.

## NFR impact
- NFR-01: the S3 order is defined in the ADR, not by the schema library's issue order.
- NFR-10: unchanged. Every refusal writes nothing.
- NFR-14: the field cut (C3) bounds echoed input keys.

There is no new NFR. Owner: architect-design.

## Owner questions
None. No ruling changes a Fundamental: these are code, path and order choices inside existing ADRs.

## Follow-ups (for the Orchestrator to route; no edits made here)
- Tech Lead: the CAP-010 plan stands with C1 to C5. T3's tests gain the ADR-0026 gf-arch25 case table. T2's FILE_* defaults stand. The CAP-015 plan stands; R3 matters only to CAP-062's re-plan.
- BA/PM: CAP-062 criterion 12's open count is 1. Add criteria only if wanted.
- System Analyst: FEAT-002 setup step 7, SLEEVE_UNKNOWN to INSTRUMENT_UNKNOWN for policy set.
- CAP-011 and CAP-020 plans: apply C3 to unknown-key fields.

Invisible-character scan (grep -P with the brief's class) of the four amended ADRs: 0 lines.
