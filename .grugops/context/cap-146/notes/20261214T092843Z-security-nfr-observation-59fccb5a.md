---
id: 20261214T092843Z-security-nfr-observation-59fccb5a
kind: observation
by: security-nfr
at: 2026-12-14T09:28:43.224Z
verified_by: 
confidence: high
refs:
  - CAP-146
  - cap146-sec
  - 20261214T092427Z-orchestrator-decision-bfae8189
  - 20261214T090714Z-tech-lead-decision-a92510d2
  - 20261214T092247Z-qe-e2e-observation-293e0060
  - 20261214T092309Z-qe-e2e-observation-64008924
  - 20261214T092322Z-qe-e2e-decision-e2306bca
  - 20261214T091210Z-software-engineer-observation-fe69fe37
  - 20261214T085457Z-security-nfr-decision-c0b5e99a
  - NFR-10
  - NFR-14
  - NFR-15
  - ADR-0026
  - V1.2.5
  - V5.3.2
  - V15.3.1
  - branch:grugops/ticket-to-pr-CAP-146@e0bd4cbd
  - branch:grugops/qe-CAP-146@1b91fcda
supersedes: 
seal: sha256:ce71ef77e5ae5be48eb1ed5112a2de70e8620edc30d25eb0ea34285490b71dd4
---

# CAP-146 Security/NFR review: evidence, checklist, risks (cap146-sec)

Reviewed 2026-12-14, 09:25Z to 09:28Z. Brief: Orchestrator bfae8189. Product `grugops/ticket-to-pr-CAP-146` at e0bd4cbd (base f77493e4). QE `grugops/qe-CAP-146` at 1b91fcda. Config: lean, ASVS L1, block_on high, compliance_regime []. Environment: git 2.53.0, Node v26.14.0, Linux.

I worked in two throwaway detached worktrees in the scratchpad, one at 1b91fcda and one at f77493e4. Both were built, and both are now removed. Every vitest run was a single file under `taskset -c 0` with coverage off. I took no suite lock and made no full or heavy run. I did not use git stash and pushed nothing.

## Code read
The whole src diff is `hasHistory` in `src/core/book/git.ts` (+5 -2). In the `for-each-ref --count=1` catch, it returns false only when `rev-parse --git-dir` fails. Otherwise control falls through to the existing `rev-parse --verify -q HEAD`. The call has fixed argv and goes through `git()`, which uses execFileSync with no shell, `--literal-pathspecs` and an explicit `--git-dir`/`--work-tree`. stderr is piped and never echoed. The change adds no new message, code, write or data flow. The only caller is `init.ts:145`, and it runs before `mkdirSync`, `gitInit` or the lock, so a refusal writes nothing.

## Runs at 1b91fcda (each file alone)
- cap146-init-ref 6/6
- cap146-qe-init-ref 4/4
- git.test 16/16

## Probe sec-probe.sh, built CLI, base f77493e4 vs candidate e0bd4cbd, host config isolated
Script: scratchpad cap146-sec/probe/sec-probe.sh. Output: cap146-sec/probe-out.txt.

- **S1** (new, residual). HEAD is unborn `main`. `refs/heads/a` names a missing object. `refs/heads/b` holds a real commit C.
  - Base and candidate behave the same: FER 128, HEAD 1, exit 0, 11/11 book paths.
  - capdesk commits a new ROOT commit `capdesk: init` on `main`, with no merge base with b. b is untouched.
  - The repository has history, so this goes against ADR-0026 gf-arch21.
