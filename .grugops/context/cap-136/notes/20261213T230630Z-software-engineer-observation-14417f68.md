---
id: 20261213T230630Z-software-engineer-observation-14417f68
kind: observation
by: software-engineer
at: 2026-12-13T23:06:30.489Z
verified_by: 
confidence: high
refs:
  - CAP-136
  - NFR-13
  - ADR-0016
  - ADR-0006
  - cap136-dev
  - 8e8cb5b9
  - e6a29227
  - branch:grugops/ticket-to-pr-CAP-136
supersedes: 
seal: sha256:162980d8f5fefcc7115362884a0a4c7c46eaf4b8e87f9d37f0c33f43fbdef806
---

T1 search (criterion 1), at base f71365a0 (src and test identical to 633230d0). git grep -n -i under test/ for: ADR-0016; NFR-13; rule 2; toLowerCase; case-insensitive; Windows; capdesk-tmp; U+007F; layout; and the literal characters <>: and \|?*.

Hits and why none covers the rule:
- ADR-0016 and NFR-13: test/ci/workflow.test.ts, test/ci/workflow-hardening.test.ts, test/build/test-totals-ci.test.ts, test/helpers/no-root.ts. CI workflow and the root guard, not book names.
- rule 2: test/build/src-layout*.test.ts (ADR-0002 rule 2, the source tree) and test/core/book/adopt.test.ts (an adopt rule). Not book names.
- toLowerCase: test/lint/core-final-batch*.test.ts. Lint fixtures.
- Windows: test/cli/positions-import.test.ts (Windows-1252), test/build/test-totals.test.ts. Unrelated.
- capdesk-tmp: test/core/book/writer.test.ts and writer-roundtrip-qe.test.ts. Temp-file handling, not the rule.
- U+007F: test/build/invisible-chars.test.ts, test/cli/policy-heap.test.ts, test/core/policy/version-size.test.ts. Unrelated.
- layout: the src-layout tests only (source tree).
- The literal character set <>: and \|?*: no hit.

Covered: no. No existing test checks the character set or the case twins over the names the core creates in a book. The new test is that test.
