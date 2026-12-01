---
id: 20261201T095600Z-security-nfr-decision-7978c6ba
kind: decision
by: security-nfr
at: 2026-12-01T09:56:00.800Z
verified_by: 
confidence: high
refs:
  - CAP-116
  - ADR-0004
  - NFR-03
supersedes: 
seal: sha256:c1f0b431b137507b8ab4daaa4b3e0ce267c5867d5288db364f069a1d9b626f79
---

Security/NFR, subtask cap-116-sec, 2026-12-01. Verdict: **PASS_WITH_RISKS**. No HIGH or CRITICAL finding and no required security fix. CAP-116 may move from In Security/NFR to Ready for UAT on either path. R-111-SEC-1 closes when either path merges. Path A is recommended.

Reviewed read-only: base f1e3cbb; path A grugops/ticket-to-pr-CAP-116 at 1e1431b; path B grugops/ticket-to-pr-CAP-116-pathB at 1579322; the src change is 960de68 (`src/cli/index.ts` only, +7 lines). Inputs: the ticket; Architect notes 88b9a08a (gf-arch79) and b983e99a (gf-arch80, TL-1); the ADR-0004 "(gf-arch79)" and "(gf-arch80)" lines; SE note f85c3ed2; QE note b83d1dd9 and its scripts; my CAP-111 note 7d1255a8 (F1). Config: mode lean, ASVS L1, block_on high, compliance_regime []. No personal data is touched, so there is no Compliance hand-off. The full suite was not run; QE's gate is 7814/7814 with N = 0.

The probes ran in two environments, with every command under `timeout`:
- the host: git 2.53.0, Node v26.12.1;
- offline `docker run --rm --pull never --network none node:22-bookworm`: git 2.39.5. It ran as user `node`, plus one throwaway run as root to write `/etc/gitconfig`.

The scripts and logs are in the session scratchpad under `sec116/`: routes.sh, sysroot.sh, fuzz.mjs, diff.mjs, c239.log, routes-253.log, fuzz-253.log, diff-253.log and sysroot-239.log. No container or background process is left. `docker ps` shows only the two postgres and seaweedfs containers that were already running.

## The change
- The entry reads the inherited `GIT_CONFIG_PARAMETERS` and appends `'core.usereplacerefs=false'`, with one space when the value is set and non-empty. Otherwise the entry is the whole value. It never stores the string "undefined".
- capdesk has 3 spawn sites (`git()`, `gitBytes()`, `gitRead()` in `src/core/book/git.ts`). None passes an `env` option, so every git child and every hook inherits `process.env`.
- The only bin is `dist/cli/index.js`. The library export `src/index.ts` is empty (`export {}`), so no user-facing caller reaches the core without the entry.
- capdesk runs only builtins: rev-parse, cat-file, ls-tree, for-each-ref, config, ls-files, add, commit and init. Its only own argv `-c` is the `user.*` identity fallback.

## Q1. Is every route closed?
Yes, for capdesk's own reads.

Oracle: `GIT_NO_REPLACE_OBJECTS=1 git cat-file blob HEAD:f`, with a blob replacement planted and the parameters built exactly as the CLI builds them. "base" is the result without the entry, "entry" the result with it.

On 2.39.5 (c239.log, sysroot-239.log):

| Route | base | entry |
|---|---|---|
| `/etc/gitconfig` | FORGED | TRUE |
| `GIT_CONFIG_SYSTEM` pointing to an attacker file | FORGED | TRUE |
| `GIT_CONFIG_GLOBAL` pointing to an attacker file | FORGED | TRUE |
| `XDG_CONFIG_HOME/git/config` | FORGED | TRUE |
| `config.worktree` with `extensions.worktreeConfig` | FORGED | TRUE |
| `includeIf hasconfig:remote.*.url` | FORGED | TRUE |
| `includeIf onbranch` | FORGED | TRUE |
| every file layer, COUNT and inherited PARAMETERS set to true at once | n/a | TRUE |

These add to the 11 routes gf-arch79 and QE already measured.

