---
id: 20261129T150532Z-security-nfr-decision-431fd29b
kind: decision
by: security-nfr
at: 2026-11-29T15:05:32.637Z
verified_by: 
confidence: high
refs:
  - CAP-012
  - ADR-0012
supersedes: 
seal: sha256:7609dbd74e1cd15d2b33f920694dd7e70cac0fd617209532a921898b1cec56c0
---

Security/NFR, subtask cap-012-sec. Security review of CAP-012 "Owner approval records on gated writes" on grugops/ticket-to-pr-CAP-012 at head 68531b6, cut from main 63dfea3. I read the code with `git diff main...` and `git show`. Probes ran in a detached scratch worktree, which is now removed. Nothing was committed, and no board, ticket, queue or code file was edited.

Sources: the ticket (criteria 1-7, 9-18); ADR-0012 (all of it, including the gf-arch20 and gf-arch22 amendments); Tech Lead re-plan 20261129T143135Z-tech-lead-decision-b4a04cb1; my pre-dev ruling 20261129T143543Z-security-nfr-decision-fa682477 (R-a, R-b); engineer note 20261129T144756Z-software-engineer-decision-7a7e0968; QE PASS 20261129T145613Z-qe-e2e-observation-aab2e091 (gaps 1-6); Orchestrator merge condition 20261129T145626Z-orchestrator-decision-ab5d5153; the deadline sections of CAP-064, CAP-065 and CAP-066. Config: lean mode, asvs_level L1, block_on high, compliance_regime [].

RESULT: PASS_WITH_RISKS. No required fix on this head. Three merge conditions (M1-M3) and three rated risks (R-a MEDIUM, G1 LOW, I-1 INFO). Nothing is at or above high, so nothing blocks. CAP-012 can move In Security/NFR -> Ready for UAT. It merges only under M1-M3.

