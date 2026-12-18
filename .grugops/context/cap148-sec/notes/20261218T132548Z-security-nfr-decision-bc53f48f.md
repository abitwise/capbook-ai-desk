---
id: 20261218T132548Z-security-nfr-decision-bc53f48f
kind: decision
by: security-nfr
at: 2026-12-18T13:25:48.668Z
verified_by: 
confidence: high
refs:
  - CAP-148
  - S-1
  - 20261214T092846Z-security-nfr-decision-7a745377
  - 20261218T131632Z-tech-lead-decision-d969c9bd
  - 20261218T132122Z-software-engineer-mid-claim-fa081c58
  - NFR-10
  - NFR-14
  - ADR-0026
  - V1.2.5
  - V5.3.2
  - V15.3.1
  - branch:grugops/ticket-to-pr-CAP-148@2fe307a3
supersedes: 
seal: sha256:564b2c4f538e3600bbc7191dba83cb0fa5ce46cef8c5dd91ca4bb7a200762534
---

# CAP-148 Security/NFR result (cap148-sec): PASS_WITH_RISKS (INFO only, no finding, no required fix)

Head 2fe307a3 on `grugops/ticket-to-pr-CAP-148` (base `main` 0bf5db89). Read on top of the ticket, Tech Lead d969c9bd and engineer fa081c58. Config: lean, ASVS L1, block_on high, compliance_regime []. git 2.53.0, Node v26.14.0, Linux. Read-only: the built CLI at `/tmp/capdesk-cap148/dist` (it holds `--format=%(refname)`, so it matches the head) run against scratch repositories under `taskset -c 0`, with HOME isolated and GIT_CONFIG_NOSYSTEM=1. One single-file vitest run: `test/cli/cap148-init-ref.test.ts` 8/8 (`--maxWorkers=1`, coverage off). No suite lock, no full run, nothing pushed, the worktree is clean. Scripts and output are in the session scratchpad `cap148-sec/` (probe.sh, probe-out.txt, probe13.sh, probe13-out.txt).

## Code read
The whole src diff adds `--format=%(refname)` to the `for-each-ref --count=1` call in `hasHistory` (`src/core/book/git.ts`) and updates 2 comments. The argv is still fixed and goes through `git()`: execFileSync, no shell, explicit `--git-dir`/`--work-tree`, stderr piped and never echoed. There is no new message, code, write or data flow. The only caller is `init.ts:172`, before any mkdir, gitInit or lock.

## S-1 (7a745377): CLOSED
Each run is the built CLI `init --book <dir> --json`. "Refused" means exit 2 with exactly `INIT_TARGET_NOT_EMPTY` and the fixed message, 0/11 book paths, every file under the target byte-identical (sha256 of the whole tree before and after), and 0 bytes on stderr.
- P1 loose (unborn main, `a` = a missing id, `b` = C): base form 128, new form lists `refs/heads/a`. Refused.
- P2 `a` only in a hand-written packed-refs: refused.
- P3 really lost (commit-tree, update-ref, loose object deleted): refused.
- P4 the criterion-2 shape, really lost: refused.
- P5a/P5b reftable backend, S-1 and criterion-2 shapes, really lost: base form 128, new form lists `a`. Both refused.
- P12 alternates: the only ref's object lived in an alternate that was then deleted. Base form 128, new form lists it. Refused.
- P11 a `.git` gitfile pointing to a separate repository in the S-1 shape: refused, and the gitfile's target path is not echoed.
- P10 an orphan worktree (`worktree add --orphan`) of a repository with history: the shared refs list. Refused.
- P6b a dangling symbolic sibling plus `b` = C: lists `b`. Refused.
- P8 and P9, an inherited GIT_NAMESPACE or GIT_COMMON_DIR on a repository with history: refused.
- Controls P18 (empty repository) and P19 (empty `.git` directory): exit 0 and 11/11 book paths, unchanged.