- **S1c** (control): the same repository without the damaged ref is refused, exit 2.
- **S2** (a sibling ref names a tree), **S3** (a dangling symbolic sibling) and **S4** (a sibling ref of the missing id plus ESC bytes): FER 0, so the result is unchanged. Each gives exit 2 `INIT_TARGET_NOT_EMPTY` with 0/11 book paths and refs byte-identical. No id or escape byte appears on stdout or stderr.
- **S5**: a promisor partial clone (`--filter=blob:none`, file:// origin) where `refs/heads/a` names a commit that only the origin holds, rerun clean with no raw git before capdesk.
  - Base: exit 0, 11 book paths, so a book is committed on the owner's branch. This is the G1b shape.
  - Candidate: exit 2, `INIT_TARGET_NOT_EMPTY`, 0 book paths.
  - trace2: the candidate spawned only `for-each-ref`, `rev-parse --git-dir` and `rev-parse --verify -q HEAD`, with 0 child processes and no fetch or upload-pack. The no-network invariant holds for this shape.
- **Raw git, S1 fixture**:
  - `for-each-ref --count=1` exits 128;
  - `for-each-ref --count=1 --format=%(refname)` exits 0 and lists `refs/heads/a`;
  - `rev-parse --all` and `branch --list` exit 0;
  - `show-ref` exits 128.

## Checklist, ASVS L1: the items this change touches
Everything else is n/a: there is no HTTP, auth, session, crypto or browser surface.
- **V1.2.5** OS command injection: PASS. The new call is a fixed argv through execFileSync with no shell (code read).
- **V5.3.2** file paths: PASS, unchanged. A refusal makes no path (S1c to S5; engineer and QE tests).
- **V15.3.1** minimal fields and no echo: PASS. The messages are fixed text. No ref byte, id or git output reaches stdout or stderr (S4; QE 293e0060 section 2).
- **V13.4.1** source-control metadata: n/a. The book is a git repository by design.

## NFRs reviewed
- **NFR-10: PASS for the ticket's cases.** A refusal leaves 0 book files and `.git` byte-identical (criteria 1 to 3; QE on the files and reftable backends; S2 to S5). Residual S1 is below.
- **NFR-14: PASS.** There is no new write. Fixed text, nothing echoed.
- **NFR-15: n/a.** No new read. The catch path adds one constant-cost git spawn.
- **ADR-0026 gf-arch21: PASS** for the criterion 3 class, now also measured on a promisor clone (S5). S1 remains.

## Risks
- **R1** (CAP-060 c0b5e99a, = G1): **CLOSED by this change** for the missing-object class, effective on merge. G1b (QE 31d3c702, MEDIUM, fail-open commit on the owner's branch): **CLOSED** on files, reftable, packed, gitfile (QE) and promisor (S5).
- **S-1: LOW, new, measured, pre-existing (same at base), not a regression.**
  - The shape: HEAD unborn, a damaged ref sorting first, and history on another branch. init makes a whole book, exit 0, as a new root commit on the unborn branch.
  - No owner commit or file is changed or lost: the other branches stay untouched, and init only runs on a directory holding only `.git`. It breaks gf-arch21's letter.
  - It needs three unlikely conditions together.
  - Fix direction for the Tech Lead: `for-each-ref --count=1 --format=%(refname)` lists a damaged ref without reading its object (raw git above), so every ref, damaged or not, would count as history. That would also refuse the plan's out-of-scope "unborn HEAD plus only a damaged sibling" case, which QE pins as exit 0. So the fix needs a BA/PM ruling first.
  - Fix owner: BA/PM, to rule or cut a follow-up. Deadline: before the M0 release. Risk owner: Olger Oeselg, under delegation.
- **G-6: INFO for CAP-146.** Without CAP-060, a branch ref holding `garbage` or a garbage `.git/HEAD` still half-makes a book (CAP-060 Gap 3). R1's init class is fully closed only when CAP-060 and CAP-146 are both on main. The binding check is the integration gate that holds both, or CAP-060 merged first. Owner: Orchestrator (merge order).
- **G-5: INFO.** The gitfile shape is fixed through git's own gitfile resolution, on the same code path, and QE measured it (293e0060). No test is required. Owner: Tech Lead, optional.
- **G-4 / M3: INFO.** The `rev-parse --git-dir` guard is defence in depth. It is equivalent on 9 measured non-repository shapes. No change asked.
- **macOS git: UNKNOWN - verify.** The tests assert the refusal and not the trigger, so a difference would turn CI red rather than pass silently. Owner: Orchestrator, at the CI macOS run on merge.
- **Promised-but-missing objects (QE G-3):** the S5 shape is measured above. Whether the unchanged `for-each-ref` lazy-fetches a truly promised missing tip is UNKNOWN - verify. It would be pre-existing (this diff leaves that call unchanged), and it rates INFO. Owner: Orchestrator.
- **Observability: INFO.** The refusal does not name the damaged ref. That is by design: fixed text, no echo. The exit code and error code are the signal. BA/PM accepted the "already has commits" wording for criterion 2.

## Compliance
compliance_regime is [], and the change adds no field, flow, egress or retention of financial data. So there is no handoff to the Compliance Officer, per the CAP-060 c0b5e99a precedent.