The other routes you named:
- **`GIT_CONFIG_NOSYSTEM=1`** only removes a source: TRUE either way.
- **The legacy `GIT_CONFIG`** is ignored by non-`config` commands: TRUE either way.
- **An alias.** `alias.cat-file` and `alias.show` cannot shadow builtins: TRUE. Every command capdesk runs is a builtin.
- **git's own rewriting on re-exec.** git only appends to the variable (`git_config_push_split_parameter`). Measured on 2.39.5 with no identity configured and an inherited `'user.name=x'`, the pre-commit hook sees `'user.name=x' 'core.usereplacerefs=false' 'user.email'='c@x.invalid'`, and its plain `cat-file` reads TRUE.
- **A hook's own `git -c core.useReplaceRefs=true`.** It reads FORGED on 2.39.5 for that one command only. capdesk's next read is TRUE, because a child cannot change its parent's environment. ADR-0004 "Old git" already records this as not covered.
- **The docs command S**, `git --no-replace-objects -c core.useReplaceRefs=false show`, reads TRUE with every layer set to true.

On 2.53.0 every cell is TRUE (routes-253.log).

## Q2. Can a crafted inherited value make git drop or misparse the entry?
No.

I fuzzed 11,400 inherited values (fuzz.mjs):
- every string of up to 4 characters over `' \ ! = space a LF`;
- each of those alone, after `'core.usereplacerefs=true' ` and after `'core.usereplacerefs'=`;
- 3,000 seeded random values built from quote, escape, key, `=true` and `include.path` tokens.

The repository config held `true`. A failure counts as git exiting 0 while printing forged bytes.
- **On 2.39.5:** 0 failures. 67 values read TRUE and 11,333 give an error, and the same 11,333 values give an error without the entry. So the entry adds no refusal and repairs no malformed value. 60 inherited `true` forms go from FORGED on the base to TRUE.
- **On 2.53.0:** 0 failures.
- **Source.** `sq_dequote_step` explains the result. A value left inside an open quote closes at the entry's first `'`, and the next character is `c`, which git rejects as "bogus format". The entry is always preceded by a space, so a new-style `'k'=` cannot take it as its value. A dangling `\` or `\'` escape is rejected the same way. All of these fail loudly as `GIT_FAILED`, as QE found.

## Q3. Does it change the owner's own settings?
- Inherited entries stay first and intact. An inherited `user.name` still names the author (N3, QE-1).
- The only setting that changes is `core.useReplaceRefs`, which is forced to false for capdesk's git children and the hooks of its commit. On 2.42 and later, `GIT_NO_REPLACE_OBJECTS` already did this. On 2.19 to 2.41, a hook that relied on a repository `core.useReplaceRefs=true` now sees replacement refs off during capdesk's commit. Sentence W says so.
- TL-1: the fallback identity pairs come after the entry. They set only `user.*`. I measured that the hook reads TRUE on 2.39.5.
- Nothing new is exposed: the value is a constant, and hooks already saw the inherited value.

