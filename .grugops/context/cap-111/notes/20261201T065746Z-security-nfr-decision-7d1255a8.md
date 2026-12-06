---
id: 20261201T065746Z-security-nfr-decision-7d1255a8
kind: decision
by: security-nfr
at: 2026-12-01T06:57:46.504Z
verified_by: 
confidence: high
refs:
  - CAP-111
  - ADR-0004
supersedes: 
seal: sha256:daf06eb321980c922698608eea39a24a9e5cc036d496bad983ac3bdf46be9feb
---

Security/NFR, subtask cap-111-sec, 2026-12-01. Verdict: **PASS_WITH_RISKS**. CAP-111 has no required fix and no HIGH or CRITICAL finding. It may move from In Security/NFR to Ready for UAT. There is one new LOW residual, R-111-SEC-1. It sits in CAP-107's control and ADR-0004, not in this ticket's text, and it goes to the Architect.

Reviewed read-only: branch grugops/ticket-to-pr-CAP-111 at 049dce2 on 7b4d95b (commits 35c62e5 and 049dce2). Inputs: the ticket; ADR-0004 gf-arch69 and gf-arch77 (Correction, Forged objects, Alternatives, and the Consequences "Docs follow-up"); my CAP-107 note b133bd22; SE note e46cb96f; QE note 85f0f6ad with its script qe111-recovery.sh and log. config: mode lean, ASVS L1, compliance_regime []. The change has no personal data, so there is no Compliance hand-off. The full suite was not run; QE's gate at 049dce2 is 7702/7702 with N = 0.

The probes ran in a scratch dir, every command under `timeout`. Two environments:
- the host: git 2.53.0, Node v26.12.1;
- an offline container (`--network none`, node:22-bookworm): git 2.39.5, Node v22.23.5.

The scripts and logs are in the session scratchpad: sec111-exp.sh, sec111-e2e.sh, sec111-exp-253.log, sec111-exp-239.log, sec111-e2e-253.log and sec111-e2e-239.log. The real-capdesk runs used dist from worktree agent-a81d8e0eedb7c593f at 7b4d95b. The src diff from 7b4d95b to 049dce2 is empty. No container or background process is left.

## The diff
- `docs/commands.md`: 2 lines. The Recovery bullet equals Text R-A, and line W gains sentence W.
- `test/cli/cap107-chain-hint.test.ts`: O-1 at line 253 (value only, signed in ed14462a), plus T1 to T3, which read the docs file and spawn nothing.

## (1) Does the documented recovery resist the replace-ref forgery?
On git >= 2.42.0 it does, for every replace-ref route. On git 2.19.0 to 2.41.x it does not (finding F1).

Measured on both versions:
- **Blob, tree and commit replacement (E1a to E1c):** `git --no-replace-objects show` and `checkout HEAD --` give the true bytes. Plain git gives the forged bytes.
- **`GIT_REPLACE_REF_BASE=refs/alt/` with the ref planted there (E2):** the bullet's commands give the true bytes.
- **The index path:** `--no-replace-objects` on `checkout HEAD -- <path>` covers the tree walk that sets the index entry as well as the blob read.
  - Under a tree or commit replacement, a plain checkout stages the forged oid (96a645d7).
  - The bullet's command then rewrites the index to the true oid (6890bf81) and the disk to the true bytes. `status` is clean.
  - After the bullet's restore, plain `git status` and `git diff HEAD` are clean too (E12). No stat-cache trap; QE saw the same for the blob case.
- **Grafts, both `.git/info/grafts` and `replace --graft` (E4):** they change parents only. `HEAD:<path>` and the restore give the true bytes.
- **Promisor or lazy fetch:** not a way to swap bytes. This is reasoned, not measured. A fetched object is hashed on receipt, so it carries its own id. At worst, the owner's git fetches a missing blob while doctor (`GIT_NO_LAZY_FETCH=1`) gives `GIT_FAILED`. That is loud, and the two readers never get different bytes for the same id.
- **Alternates (E5):** a forged object in an alternate gives the same forged bytes to the bullet's commands and to capdesk's own read, and `fsck` reports it. This is R-107-SEC-1, already accepted. It is consistent with ADR-0004: every reader in the same environment gets the same bytes.
- **Repo config `core.useReplaceRefs=true`, through `.git/config`, `include.path` or the owner's `GIT_CONFIG_COUNT` (E3a to E3c):** on 2.53.0 the bullet's commands and capdesk give the true bytes. On 2.39.5 all of them give the forged bytes. See F1.
- **Is the owner told to verify?** Yes. The bullet runs `capdesk doctor` again right after the restore, and doctor is the arbiter. It does not say to run doctor again after the final "revert or adopt" (F5, INFO).

## (2) Does the doc text promise more than ADR-0004 allows?
No.
- The bullet names the commands and makes no claim about integrity.
- Sentence W states which environment variables are set ("whatever your own values are"). It claims "can behave differently" and no more.
- Neither text mentions forged objects or claims fsck-level integrity, so R-107-SEC-1 is untouched.
- The one over-promise found is in an unchanged CAP-107 line, the doctor section's "capdesk reads git with replacement refs off". It is false on git < 2.42 under F1, and it goes to the Architect with F1.

## (3) Shell injection and copy-paste hazards
None. Every command is static:
- no variable, `$`, glob or quote;
- `--` separates the path from the revision;
- `HEAD:<path>` is relative to the repository root.

