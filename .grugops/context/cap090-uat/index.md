<!-- GENERATED — do not hand-edit. Rendered by the note writer from the notes/ folder. -->
# Context: cap090-uat

## Current state

| at | kind | by | confidence | verified_by | note |
| --- | --- | --- | --- | --- | --- |
| 2026-12-14T22:19:00Z | decision | orchestrator | high |  | CAP-090 Security PASS_WITH_RISKS (context cap090-sec notes 6495bed4, 0f84b7a4), no required fixes. Orchestrator accepts under the owner's delegation: R-090-S1 LOW (existing ADR-0004 / R-064-1 swap races reach the new fallback, not widened; revisit when a long-running writer arrives), R-090-S3 LOW (exported readUnlistedFile; BA/PM to add a caller-watch row), R-090-S2 INFO (mid-run mode change gives INTERNAL_ERROR with the absolute path; BA/PM to add to CAP-079 test notes), R-090-S4 INFO (surviving mutants harmless; macOS confirmed only by the hosted macos leg). Moved In Security/NFR -> Ready for UAT. Route the UAT Planner to write memory-bank/plans/uat/UAT-CAP-090.md for the owner. |
| 2026-12-14T22:24:44.442Z | observation | uat-planner | high |  | # cap090-uat (uat-planner): UAT-CAP-090 owner pack written, left uncommitted |
