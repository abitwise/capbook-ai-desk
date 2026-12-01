---
id: 20261201T072015Z-architect-design-decision-88b9a08a
kind: decision
by: architect-design
at: 2026-12-01T07:20:15.506Z
verified_by: 
confidence: high
refs:
  - ADR-0004
  - ADR-0016
  - CAP-111
  - CAP-107
supersedes: 
seal: sha256:490572b9c1c304f8975ba94817cf81ab1ef8f1977e8d509213bdac742ddc865d
---

Architect/Design, subtask gf-arch79, 2026-12-01. Rules CAP-111 Security/NFR finding F1, residual R-111-SEC-1 (context `cap-111`, note 20261201T065746Z-security-nfr-decision-7d1255a8). ADR-0004 and ADR-0016 are amended, and every line is marked "(gf-arch79)". No ticket, board or NFR file was edited. CAP-111 ships as it is.

## Ruling
- **Option (a), with no git floor.** The CLI entry `src/cli/index.ts` keeps `GIT_NO_LAZY_FETCH=1` and `GIT_NO_REPLACE_OBJECTS=1`. It also appends the entry `'core.usereplacerefs=false'` to `GIT_CONFIG_PARAMETERS`, after any value it inherits. git reads that entry last of all config, so it wins on every git measured. The documented commands gain `-c core.useReplaceRefs=false`.
- **The env form, not argv.** `-c` in the fixed flags of `git()`, `gitBytes()` and `gitRead()` closes the risk equally, as measured below. But it moves at least 14 existing tests in 2 files. The env entry moves none of them.
- **(b) Rejected.** A git floor of 2.42.0 would refuse Debian 12's and Ubuntu 22.04's git. It would be a new refusal and an owner item, and (a) makes it unnecessary.
- **(c) Not enough.** A re-hash catches blob replacement only. Tree and commit replacements still cloak on 2.39.5 (measured).

## Rating
- R-111-SEC-1 stays **LOW**. Exploiting it needs a planted replace ref, so write access to `.git`, the same actor as R-104-S1.
- It closes when the follow-up ticket merges. Until then, NFR-03 keeps the caveat on git 2.19 to 2.41.
- It is wider than Security/NFR listed. Measured on 2.39.5, the setting also reopens the cloak from `includeIf`, from the owner's own global config, and from an inherited `GIT_CONFIG_PARAMETERS`, in either quoting form or through `include.path`.
- It also fails the other way. On 2.39.5, a clean book with replace refs gives a false `UNCOMMITTED`. That makes 3 merged CAP-107 QE tests red on git 2.39.5 today.

## What the tool refuses
- **Nothing new. No owner item for the code.** On git 2.19 to 2.41, doctor and the write's reads then give exactly what git 2.42 and later give today, which is the gf-arch69 rule as ADR-0004 already states it.
- No new code, exit, hint or stored format.
- A malformed inherited `GIT_CONFIG_PARAMETERS` fails every git call with or without the entry: rc 128, and doctor `GIT_FAILED` exit 1. Measured on both gits.
- A git floor would have changed what the tool refuses. It is not taken.

## Owner items
Each needs the owner's sign-off by name before the follow-up merges, once CAP-111 has merged. All are in `test/cli/cap107-chain-hint.test.ts`, with line numbers as at CAP-111 head 049dce2:
1. Line 253 (CAP-107 B6): `git --no-replace-objects show HEAD:${LEDGER}` becomes `git --no-replace-objects -c core.useReplaceRefs=false show HEAD:${LEDGER}`.
2. Lines 271 to 273 (CAP-111 T1, the checkout `toContain`): the same insertion.
3. Line 274 (CAP-111 T1, the show `toContain`): the same insertion.

If the owner declines, there is a fallback that moves no line (measured, 25 of 25). The commands stay, and the Recovery bullet gains one sentence: `` On git older than 2.42, add `-c core.useReplaceRefs=false` after `--no-replace-objects` in both commands, because there a repository or user setting can turn replacement refs back on. `` This is loud on old git rather than silent, because doctor stays `CHAIN_BROKEN` after a forged restore.

No other owner item. The CI image's git version and a CI job on old git are not ruled. A CI workflow change would be the owner's.

## Measured evidence
Two environments:
- the host: git 2.53.0, Node v26.12.1;
- offline `docker run --network none node:22-bookworm`: git 2.39.5, Node v22.23.5.

Every command ran under `timeout`. No container is left. capdesk was built from main 7b4d95b in a scratch copy, as built, plus two prototypes: env-append in `dist/cli/index.js`, and argv `-c` in `dist/core/book/git.js`. The scripts and logs are in the session scratchpad: arch79-git.sh, arch79-e2e.sh, arch79-doc.sh and arch79-vt.sh, with logs arch79-{git,e2e,doc,vt}-{253,239}.log, arch79-argv-base.log and arch79-argv-run.log.

