---
id: 20261218T082635Z-orchestrator-decision-fdf0002a
kind: decision
by: orchestrator
at: 2026-12-18T08:26:35.582Z
verified_by: human:Olger Oeselg
confidence: high
refs:
  - CAP-153
  - CAP-025
  - CAP-026
  - S26-1
  - S26-3
  - S25-2
supersedes: 
seal: sha256:95ecf79f084ca4532e690bdec722dad3500fad2504706383a609a9bddbd96b9a
---

The owner accepts CAP-153, CAP-025 and CAP-026.

The owner's words, 2026-12-18: "can you create script to run the CAP-030 test if you can't run it yourself? Based on memory-bank/plans/uat/UAT-CAP-030.md ; Accept CAP-153, CAP-025, CAP-026".

How the Orchestrator reads them:
- CAP-153 (heavy-fixture cache helper, with the macOS fix c8b26f43) is accepted. Hosted run 49920037692 is green on both legs and holds it (note 2b0a8604), so it goes to Done.
- CAP-025 and CAP-026 are accepted as the Orchestrator's last message presented them. That message asked one question for both: confirm the LOW rating of three Security findings so the batch can land. The owner's acceptance is read as a yes to it:
  - S26-1 (CAP-026): the pack engine does not enforce that book text was escaped. Closes with CAP-166, before the first builder.
  - S26-3 (CAP-026): a run is not checked against its pinned profile. FEAT-016, M2.
  - S25-2 (CAP-025): an old pass by path can count for newer bytes. CAP-051 and OI-033-1, before CAP-033 is Ready.
  The rating of each stays LOW, as Security set it. No severity is overridden.
- The acceptance also covers what the batch held and the Orchestrator listed for the acceptance list: QE's approvals of CAP-025 E-1 to E-9 and CAP-026 E-1 to E-5 under owner rule 2e23f8ee, and the three timeouts QE approved under the CAP-112 rule (`out-of-band-read.test.ts` 30 s and 25 s, `book.test.ts` 15 s). The Orchestrator will name them to the owner in its reply so the owner can object.
- CAP-030 is not accepted. The owner asks for a script that runs its UAT pack.

Basis for CAP-025 and CAP-026: batch 52 T2 PASS 10303/10303 at 3b73ece3 (note a1eb1fcd); code review, Security, Compliance and QE notes as listed on each ticket. Done needs the hosted run on the pushed `main`.
