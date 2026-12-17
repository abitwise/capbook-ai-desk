---
id: 20261217T024556Z-compliance-officer-decision-d67ae9eb
kind: decision
by: compliance-officer
at: 2026-12-17T02:45:56.150Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - cap025-comp
  - d939ee78
  - ADR-0030
  - ADR-0013
  - NFR-03
  - NFR-08
  - CAP-026
  - CAP-068
  - CAP-069
  - 20261217T024352Z-security-nfr-decision-bbf0cb6d
  - 20261217T015211Z-compliance-officer-decision-735c73a7
supersedes: 
seal: sha256:3156473f5390b2660d3d39ce829b3e6844dd68448e4b38b6aebdd7b9aaf55f13
---

# CAP-025 Compliance review (cap025-comp): PASS_WITH_RISKS, advisory

Reviewed `git diff fdc9d3db d939ee78`, read only, for `run abandon --reason` and the two new manifest fields. No tests or probes were run; behaviour evidence is the Security note (bbf0cb6d) and is marked so. `compliance_regime` is `[]` and `mode` is lean, so no regime requires a control. No required control is missing. 2 LOW gaps, 2 INFO, 1 legal question carried over. This does not change Security's BLOCKED on S25-1. This is not legal advice.

## Classification
- **`reason` is free text, so its class is whatever is typed.** Treat it as CONFIDENTIAL, like the approval text. The expected content is operational ("agent crashed"), but nothing stops an account number, an amount or another person's name.
- **`outcome_reasons` is a copy** of the verdict reasons already in the same manifest. It adds no new kind of data. Those reasons can quote holdings once verdicts are stored; no command stores one yet.

## Data flow
- **Enters:** `--reason` in argv, typed by the owner or by an agent. Optional, at most 4096 UTF-8 bytes.
- **Stored:** only in `runs/<id>/manifest.yaml`, plaintext, exactly as given, and in the book's git history when `git.autocommit` is on.
- **Leaves:** `run status <id> --json` prints it, so it reaches the harness's model provider when an agent runs that command. It also goes to the git host if the owner pushes the book. The source diff adds no network call, telemetry or push.
- **Deleted:** never by capdesk. A closed run is refused by `finish` and `abandon`, and no other command edits the reason. A hand edit of the manifest blocks writes (Security) and cannot be adopted (`src/core/book/adopt.ts`, the `runs/` row).

## Controls in place, with evidence
- **Minimisation:** optional, `null` when left out, bounded at 4096 bytes (`src/cli/commands.ts`, `runAbandonCommand`). The kit's Desk Lead abandons without `--reason` (`kit/roles/desk-lead.md:50,60`).
- **No spread:** the text is not in the ledger, the commit message, the text-mode output or an error message (Security; code read of `LedgerEntry`, `commitBook` and the usage errors agrees).
- **Audit trail:** one ledger entry per abandon with time, profile, run id and the manifest hash. A closed run cannot be rewritten by a second finish or abandon (S24-2 closed, Security).
- **Access:** abandon is a write, so `--profile readonly` is refused. A readonly agent can read the reason with `run status`; that is the design.
- **Test data:** synthetic. A pattern search of the added test lines for IBAN-like strings, long digit runs and email addresses found one made-up file name and no personal data.

## Gaps
- **C25-1, LOW. `docs/privacy.md` does not name the abandon reason.** It names the approval text as permanent free text, so a reader can take that as the only one. Fix: the paragraph below, in **CAP-025**. Owner: BA/PM adds the scope line, the Tech Lead plans it with the S25-1 fix. CAP-068's step 2 triggers do not fire, so the plan has to list it by name.
- **C25-2, LOW. Run manifests are missing from the "Pushing the book" list.** This widens C26-2 (735c73a7), whose suggested words name proposals and packs only. Fix: the changed words below, in the **follow-up ticket**. Owner: BA/PM.
- **C25-3, INFO. The record does not say who wrote the reason,** the owner or an agent. Abandon is not gated (ADR-0013), so a reason is not evidence of an owner decision. No action now.
- **C25-4, INFO. `run start --harness` is also stored free text** in the manifest. It is older than this diff and `run status` does not print it. The C25-2 words cover it. No action here.

## Text and placement
For CAP-025, a new paragraph in "Book history is permanent", directly after the ledger paragraph that ends "That text is permanent too.":

> The reason given to `capdesk run abandon --reason`, by you or your agent, is stored exactly as given in `runs/<run>/manifest.yaml`. No capdesk command changes or removes it afterwards. `capdesk run status --json` prints it, so it reaches your model provider when your agent runs that command. Keep account numbers and other personal details out of it.

**Why CAP-025:** the option works from the day CAP-025 merges, while packs cannot be stored before the first builder. The follow-up ticket is tied to the builders, not to this option. CAP-025 is going back anyway, and this is text only. A trial merge of this paragraph with CAP-026's page (f565211e) in a scratch folder had no conflict, and prettier accepts the result. By reading, `test/docs/privacy.test.ts` pins nothing it changes.

For the follow-up ticket, replacing the words suggested in C26-2: "every stored version, every raw import file, every run record (manifests, proposals and context packs) and the ledger".

If the owner prefers one docs edit, C25-1 can move to the follow-up ticket. It then needs its own limit: merged before the M0 release.

## Checklist
- Data classified, flow mapped, retention and deletion: above. Access and audit logging: above.
- Lawful basis: not assessed, no regime set; see the legal question.
- DPIA-lite (advisory): one user, local, short optional text. No new high risk.
- SOC 2, ISO 27001, PCI evidence map: not applicable, none set.

## Open legal question, for a named human (Olger Oeselg)
Carried from 735c73a7, not answered here: does any data-protection law apply if capdesk is run for someone else, or a book holds another person's data? A reason that names another person falls under the same question, because capdesk cannot erase it.

## Not checked
Tests, the gate and Security's probes were not rerun. Not examined: removal of a manifest by history rewrite (the page's measurement used a position version), shell history, process lists and harness transcripts that can also keep the typed command, the model provider's terms, file modes on disk (C26-5, CAP-069), and the S25-1 fix, which does not exist yet. If the fix changes where the reason is stored or printed, this review needs a second look.
