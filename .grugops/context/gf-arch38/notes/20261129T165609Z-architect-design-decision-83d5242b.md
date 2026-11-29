---
id: 20261129T165609Z-architect-design-decision-83d5242b
kind: decision
by: architect-design
at: 2026-11-29T16:56:09.887Z
verified_by: 
confidence: high
refs:
  - ADR-0007
  - ADR-0001
  - CAP-066
supersedes: 
seal: sha256:ca6ccbd9d4275397cc5f972e8aafaf1e1555175ebc7684a2919418446f6e0578
---

Architect/Design, subtask gf-arch38. This note applies the R-066-1 rule text from gf-arch37 item 2 (note 20261129T145704Z-architect-design-decision-00d4fab6). The decision is the Orchestrator's, made on the owner's instruction "decide best recommendations": option (a) WITH the ledger route (note 20261129T165423Z-orchestrator-decision-5f3bcc59, item 4). Each edited line is marked "(gf-arch37, owner-instructed 2026-11-29)". The owner can still veto it before the follow-up ticket merges.

## Lines changed (uncommitted, in the planning checkout)
- ADR-0007 line 138, Output, gf-arch15 field-cap bullet. The sentence "Decoded input holds no lone surrogate (ADR-0026, CAP-016)." now goes on: parsed input holds none either. `parseBook` refuses a string, key or value, that holds an unpaired surrogate escape, and the ledger read treats such a line as not an entry. So `--json` never writes `\udxxx` for file text. Canonical JSON keeps its lone-surrogate rule (ADR-0002 rule 4), which now applies only to strings built in code.
- ADR-0001 line 30, a new table row "YAML strings" under the YAML row. `parseBook` also refuses any string scalar, key or value, that is not well-formed UTF-16. The reason is the fixed text `a string holds an unpaired surrogate escape`, plus the scalar's line. Each caller maps it to its existing parse-failure code.
- ADR-0002 rule 4: not changed, as decided.

One wording change from the proposed text. The proposal said "So no string capdesk reads from a file holds one". The applied text says "from a YAML file or the ledger". Reason: the `.capdesk/lock` read (JSON.parse) is not covered by the rule. gf-arch37 ruled that it needs nothing, because `host` is compared and never echoed. So the wider wording would have been false. The rule itself is the same.

No Status paragraph was added to either ADR. The task asked for a small diff, and each line carries its own marker.

## Other ADR lines checked for the old premise
grep for "surrogate", "well-formed" and "unpaired" across memory-bank/50-decisions. No other line says that parsed YAML holds no lone surrogate. None was edited. The lines checked, with why each still holds:
- ADR-0012 line 73: about the fatal UTF-8 decode of `--approval-file`. True for a decode.
- ADR-0004 lines 184 and 256: doctor refuses a ledger path that is not well-formed. This agrees with the ledger route.
- ADR-0002 lines 55, 56, 241, 258, 291 and 623: the canonical JSON escape rule and its tests. These are unchanged by decision.
- ADR-0018 line 84: the `YAML_MALFORMED` example list says "for example", so it does not need the new case. BA/PM may name it in the follow-up ticket.

## Next
- BA/PM cuts the follow-up ticket from the five criteria in gf-arch37 item 2, with the owner-accepted deadline. That is in progress elsewhere; this subtask did not touch it.
- I edited no ticket, board, queue or code, and I committed nothing.
