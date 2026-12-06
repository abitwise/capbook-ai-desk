---
id: 20261129T143543Z-security-nfr-decision-fa682477
kind: decision
by: security-nfr
at: 2026-11-29T14:35:43.588Z
verified_by: 
confidence: high
refs:
  - CAP-012
  - CAP-064
supersedes: 
seal: sha256:be289b711784fef44b65afabb8bd581ded36bda2b362e5347b20aec693a06376
---

Security/NFR, subtask cap-012-sec1. Pre-development ruling on the CAP-012 re-plan (Tech Lead note 20261129T143135Z-tech-lead-decision-b4a04cb1), not a code review. Code read with `git show main:` / `git grep main` at local main 63dfea3. No probe run, no worktree made, nothing edited or committed.

## 1. CAP-064 path trigger vs `--approval-file`: NO MATCH (confirmed)
CAP-064 does not become a prerequisite of CAP-012.

Reason. The path trigger is the deadline on QE G4, and G4 is about writes. My source wording (context cap-007, note 20261129T104544Z-security-nfr-decision-8ec321b2, "QE G4") is "before the first command that puts caller or agent text into a path segment (runs/<id>/proposals/<name>, artifact submit, CAP-017 imports)". Its condition is a writer test that checks `.git/config` stays unchanged. The risk is a book path that the writer accepts after the R2 fold (`src/core/book/paths.ts` `fold`, lines 33-64 on main) and that a case-insensitive macOS volume then aliases to `.git`. BA/PM's "Path trigger" line in CAP-064 ("a flag value ...") shortens that wording. It means a segment of a path the core writer writes. It does not mean any path at all.

`--approval-file` falls outside that risk:
- The path is resolved in src/cli (`path.resolve(io.cwd, given)`). It is only read, once, through CAP-057 `readInputFile` (input-file.ts on main: stat, open with O_RDONLY|O_NONBLOCK, fstat, bounded read, close).
- It never goes through `pathProblems` or the writer, and nothing is written at it. The test command writes 2 fixed paths.
- The instruction text and the file bytes go only into the ledger entry body (appendEntry on the fixed ledger path), never into a path segment.
- Aliasing on a read adds no capability. Suppose `.g<U+0130>t/config` did fold to `.git/config` on APFS. The same caller could pass `.git/config` directly, and reading a file the caller names is what CAP-057 is for. Reading a file is not a privilege boundary here (same user, same process). The ledger already takes the same text through `--approval`.

The writer-residual triggers (a) to (d) are separate, and I confirm no match in section 2.

Pointer for BA/PM, not blocking, and no ticket edited here: to stop this question coming back, the CAP-064 "Path trigger" line could read "a planned path that the core writer writes (one that goes through pathProblems or the writer) and that takes a segment from argv, a flag value ...". That puts my source wording back. The Orchestrator decides whether to route it.

## 2. Spot-check of the other no-match findings: all confirmed
Greps run at main 63dfea3:
- CAP-064 (a): the writer-call grep (applyChanges, applyChangesOrUnchanged, storeScopedVersion, writeChangeSet, readLedger, appendEntry, takeLock; writer.ts, ledger.ts and lock.ts excluded) gives exactly init.ts:176 and init.ts:189, the known exception. The plan adds calls only inside writer.ts and in test/. It forbids a wrapper outside writer.ts, and approval.ts calls none of these functions. NO MATCH.
- CAP-064 (b): `opensBook: false` has 3 hits in commands.ts (64, 117, 143). Only init has `mutates: true`, and the plan adds no src CommandSpec. (c): no unattended or scheduled run in scope. (d): src/index.ts is `export {};` and stays so. NO MATCH.
- CAP-065 T2: refusalText has 3 hits (commands.ts 54 and 87, main.ts 584). The plan adds no renderer, and the test commands have no refusalText. NO MATCH.
- CAP-065 T3: `git ls-tree main kit` is empty, and no src code reads stderr. NO MATCH.
- CAP-065 T4: the plan adds no node:fs or child_process import. The one agent-supplied path goes into readInputFile, and every fs call there (statSync, openSync, fstatSync, readSync) sits in a try/catch that returns a fixed-text problem with an errno filtered to `^[A-Z][A-Z0-9_]*$`. The path goes only in `file`, and closeSync's throw is swallowed. In text mode problemLine value-escapes `file` (main.ts 555). It is contained, and the step 5 test is planned in T8. NO MATCH.
- CAP-066 (a): `opensBook: true` has 0 hits in src. (b): loadConfig has exactly 3 hits (config.ts:111, main.ts:183, writer.ts:235), and group 4 reuses the writer's existing load. (c): the read is not moved, and T2 adds one field-code branch in checkConfig. NO MATCH. Merge order only, which the plan already states (CAP-066 first, then CAP-012 rebases with CAP-066's tests unedited).
- Also checked: canonicalJson never throws on string content (quote() over JSON.stringify), so a verbatim instruction cannot fail the ledger append. The ledger read stays unbounded by design (ADR-0006 line 126, CAP-067 Out of scope), so a 1 MiB instruction cannot later make the book unreadable under some ledger bound.

## 3. Pre-development requirements: none
The floor already holds what I would otherwise ask for before development: fixed message text, the path only in `file`, one read under the cap, NFR-10 byte-identical refusals, the `approval` key absent on ungated entries, and the test commands never in DEFAULT_COMMANDS.

Items for the CAP-012 security review, not for now:
- R-a (review item). Gating has two switches: `CommandSpec.gated` in step 1 and `WriteContext.approval` in the writer. If a real command sets `gated` but its handler does not pass `ctx.approval`, step 1 accepts the approval token, the writer never asks for it, and the approval is dropped silently (which breaks the gf-arch20 rule "0 approvals dropped silently"). The other way round, `ctx.approval` without `gated` gives APPROVAL_NOT_APPLICABLE, which is safe. This cannot happen in CAP-012, whose only gated command is the test command. It applies from CAP-010 on. Each gated command ticket needs its own criterion 2-style test showing the instruction lands in that command's ledger entry. T9's replay helper is the backstop. At the CAP-012 review I check that the PR documents this contract next to `gated?` and `approval?`.
- R-b (review item). The instruction is stored verbatim, and it is untrusted text: control characters, bidi characters, a forged `capdesk:` line. CAP-012 never displays it. Any later command that shows `approval.instruction` in text mode must pass it through escapeValue (ADR-0007). I check at review that CAP-012 shows it nowhere.

Result: NO MATCH on the CAP-064 path trigger. Every other no-match is confirmed. No pre-dev requirement. On security grounds CAP-012 can be pulled from local main under the plan's merge order.