## Findings
- **S1, INFO, pass.** R-111-SEC-1 is closed on every config route: those listed in Q1, the 11 of gf-arch79 and QE, and those you named. Only an argv `-c` can follow the entry, and capdesk passes only `user.*` pairs (TL-1).
- **S2, INFO, pass.** A crafted inherited value cannot drop or misparse the entry: 0 of 11,400 on both gits, with an identical error set on 2.39.5.
- **S3, INFO, wording (owner architect-design; no fix required).** ADR-0004 says "A malformed inherited value makes every git call fail, with or without the entry". That holds for malformed syntax. On git 2.53.0, though, 54 well-formed values that give `core.usereplacerefs` a non-boolean value (for example `'core.usereplacerefs'='!'`) fail without the entry and read TRUE with it. git 2.42 and later read the key's last value only. This is one refusal fewer, and it moves toward the true reading, so it is not a risk. On 2.39.5 these values fail either way.
- **S4, INFO.** Hooks of capdesk's commit see replacement refs off on old git too. This is documented in W and is by design.
- **S5, LOW, accepted only if path B ships (new residual R-116-SEC-1, owner architect-design; the path is the human owner's choice).** On path B, an owner on git 2.19 to 2.41 who skips the old-git sentence restores and compares forged bytes. QE measured this on 2.39.5.
  - It is loud, not silent. doctor reads HEAD's true bytes on every git after this change. Rule f (`checkChain`) compares each disk ledger line with HEAD's true line, so a forged restore stays `CHAIN_BROKEN`.
  - A forgery that only appends chain-valid lines to the true HEAD ledger would pass rule f. doctor would then give `UNCOMMITTED` for the paths whose HEAD blob differs from the ledger. That case is reasoned from `chain.ts` and `doctor.ts`, not measured. In no case does doctor give a false clean.
  - The harm: the compare command shows the owner forged bytes, which can mislead the "revert or adopt" step.
  - Exploiting it needs a planted replace ref plus a `true` setting. That takes `.git` write, which already gives code execution through hooks, the same actor as R-104-S1. Hence LOW. Path A removes it.
- **S6, INFO.** CI probably runs git 2.42 or later (`UNKNOWN - verify`), so N2 and QE-3 are green on the base there. In CI, only N1 and QE-1 catch a regression of the mechanism, for example CAP-061's env builder dropping or reordering the entry. They pin the entry last for every git child through the built CLI. An old-git CI job stays the owner's decision. CAP-061 must keep the ADR-0004 gf-arch80 constraint.
- **S7, INFO, `UNKNOWN - verify`.** macOS Apple Git 2.39.x was not run. It is the same upstream config code, so I expect the same result.
- **S8, INFO.** An inherited value near Linux's 128 KiB single-string limit could cross it by 28 bytes and fail the spawn. That gives `GIT_FAILED` (loud), and only the environment's own controller can cause it.
- **S9, INFO (reasoned, not measured).** git clears `local_repo_env` for children that work in another repository (submodules, local transport). That clears this entry and both `GIT_NO_*` variables. No command capdesk runs crosses into another repository, so this does not apply.

## Q5. Is the CAP-107 doctor sentence now true on every supported git?
Yes:
- On git 2.42 and later, the variable turns replacement off, and config can only turn it off.
- On 2.19 to 2.41, the entry is the last config source.
- Before 2.19, the setting does not exist and the variable turns replacement off.

The new command `git --no-replace-objects -c core.useReplaceRefs=false show HEAD:<path>` reads what doctor compares on every one of those gits. On git before 2.19 the unknown key is ignored. The remaining exceptions are classes already accepted: CAP-111 F4 (a repository pager on a tty) and R-107-SEC-1 (alternates give both readers the same bytes). macOS is `UNKNOWN - verify` (S7).

## Q4. Path recommendation
**Path A.** Its documented commands are correct by default on Debian 12 and Ubuntu 22.04, both ADR-0016 platforms, and on git before 2.19 the extra `-c` is ignored. It costs 3 value-only test lines that keep their claims. Path A must not merge until the owner signs O-1 to O-3 by name; 2365fcb is still unsigned, as QE GAP-1 records. That is a merge condition, not a security fix.

Path B is acceptable and does not block. It carries S5 as an accepted LOW residual.

## L1 checklist (relevant items)
- **V1.2.5, OS command injection: pass.** No git argument changes. The entry is a constant appended to the environment, not passed through a shell. The docs commands are static ASCII text.
- **V14 configuration: pass.** The entry adds to the environment controls (`GIT_NO_*`) and inherits nothing new.

## NFRs reviewed
- **NFR-03: PASS.** On 2.39.5 doctor catches the C1 cloak under every route measured, with 0 false `UNCOMMITTED` (QE Q1 and Q2). The R-111-SEC-1 caveat on git 2.19 to 2.41 is lifted when the change merges.
- **NFR-14 and NFR-15:** no change.

## Required fixes
None.

## Accepted risks (owners)
- S5 (R-116-SEC-1): LOW, owner architect-design. It applies only if path B ships.
- S6 (no old-git CI): INFO. A CI job is the owner's decision.
- S7 (macOS git): INFO, `UNKNOWN - verify`, owner architect-design.
- R-107-SEC-1 and CAP-111 F4: unchanged.

R-111-SEC-1: **closed** on merge of either path. On path B, S5 is the successor, docs-only residual.