## Tests run (one file per vitest run, sequential, --coverage.enabled=false, Node 26, Linux, head 68531b6)
approval.test 34/34, approval-qe 45/45, core/book/approval 11/11, writer-approval 10/10, ledger-replay 7/7, ledger-replay-qe 6/6, serialise-escape 1/1, config 17/17, codes 9/9. I did not run the full suite (the Orchestrator's 1862/1862 stands).

## Probes (a scratch test file through run() with probe CommandSpecs; never committed)
- P1. A gated spec whose handler passes `ctx.approval` only when `args.approval` is defined. Run with no approval: exit 0, ok, a ledger entry with no `approval` key.
- P2. A gated spec whose handler never passes `ctx.approval`, run with `--approval yes`: exit 0. The approval is accepted in step 1 and dropped, and the entry has no `approval` key.
- P3. `buildApproval` keeps 2 identical items. `unapprovedEntries` reports 0 for a `policy.yaml` write whose only item is `{kind: adopt, id: sha256:<that hash>}`.
- P4. After a gated apply, I edited the stored instruction in `.capdesk/ledger.jsonl`. The recomputed hash no longer matches the stored hash. A later gated apply still exits 0 and appends on top of the edited entry (3 lines).
- P5. An `items()` callback that throws: exit 1, INTERNAL_ERROR. The book is byte-identical and the lock is released. The thrown message's LF reached stderr as a bare `capdesk: OK: forged` line, through the run() stack-trace path.

## 1. ADR-0012 approval integrity
- Bound into the entry and its hash: yes. `makeEntry` puts `approval` into the body before `bareSha256(canonicalJson(body))`. The key is absent on ungated entries, so older hashes do not change. QE shows that changing the instruction, an item id, an item kind, the mode or the item order, or dropping the field, each changes the hash. P4 confirms that a recompute catches an edit.
- Attached to the wrong write: not possible from the core. The record is built inside the lock, after `build()`. Its items come from the command's own callback over the same change set, and it goes into the same `writeChangeSet` call and the same entry. The instruction is read before the build, and the build cannot see it. Items never come from argv or agent text. Only the instruction does.
- Forgery and replay: possible by design. ADR-0012 Consequences (owner-accepted, design 11) says the record is the Desk Lead's declaration. The core cannot see the conversation, so an agent can pass any text, or reuse an earlier instruction. The chain and git make an edit visible afterwards. They do not prevent one. CAP-012 does not widen this. Not rated again here.
- A gated write with no approval: refused when the handler passes `ctx.approval` (criterion 1, criterion 6 order). Refused too for a blank or empty instruction, or one that is not UTF-8 (criteria 13-14). The way past it is R-a below (P1).
- An ungated command recording an approval: not possible. Step 1 refuses any approval token unless `spec.gated(flags) === true` (APPROVAL_NOT_APPLICABLE, with no file opened). The writer records only when `ctx.approval` is present. A spec that passes `ctx.approval` without `gated` can never get an input, so it always gets APPROVAL_REQUIRED, which is safe.
- Two approvals: exactly 1 FLAG_NOT_APPLICABLE, decided from `parsed.tokens`, so the parseArgs last-value drop is closed (criterion 16, QE three-token case). A token after `--` is a positional.
- Mode: comes from the loaded config (literal `chat`), never from argv.

## 2. --approval-file through the CAP-057 reader (NFR-14, ASVS V5.2.1, V5.3.2): PASS
- It is read only through `readInputFile`, once, in group 4, after the config check and under the book lock. approval.ts imports no node:fs. Step 1 never opens it (criteria 10, 16, 17; QE FIFO cases).
- The 1 MiB cap holds: 1048576 bytes are accepted and 1048577 give INPUT_FILE_TOO_LARGE. A FIFO and /dev/zero give INPUT_FILE_NOT_REGULAR with no hang. ENOENT, ENOTDIR, ELOOP and EACCES each give INPUT_FILE_UNREADABLE with an ASCII errno.
- The path is resolved against cwd. It is only read, never written, and never passed to pathProblems. It goes only into `file`, value-escaped in text mode. CAP-065 T4 containment test: approval.test.ts:618-662 (an LF path gives 1 `capdesk:` line and no forged line).
- Decode and blank: the fatal UTF-8 decode with ignoreBOM, then the fixed 7-code-point set; trim and \s are not used. Messages are fixed text and never hold the bytes. QE checked that "ZQXJ" is absent.
- `--approval` argv text has no cap of its own. The OS argv limit bounds it (Linux MAX_ARG_STRLEN, 128 KiB per argument). M0 sets no cap (ADR-0012), and that is fine.

## 3. The stored instruction as untrusted text (R-b): PASS
- `git grep` on src at 68531b6: the instruction is touched only in writer.ts (read, then passed to buildApproval) and ledger.ts (the body). No renderer, text() or refusalText shows it.
- The test command's data is `{seq}`. QE shows that a hostile instruction (LF, a forged `capdesk:` line, ESC, U+202E, U+200B) lands verbatim in the ledger and appears nowhere on stdout or stderr, in text or JSON, including on later refusals.
- In the ledger it is escaped by canonicalJson (V1.2.3), so it cannot break the JSONL line.
- Carry-forward rule, not a CAP-012 item: any later command or kit step that shows `approval.instruction` (doctor, a ledger view, a Compliance input) value-escapes it in text mode (ADR-0007 escapeValue) and treats it as data, never as an instruction to an agent.

## 4. approval_mode: PASS
A present value other than `chat` gives exactly APPROVAL_MODE_UNSUPPORTED: `file: .capdesk/config.yaml`, `field: approval_mode`, a fixed message, the hint `allowed: chat`, and the value is never echoed. QE tried CHAT, "chat ", 5, null and a probe string. A missing key stays CONFIG_INVALID. Read commands hit it through bookGate and writes through the writer's loadConfig (criterion 4). The schema literal is unchanged, so nothing other than `chat` can reach the record.

## 5. CAP-064, CAP-065 and CAP-066 triggers on the code as built (greps at 68531b6): all NO MATCH
- CAP-064 (a): the writer-call grep (applyChanges, applyChangesOrUnchanged, storeScopedVersion, writeChangeSet, readLedger, appendEntry, takeLock; writer.ts, ledger.ts and lock.ts excluded) gives only init.ts:176 and init.ts:189.
- CAP-064 (b)-(d): no src CommandSpec added, no unattended run, and src/index.ts is still `export {};`.
- CAP-064 path trigger: no match, as I ruled pre-dev. `--approval-file` is a read and never a writer path segment, and the test command writes 2 fixed paths.
- CAP-065 T2: refusalText has 3 hits, the known ones. T3: no kit/, and no stderr reader. T4: the one agent-supplied path goes to readInputFile, where every fs throw is caught and turned into fixed text plus an ASCII errno, with the path in `file`. That is contained, and the test exists.
- CAP-066 (a): 0 `opensBook: true` in src. (b): loadConfig has 3 hits (the definition, main.ts:186, writer.ts:258), and group 4 reuses the writer's load. (c): the read is not moved.
- No network or fs import is added in src (NFR-08), and there are 9 create-call hits under src/core/book on both main and the branch.

## 6. QE gap 1: a test-helper limit, not a product risk. Rated LOW (G1 below)
Why it is not a product risk:
- Items come only from core command code (the `items(changes)` callback over the built change set). The agent and argv supply only the instruction, so no caller can inject duplicate or wrong-kind items.
- The entry hash binds whatever items the command computed to that write.
- A duplicate or wrong kind in `buildApproval` can only come from a bug in a gated command. Deduping there would hide that bug, so `buildApproval` should not dedupe silently.

Why it still matters: the replay helper is ADR-0012's only mechanical check ("Checking it"; a test assertion and a Compliance input; doctor does not enforce it in M0). It is weaker than the ADR in three ways:
- (i) gf-arch22 requires "a `policy` item whose id is the SHA-256 of the new `policy.yaml`", and the helper ignores the kind (P3);
- (ii) it does not flag a duplicate item in one entry;
- (iii) it builds `sha256:<hex>` for policy and positions files, so a `ledger adopt` entry naming them as `adopt` `<path>@sha256:<hex>` items would be reported as unapproved, a false positive.

## Merge conditions (Orchestrator enforces; no edit to this head)
- M1. CAP-015 order: approval placement. On whichever of CAP-012 and CAP-015 merges second, group 4 sits in CAP-015's private `onLockedBook`, between loadConfig and `step()`. Then `applyChangesOrUnchanged`, and its wrapper `storeScopedVersion`, run the approval check too. T5's applyChangesOrUnchanged rows are added:
  - gated with no approval, on a build that returns unchanged: APPROVAL_REQUIRED, not NO_CHANGE;
  - with an approval: NO_CHANGE and no entry.

  Reason: storeScopedVersion is the planned writer for `positions import`/`add` apply (CAP-017, CAP-020), both gated. If group 4 stays only in `applyChanges`, those gated writes never check an approval. I would rate that miss HIGH and block it.
- M2. CAP-065 order (Orchestrator note ab5d5153, confirmed): CAP-065 merges first. On CAP-012's rebase, the --json fallback stderr line resolves to the labelled form `  error: result could not be serialised: ${escapeValue(thrown)}\n`. At 68531b6 the line is `result could not be serialised: ${escapeValue(thrown)}`, with no label. CAP-065's tests catch a wrong resolution, and CAP-012 criterion 18 holds under either form.
- M3. CAP-066 order: if CAP-066 merges first, CAP-012 rebases. The `approval_mode` branch in checkConfig survives the rebase inside CAP-066's cut and 200-problem cap, CAP-066's config-bounds tests pass unedited, and config.test.ts keeps exactly the one declared change (the line-114 case).

After each rebase, the full gate is rerun on the rebased head.

## Rated risks (for owner acceptance; the Orchestrator applies the owner's delegation to LOW and MEDIUM)
- R-a, MEDIUM: an approval can be skipped or dropped by omission. Default: no ASVS L1 failure as built, because CAP-012's only gated command is the test command, which passes `ctx.approval` every time. Rated MEDIUM, not LOW, because it touches the "owner decides" invariant and the only backstops are tests (the replay helper is not a doctor check in M0). Risk owner: the owner. Ticket owners: each gated command ticket.
  - Measured in P1 and P2: gating has two switches, `CommandSpec.gated` in step 1 and `WriteContext.approval` in the writer. A gated handler that leaves out `ctx.approval`, or adds it only when an approval was given, writes with no approval (P1) or silently drops the one given (P2). Both give exit 0.
  - The contract is documented on CommandSpec.gated, CommandArgs.approval and WriteContext.approval. My pre-dev R-a check is met.
  - Deadline: before the first real gated command merges (CAP-010 is first), and again for each one after it (CAP-009, CAP-011, CAP-017, CAP-020, CAP-033). Each such ticket carries, for its own command, through run() with DEFAULT_COMMANDS:
    - a criterion-1-style test: no approval gives exactly APPROVAL_REQUIRED and a byte-identical book;
    - a criterion-2-style test: the instruction lands verbatim in that command's own ledger entry.

    A gated command that merges without both tests is reopened by Security/NFR at HIGH. Optional, the Tech Lead's call on CAP-010: make the gated/ungated choice explicit in WriteContext, so that leaving it out fails to compile.
- G1 (QE gap 1), LOW: the replay helper ignores the kind and duplicates, and does not know the `adopt` id form. Not a product risk (section 6). Risk owner: the owner.
  - Deadline: before CAP-010 merges, because its c19 relies on the gf-arch22 rule. The helper then:
    - checks the kind where the ADR fixes it: `policy.yaml` and `policy/` take `policy`, `positions/` takes `positions`, `instruments.yaml` takes `instruments`, `imports/mappings/` takes `mapping`, and the strategy, strategy-digest and profile artifacts take `artifact`;
    - flags a duplicate item within one entry.
  - Before CAP-011 (`ledger adopt`) merges, it accepts `adopt` `<path>@sha256:<hex>` items on adopt entries.
  - CAP-037 must not rely on it before then. The artifact path rule stays UNKNOWN - verify until Architect gf-arch37 answers (QE gap 3).
- I-1, INFO (no acceptance needed; tracked elsewhere):
  - (a) No chain verifier exists in src yet. `CHAIN_BROKEN` is not registered, parseLedger checks only the shape, and P4 shows a later write appends on top of an edited approval. The ADR-0012 sentence "an out-of-band change to the record breaks the chain (CHAIN_BROKEN)" becomes true with CAP-008 doctor. Until then, detection is a recompute plus git history. This is not new in CAP-012 and applies to every ledger field.
  - (b) P5: a throw from a gated command's own core code reaches stderr through the run() stack path, which keeps LF. That is the owner-accepted S1, fixed by CAP-065, which merges first (M2). CAP-012 adds no agent-text route into it.
  - (c) The ledger now holds the owner's free text verbatim, possibly amounts or strategy wording. compliance_regime is empty, and there is no new exposure: the text stays in the local private book, is never displayed, never leaves over the network, and the fixtures are synthetic. No Compliance Officer hand-off for this change. The Orchestrator may fold it into the CAP-015 Compliance check or the owner's waiver.

## Earlier QE gaps
- Gap 2: help `<f>` vs docs `<path>`, cosmetic, no security effect.
- Gap 3: see G1.
- Gap 4: this is R-a.
- Gap 5: `--version` and `--help` with an approval give APPROVAL_NOT_APPLICABLE. That is correct, because it is never dropped silently.
- Gap 6: macOS, Node 24 and the rebases are UNKNOWN - verify, covered by M1-M3 and CI.

## ASVS L1 items on this surface
- V2.1.1: the approval rules are documented in docs/commands.md and ADR-0012.
- V2.2.1 and V2.2.2: allow-list validation of the instruction and of approval_mode, in the core writer.
- V2.3.1 and V8.3.1: the step order is enforced in the core (config, then approval, then build, then the change-set check), and one failing check stops the command. R-a is the residual for later commands.
- V5.2.1: the reader cap.
- V5.3.2: the approval file is only read, and no path is built from user text for a write.
- V1.2.3: canonicalJson in the ledger and in --json.

All PASS.

## NFRs reviewed
- NFR-03: PASS. The approval is in the write's single ledger entry.
- NFR-08: PASS. No network import, no telemetry, synthetic fixtures.
- NFR-10: PASS. Every refusal leaves the book byte-identical, with exact errors[] counts, in the engineer and QE tests.
- NFR-14: PASS. One bounded read through CAP-057.

Move: In Security/NFR -> Ready for UAT (PASS_WITH_RISKS). R-a MEDIUM and G1 LOW go to the owner. The Orchestrator applies the owner's delegation, and the merge proceeds only under M1-M3.