1. **Pure git (arch79-git).** A blob, tree and commit replacement over the ledger. 11 injection routes: none, repo config, `include.path`, `includeIf`, `GIT_CONFIG_COUNT`, COUNT naming `include.path`, inherited PARAMETERS in the old form, in the new form, and naming `include.path`, global config, and all at once.
   - On 2.39.5, every route but "none" gives FORGED for `--no-replace-objects`, for capdesk's read today (`GIT_NO_REPLACE_OBJECTS=1`) and for `ls-tree` plus `cat-file`.
   - argv `-c false` gives TRUE in all 33 cells, and so does the PARAMETERS append.
   - The doc form `-c false --no-replace-objects` show and checkout gives TRUE in all 33.
   - A PARAMETERS entry placed first loses (FORGED) to every inherited-PARAMETERS route.
   - On 2.53.0, every protected reader gives TRUE in all cells, and plain git gives FORGED, so the plant is live.
   - `git config --show-origin` lists the appended entry last on both gits.
2. **Real capdesk (arch79-e2e), the C1 cloak** (HEAD holds `evil: 1` for the ledgered `.gitattributes`, and a replace ref shows the ledgered bytes).
   - On 2.39.5 as built, doctor exits 0 "no findings" under repo config, `include.path`, COUNT, PARAMETERS and global.
   - With the env or argv prototype, it exits 2 `UNCOMMITTED` under all five.
   - On 2.53.0, it exits 2 in all 18 cells.
3. **Real capdesk, a clean book with the HEAD commit replaced (C3).** On 2.39.5 as built, doctor gives a false `UNCOMMITTED` under each route. With either prototype it gives exit 0, as 2.53.0 does.
4. **Inherited PARAMETERS (C4).** An inherited `'user.name=ownername' 'user.email=...'` still names the commit's author with either prototype. The pre-commit hook sees the inherited entries, then `'core.usereplacerefs=false'`.
5. **Existing tests on 2.39.5 (arch79-vt).** `cap107-qe.test.ts` and `cap107-replace-refs.test.ts`:
   - as built: 3 failed and 7 passed. The failures are the 3 "a replace ref for ...: doctor is clean, with core.useReplaceRefs on" tests;
   - env prototype: 10 of 10;
   - argv prototype: 10 of 10.

   On 2.53.0, all three give 10 of 10.
6. **The argv cost.** On a scratch copy of main with `-c core.useReplaceRefs=false` in the 3 spawn sites, the 7 files that spy on `execFileSync` gave 14 failed and 91 passed: `step2a.test.ts` 12 and `rule-f.test.ts` 2. Without it, 105 of 105. The full suite was not run.
7. **The doc flag order (arch79-doc).** `git --no-replace-objects -c core.useReplaceRefs=false show|checkout` gives TRUE for blob, tree and commit replacement, with repo config, COUNT and PARAMETERS all set to true, on both gits. `status` is clean after the restore.
8. **Docs tests (scratch copy of CAP-111 head 049dce2).**
   - Primary texts: 2 failed and 23 passed, at line 253 and lines 271 to 273. Line 274 holds the same value as 253, so it fails next.
   - Fallback texts: 25 of 25.
   - The doctor sentence keeps `git --no-replace-objects`, so CAP-107 A4 passes.
9. **Source.**
   - `git_default_core_config` at v2.41.0 assigns `read_replace_refs` from `core.usereplacerefs`, which is absent at v2.18.0.
   - `git_config_from_parameters` at v2.41.0 reads `GIT_CONFIG_COUNT` before `GIT_CONFIG_PARAMETERS`.
   - v2.30.0 has no `GIT_CONFIG_COUNT`. It parses `'key=value'` entries.
   - The 2.42.0 release notes say: "Introduce a mechanism to disable replace refs globally and per repository."

## Platforms
- Debian 12: git 2.39.5, in range (measured).
- Ubuntu 22.04: 2.34.1, in range (by source).
- macOS Command Line Tools: some releases have shipped Apple Git 2.39.x (a user report shows 2.39.3, Apple Git-146). The current Xcode's git, the owner's machine and the macOS CI image are `UNKNOWN - verify`. If any of them is in range, the 3 CAP-107 QE tests are red there today.

