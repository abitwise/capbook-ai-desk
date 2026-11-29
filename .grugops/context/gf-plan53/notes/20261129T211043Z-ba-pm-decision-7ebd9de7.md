---
id: 20261129T211043Z-ba-pm-decision-7ebd9de7
kind: decision
by: ba-pm
at: 2026-11-29T21:10:43.993Z
verified_by: 
confidence: high
refs:
  - CAP-075
  - ADR-0001
supersedes: 
seal: sha256:f551c30eaeb9cad0a919e9c06519c2d67fdcfa6bb3d7f3377169db4f9fb11c0d
---

CAP-075 ticket text updated from Tech Lead amendment ee180d2d (cap-075-tl3), routed by Orchestrator 3306dc66. Only memory-bank/plans/tickets/CAP-075.md edited; not committed; board not edited.

- Criterion 7 widened: a stack overflow in yaml's parser, compose, a visit pass or toJS is refused, never thrown. An overflow outside compose gives exactly {ok: false, reason: "the file is not valid YAML"} with no line. Only a RangeError is caught, anywhere in parseBook; any other error propagates. Tests: yaml-tojs-overflow.test.ts A-D (unchanged) plus new yaml-parse-overflow.test.ts F1-F4; F1, F3, F4 red first, F2 a guard.
- Criterion 8 added (follows ADR-0001 gf-arch47 correction line, written in parallel): a no-alias file whose node strictly inside a list or map key has an anchor name yaml's writer rejects (whitespace, a character below U+001A, or ,[]{}) gives exactly {ok: false, reason: "an anchor name in a map key holds whitespace or a control character", line} with the anchored node's line, no throw. Runs after the tag and merge-key, surrogate and alias checks, before toJS. Still accepted: an anchor on the key node itself, any anchor outside a collection key, a valid anchor name. Callers: CONFIG_INVALID with line (config.yaml); exactly 1 FILE_MODIFIED (state.yaml, stored version), no line. No anchor text (ZZMARK absent). Tests: new yaml-key-anchor.test.ts E1-E6; E1, E2, E5, E6 red first, E3, E4 guards.
- Scope: "An anchor with no alias is accepted" now reads "except as criterion 8 says (ADR-0001 gf-arch47)". A scope bullet records the whole-parse guard and the fourth pass; tests cover criteria 1 to 8.
- NFR-10: one sentence for the criterion 8 refusal (exactly 1 refusal, caller code, not an exception). NFR-14: 0 bytes of anchor text in the criterion 8 reason (E2, E6).
- Red first line extended (F1, F3, F4, E1, E2, E5, E6 fail at 54d18ea; E3, E4, F2 guards). Size line says eight criteria; size stays XS, priority P1.
- Tech Lead plan: pointer to amendment ee180d2d (sum 7, mid). Dated Board notes bullet added.
- Open: the amendment names no test for the criterion 8 stored-version caller (E6 covers config.yaml and state.yaml only). The mapping is stated in the criterion; QE checks whether it needs a case. If the Architect rewords the reason in gf-arch47, criterion 8's reason text must follow.