The docs file is ASCII with 0 CR bytes, and the repository's `.gitattributes` is `* text=auto eol=lf`. The flag form of path A works in any shell. Path B's `VAR=1 cmd` prefix would not work in csh or older fish.

From a subdirectory (E11), the checkout fails loudly with "pathspec did not match", and the copy has already been taken. The book's `* -text` attribute, written by init, stops `core.autocrlf` from converting the restored ledger.

## Findings (rated)
- **F1, LOW, owner architect-design (new residual R-111-SEC-1). It does not block CAP-111.**
  - **What fails.** On git 2.19.0 to 2.41.x, `core.useReplaceRefs=true` turns replacement objects back on after both `--no-replace-objects` and `GIT_NO_REPLACE_OBJECTS`. The setting can come from the repo config, from `include.path` or from `GIT_CONFIG_COUNT`.
  - **Source.** In those versions `git_default_core_config` in config.c assigns the global `read_replace_refs` from the config. I read this at v2.19.0, v2.30.0, v2.41.0 and v2.41.2. From v2.42.0 on (read at v2.42.0 and v2.43.0), the setting is held per repository and can only turn replacement off.
  - **Measured on 2.39.5.** The bullet's restore writes the forged bytes, and its compare shows them. Real capdesk doctor at 7b4d95b exits 0 ("no findings") on a commit whose ledgered `.gitattributes` is `evil: 1` as a clone sees it. That is the R-104-S1 cloak reopened for capdesk itself. On 2.53.0 the same book gives doctor exit 2 `UNCOMMITTED`.
  - **What still holds.** The owner's documented commands still read what doctor reads on both versions, so NFR-03's "reads what doctor reads" holds.
  - **What it corrects.** ADR-0004 gf-arch69's "A repository's core.useReplaceRefs=true does not turn it back on ... This sets no version floor". It also corrects my CAP-107 note b133bd22's "Config can only turn replacement off". Both hold only from git 2.42.0.
  - **Who can exploit it.** Only an actor who can write `.git/config` or set capdesk's environment, the same actor as R-104-S1. Hence LOW.
  - **Options for the Architect.** Any of these changes capdesk or the docs beyond ADR-0004, so none is a CAP-111 fix.
    - (a) Pass `-c core.useReplaceRefs=false` to capdesk's git children, in argv or `GIT_CONFIG_PARAMETERS`. Measured: on 2.39.5 the command-line value wins over a repo config set to `true`. The bullet would then read `git -c core.useReplaceRefs=false --no-replace-objects ...`.
    - (b) A git floor of >= 2.42.0 in ADR-0016.
    - (c) The ADR's re-hash alternative. It catches blob replacement only, not tree or commit replacement.
  - **Platforms.** Debian 12 ships 2.39.5 (measured). Ubuntu 22.04's 2.34.1 is in range by source. Which git each Xcode release ships on macOS is UNKNOWN - verify.
- **F2, INFO, pass.** The index path is covered (see (1)).
- **F3, INFO, pass.** `GIT_REPLACE_REF_BASE`, grafts and lazy fetch are not open on git >= 2.42. Alternates are R-107-SEC-1, already accepted and consistent across readers.
- **F4, INFO, accepted, owner architect-design.** `--no-replace-objects` does not cover the transforms that checkout and show apply. These were measured to change the restored or displayed bytes:
  - a smudge filter from the repo config plus `info/attributes` (E9);
  - a `post-checkout` hook, which also runs on a path checkout (E10);
  - an `eol` or `working-tree-encoding` attribute in a nested `.gitattributes`, which needs only a work-tree write (E8);
  - a repo `core.pager`, which rewrites the compare output on a tty and not when redirected.

  Each one either needs a `.git` write or leaves the restored bytes different from HEAD's raw blob. doctor reads the raw blobs with no filter (`cat-file`), and a changed ledger line breaks its hash. So doctor stays `CHAIN_BROKEN`, unless an actor with `.git` write produces a chain-valid ledger, which they can already write directly. This part is reasoned: E8 to E10 measured the restored bytes but did not run doctor. These are loud, not a false clean, and not a regression: the old "restore it from git" text had the same exposure.
- **F5, INFO, accepted.** The bullet does not say to run doctor after "revert or adopt". adopt is itself a guarded write that refuses `CHAIN_BROKEN`. Wording beyond Text R-A is for the Architect if wanted. Not required.
- **F6, INFO, pass.** No injection or copy-paste hazard (see (3)).

## L1 checklist (relevant items)
- V1.2.5 (OS command injection): no code path changes, and the documented commands are static text. Pass.
- V5.3.2 / NFR-14: the docs lines are ASCII. Pass.

## NFRs reviewed
- NFR-03: PASS on git >= 2.42.0. On git 2.19 to 2.41 with `core.useReplaceRefs=true`, the R-104-S1 caveat returns (R-111-SEC-1).
- NFR-10, NFR-14 and NFR-15: no change.

## Required fixes
None for CAP-111.

## Accepted risks (owners)
- R-111-SEC-1 (F1): LOW, owner architect-design, pending the Architect's ruling. If the Architect picks option (a), Text R-A changes through a new ADR-0004 amendment and ticket. CAP-111 still ships as it is.
- R-107-SEC-1: LOW, owner architect-design, unchanged.
- F4 and F5: INFO, owner architect-design.
- The CAP-010 merge-order risk stands as QE noted (whoever merges second re-runs D1 to D3).