## Corrections (in ADR-0004, marked "(gf-arch79)")
- gf-arch69, "A repository's `core.useReplaceRefs=true` does not turn it back on": struck out. It holds only from git 2.42.0.
- gf-arch69, "This sets no version floor": the variable alone is not enough on 2.19 to 2.41, and the new bullet closes that with no floor.
- gf-arch69, "What it does not cover": `git --no-replace-objects` gives the same reading only with `-c core.useReplaceRefs=false` on 2.19 to 2.41.
- gf-arch69 Alternatives, "needs no version floor": struck out.
- gf-arch69 Consequences, the doctor docs sentence: both halves are false on old git, and the ticket fixes them.
- gf-arch77 Consequences, "Both commands read with replacement refs off": true only from 2.42.0. The `GIT_NO_REPLACE_OBJECTS=1 git ...` fallback form loses on old git too.
- The CAP-107 doctor docs sentence, "capdesk reads git with replacement refs off", becomes true on every git with the code change. Its command changes (Follow-up).
- Security's own CAP-107 note b133bd22, "Config can only turn replacement off", was already retracted by Security in 7d1255a8.

## ADR places changed
- ADR-0004:
  - Status: a new gf-arch79 amendment paragraph.
  - gf-arch24 item 5, "No replace refs": the rule line (struck out), the Version line, "What it does not cover", and the new bullet "Old git: `core.useReplaceRefs`". The new bullet covers the problem, the routes, the measurements, the rule, the version, CAP-061 and what it does not cover.
  - Alternatives: the gf-arch69 line is struck out, and 6 gf-arch79 lines are added: argv, floor, re-hash, overwrite, COUNT or prepend, and fold into CAP-111.
  - Consequences: the gf-arch69 docs line and two gf-arch77 lines are corrected, and the gf-arch79 ticket block is new.
  - Rollback: one gf-arch79 line.
- ADR-0016: Status gains a gf-arch79 line. Alternatives gains "A git floor of 2.42.0 ... Not chosen". The floor, the platforms and the matrix are unchanged.

## Follow-up ticket scope (for BA/PM; this note edits no ticket)
**Title:** capdesk's git reads ignore `core.useReplaceRefs=true` on git 2.19 to 2.41 (R-111-SEC-1).

**Shape:** P2, size S, EPIC-001. Branch from main after CAP-111 merges. Deadline: before EPIC-001 (M0) closes, the same as R-104-S1. No In Design step is needed, because the rule and texts are in ADR-0004 gf-arch79 Consequences.

**Code.** `src/cli/index.ts` only. Append `'core.usereplacerefs=false'` to `GIT_CONFIG_PARAMETERS`, with one space after a set, non-empty inherited value, and as the whole value otherwise. The comment names ADR-0004 gf-arch79. `src/core` is unchanged.

**Docs** (`docs/commands.md`, at 049dce2):
- Line 121, the doctor sentence: the command becomes `git --no-replace-objects -c core.useReplaceRefs=false show HEAD:<path>`.
- Line 206, the Recovery bullet: both commands gain `-c core.useReplaceRefs=false` after `--no-replace-objects`.
- Line 77, sentence W: it names "the setting `core.useReplaceRefs=false` (added last to `GIT_CONFIG_PARAMETERS`)" next to the two variables.

These texts are exact in ADR-0004. Use the fallback sentence if the owner declines the three test lines.

**Criteria:**
- a PATH git shim shows every git child of init and doctor, and the pre-commit hook, getting `'core.usereplacerefs=false'` as the last entry: with the parent's variable unset, empty, and holding `'user.name=x'` (kept, first). Red on the base with any git;
- the built CLI and the C1 cloak, with true from the repo config, `include.path`, `GIT_CONFIG_COUNT` and an inherited `GIT_CONFIG_PARAMETERS`: doctor exits 2 `UNCOMMITTED`. Red first only on git 2.19 to 2.41;
- an inherited `user.name` in `GIT_CONFIG_PARAMETERS` names the commit's author;
- docs tests for the three texts;
- QE evidence on git 2.39.5 in an offline container: the 3 CAP-107 QE tests and the new tests pass there.

**Existing lines that move:** the three owner items above. The full suite was not run, so any other moved line is `UNKNOWN - verify` at plan time.

**Not in scope:**
- CAP-061's environment rework. CAP-061's D1 must keep the two variables and this entry, last.
- A git floor.
- Re-hashing.
- A CI job on old git (an owner CI-workflow decision).

## NFR impact
- NFR-03: PASS on git 2.42 and later. On 2.19 to 2.41, the R-111-SEC-1 caveat holds until the ticket merges.
- NFR-14 and NFR-15: no change.

## Open questions (`UNKNOWN - verify`)
- Which git the current Xcode Command Line Tools, the owner's macOS machine and the GitHub macOS and Ubuntu images ship.
- Whether any test outside the files run here moves.