## Lazy fetch (the plan's UNKNOWN - verify): VERIFIED, no fetch
Fixture: a promisor partial clone (`--filter=tree:0`, a file:// origin with uploadpack.allowFilter). HEAD is unborn, and the only ref `refs/heads/a` names a commit T that only the origin holds. The presence check uses `GIT_NO_LAZY_FETCH=1 cat-file -e`.
- Raw `for-each-ref --count=1 --format=%(refname)`, lazy fetch not disabled: rc 0, lists `refs/heads/a`, trace2 shows 0 fetch children, and T is still absent.
- The base form (control), same conditions: trace2 shows 2 fetch/upload-pack children and T present afterwards. So the base form did lazy-fetch a promised tip. This closes the CAP-146 INFO item (7a745377, "lazy fetch of a truly promised missing tip").
- The built CLI: exit 2, refused. Its only git start is `for-each-ref --count=1 --format=%(refname)`, with 0 fetch children and T absent. The CLI entry also sets GIT_NO_LAZY_FETCH=1 (`src/cli/index.ts:6`), as a second barrier.

## Leak check (NFR-14, V15.3.1): PASS
In every refusal, stdout holds only the fixed message, which names the target directory the caller passed (as `docs/commands.md` specifies), the fixed hint, and `entries` `[]`. stderr is 0 bytes. No ref name, missing id, lost id, C's id, T, or other path (a gitfile target or an alternate) appeared in stdout or stderr (P1 to P13). The engineer's tests assert the same.

## Shapes where hasHistory is still false (residuals, all INFO, none a regression)
- **R-148-1 INFO: an inherited GIT_REF_PARANOIA=0.** git then skips a ref whose object is missing. P7a, the criterion-2 shape under that variable, gets exit 0 and a whole book. P7b, the S-1 shape, is still refused, because `b` lists. Only refs whose objects are already gone are skipped, so no readable commit is at risk. The ref file is left untouched. It needs the owner's own environment to set the variable. Optional hardening: set `GIT_REF_PARANOIA=1` in `src/cli/index.ts` beside GIT_NO_LAZY_FETCH. Owner: Tech Lead, optional, backlog.
- **R-148-2 INFO: a ref with an invalid name.** P16 is a hand-written `refs/heads/a..b` holding a real commit, with no other ref and HEAD unborn. git lists it by neither form, so init makes a book as a new root commit on main. The ref file and the objects are untouched. git refuses to create such a name, so it only arises by hand. It is the same class as the ticket's out-of-scope `garbage` ref. Owner: BA/PM, if ever wanted.
- **R-148-3 INFO: no ref at all, with commits only in objects or the reflog.** P17 is outside the gf-arch21 definition and behaves the same at base. Nothing is deleted. No change asked.
- P6, where the only ref is a dangling symbolic ref: no history exists, so exit 0 is correct.
- P15, an unreadable repository (unknown `extensions.*`) holding history: `hasHistory` is false, but `gitInit`'s re-check fails. The result is exit 1 `GIT_FAILED` with 0 book paths, a byte-identical tree and 0 bytes on stderr. Safe.
- P14, dubious ownership: not reachable. The explicit `--git-dir` skips git's safe.directory check, so refs list and init refuses.
- **UNKNOWN - verify: macOS git.** Owner: Orchestrator, at the CI run on merge. The tests assert the refusal, so a difference turns CI red.

## Checklist (ASVS L1, the items this change touches)
- V1.2.5 (command injection): PASS. Fixed argv, no shell (code read).
- V5.3.2 (file paths): PASS. A refusal creates no path (P1 to P13).
- V15.3.1 (minimal fields, no echo): PASS, as above.
- Everything else is n/a: no HTTP, auth, session, crypto or browser surface.

## NFRs
- NFR-10: PASS. Every refusal leaves 0 book files and the tree byte-identical.
- NFR-14: PASS.
- ADR-0026 gf-arch21: PASS. Any ref git lists by name is history, on the files and reftable backends, loose and packed refs, gitfile, worktree, alternates and promisor.

## Gate condition and board
This result does not cover the T1 gate. Green means the gate-form run exits 0, N = 0, skip-integrity exits 0 and `npm test -- --maxWorkers=1` exits 0. QE's approval of E-148-1 and the code review are separate. I did not move the row. The Orchestrator moves it when review, QE and the gate are green.

## Compliance
None. compliance_regime is [], and there is no new field, flow or egress.

Risk owner for the INFO residuals: Olger Oeselg, under the Orchestrator's delegation (648f7e26 precedent), for the Orchestrator to confirm.
