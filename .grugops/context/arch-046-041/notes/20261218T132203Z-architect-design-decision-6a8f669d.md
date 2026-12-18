---
id: 20261218T132203Z-architect-design-decision-6a8f669d
kind: decision
by: architect-design
at: 2026-12-18T13:22:03.569Z
verified_by: 
confidence: high
refs:
  - CAP-041
  - ADR-0036
  - ADR-0005
  - ADR-0030
  - ADR-0031
  - NFR-03
  - NFR-10
supersedes: 
seal: sha256:b058469634468fdae1ee3035496689427b6594558b78f45eb555f9702d634c04
---

CAP-041 design items A-041-1, A-041-3, A-041-4 and A-041-5 (task arch-046-041, 2026-12-18), answering BA/PM note 20261218T131235Z-ba-pm-decision-6076cf72. A-041-2 is the Tech Lead's. Code read at main 0bf5db89. Record: memory-bank/50-decisions/ADR-0036-changes-stale-inbox-reads-and-adapter-rerun.md, decisions 5 to 7. Pointer lines added to ADR-0005, ADR-0030 and ADR-0031 Status (no accepted text edited). No owner item.

Fact that shapes the answers: adapter files are not ledgered, and doctor and the scan ignore a listed path only while its bytes equal the recorded hash. .capdesk/install.json is not ignored and sits under .capdesk/ (blocking). So the writer must put it at a ledgered path, or every later write gets OUT_OF_BAND_PENDING.

A-041-1 (existing .claude/settings.json), ADR-0036 decision 5: REFUSE, not merge. Stated plainly: CAP-041 builds no JSON merge, so the Tech Lead has nothing to split.
- One rule for every generated path: write only when the path is absent, or listed in install.json with unchanged bytes.
- Any other present path is refused: an owner's existing settings.json, a listed file someone changed (for example the ask-rule removed, criterion 10's state), or a path that is not a regular file. The refusal is exit 2, one error per path sorted by path, file = the path, no field, fixed message, hint "move the file out of the book and run the command again". Nothing is written.
- The code is new. ADAPTER_FILE_CONFLICT is suggested; the Tech Lead names it. It runs after the generator and pathProblems, before the first write, after ADAPTER_TARGET_REFUSED.
- Why not a merge: re-serialising rewrites the owner's bytes (FR-24, invariant 5), and the whole-file hash cannot say which entries are capdesk's. init books have no such file, so M0's install path never meets the refusal. A merge, if ever wanted, belongs to FEAT-034.
- AGENTS.md and CLAUDE.md keep the marker rule. With exactly one begin and one end, the text between them is replaced. With no markers, the section is appended. Any other marker state is refused with the same code. Owner text outside the markers is kept whatever the hash.

A-041-3 (--harness antigravity before CAP-040), ADR-0036 decision 6.
- Not FLAG_VALUE_INVALID: the value is valid by contract.
- A new code (HARNESS_UNAVAILABLE is suggested), exit 2, field harness, fixed message, hint "use --harness claude-code".
- It is a step 1 argv-only check after the shared usage checks, so no book read and nothing written.
- CAP-040 removes antigravity from the check. The code stays for later harnesses.

A-041-4 (bookKitVersion), ADR-0036 decision 7, the ADR-0030 decision 8 amendment: YES, in CAP-041.
- install.json keys are exactly core_version, files, harness and kit_version. kit_version = the package version that ran the generate, because the kit ships in the package and has no version of its own. Fixed key order, deterministic, and within 65536 bytes (measure the size, ADR-0004 gf-arch35).
- bookKitVersion(root) reads the record through one reader shared with doctor's install check. It takes kit_version only in the written form (printable ASCII, 1 to 64 bytes).
- Absent, unreadable or misshapen record, or a value outside the form: null, not a refusal. doctor's INSTALL_DRIFT (and FILE_MODIFIED) is the signal. A hand edit is already refused by step 2a on writes.
- Why now: a run started after CAP-041 with null while a record names a version would store a false trace value (NFR-03). No follow-up ticket is needed.

A-041-5 (second adapter generate), ADR-0036 decision 5, the same rule as A-041-1.
- Unchanged listed files are rewritten. Absent ones are restored. Changed or foreign ones are refused, and nothing is written.
- Listed paths the new set no longer holds: unchanged ones are removed, changed ones are refused, absent ones are dropped from the record.
- A present install.json that the shared reader refuses gives one conflict error naming it, and nothing is written.
- A run that changes no byte writes nothing (no ledger entry, no commit) and exits 0. Otherwise install.json is rewritten through the guarded writer.
- A different --harness than recorded cannot happen in M0. CAP-040 decides it.

Candidate criteria for BA/PM: ADR-0036 Consequences. Size: the merge is gone, the re-run rule and the reader are added. L stands unless the Tech Lead plan says otherwise. Not changed by me: the ticket and the board.
