---
id: 20261129T113703Z-compliance-officer-decision-0c8593ba
kind: decision
by: compliance-officer
at: 2026-11-29T11:37:03.395Z
verified_by: 
confidence: high
refs:
  - CAP-015
  - NFR-08
  - NFR-03
  - NFR-14
  - 9ad00c7
  - 20261129T113332Z-security-nfr-decision-de1895b0
supersedes: 
seal: sha256:728cab9e3c5cd2a7b1a90e175e9efb789108de1ed0a63863ddedb173f901dc51
---

Compliance Officer check of CAP-015 (subtask cap-015-comp), 2026-11-29. Scope: grugops/ticket-to-pr-CAP-015 at 9ad00c7, diff acfd594..9ad00c7. I read it with git show and git diff only. I did not run, edit or commit anything, and I did not touch the board, the tickets, the queue or the cap-015-tl9 files. Why this check ran: the Security/NFR note 20261129T113332Z-security-nfr-decision-de1895b0 and Orchestrator routing 20261129T113415Z-orchestrator-decision-19dc8eaf. This is not legal advice.

## Result: PASS_WITH_RISKS. Nothing blocks CAP-015.
- compliance_regime is [] and mode is lean, so no regime requires any control. Every compliance-checklist item that comes from a regime is ADVISORY: lawful basis, DPIA-lite, the retention and deletion policy, and the SOC 2 / ISO 27001 / PCI control-to-evidence map.
- The obligations that do bind come from the product: design section 11 Privacy, NFR-08, NFR-14, NFR-03, and the AGENTS.md invariants (synthetic data only, no telemetry, the core is the only writer). CAP-015 meets each of these. The evidence is below.
- Five gaps, all LOW or advisory, each with an owner and a deadline. None is a missing required control.

## Classification
- Position versions are CONFIDENTIAL personal financial data about the owner: accounts with as_of, positions (instrument, quantity, cost_basis, currency) and cash (currency, amount). The schema is in src/core/positions/version.ts.
- Account ids accept any non-empty string (ADR-0006 gf-arch25), so an owner can type a real bank account number or IBAN. That makes the account id a direct financial identifier, stored in plaintext.
- There is no payment-card data, no credential and no special-category data. Whether any data-protection law applies to one person processing their own data is a legal question. I do not answer it here. If the product is ever run for anyone other than the owner, a named human must answer it first (risk owner: Olger Oeselg).
- The data that derives from holdings is the version ids (sha256 of the full version bytes, plus the 16-hex prefix in file names). These are not holdings in readable form.

## Data flow, as the code does it
- Enters: a ScopedChange passed to storeScopedVersion (src/core/positions/store.ts). Nothing calls it yet. Its first callers are CAP-017 (CSV import) and CAP-020 (positions add).
- Stored: plaintext YAML at positions/<NNNN>-<id16>.yaml, the head pointer in .capdesk/state.yaml, and one ledger entry. The entry holds at, command, profile, run, file paths and sha256, but no holding values. Under autocommit there is one git commit, which puts the version bytes in the book's git objects.
- Processed: in process memory only (buildScoped, readHeads, readVersion, parseVersion, and the diff function in src/core/positions/diff.ts).
- Leaves: result objects go back to the caller (id, file path, warnings, error problems). This ticket has no CLI command and no renderer. There is no network path.
- Deleted: never by the core. Versions are immutable. The only way to remove one is for the owner to rewrite git history (gap C1).

## Controls in place, with evidence
- Local only, no network (NFR-08):
  - eslint.config.js at 9ad00c7 bans `fetch` and the os/http/https/net/dns/tls/dgram modules in src/core (lines 15 and 59), and Security measured lint 0 at 9ad00c7.
  - The CAP-015 files import only node:crypto (createHash), node:fs, node:path, zod and internal modules.
  - src/core/book/git.ts has no push, remote or fetch call. Nothing leaves the machine unless the owner pushes.
- Git-tracked book in its own private repository (design section 11): git.ts commitBook commits only into the book root.
- Immutable, content-addressed versions: the id is sha256 of the bytes and the full hash is checked on read. The FILE_IMMUTABLE test passes (criterion 2, Security note "Immutability and head integrity: PASS"), and nextNumber runs under the lock.
- Hash-chained ledger from CAP-007 (NFR-03): one entry per stored version and none on NO_CHANGE (Security note, NFR-03 line).
- Nothing about holdings reaches commit messages or the ledger:
  - commit message `capdesk: <command>` plus the trailer `Capdesk-Ledger-Seq: <seq>` (git.ts lines 150-184);
  - ledger paths are digits and hex only, `positions/<NNNN>-<id16>.yaml` (Security probe P3).
- Error output carries no holdings:
  - Every CAP-015 problem has a fixed ASCII message and hint (version.ts, versions.ts, read.ts).
  - `field` is a fixed name (as-of, positions, parent), except an extra state.yaml key, which is cut to 64 code points.
  - `data` carries only version ids.
  - parseVersion returns one fixed FILE_MODIFIED and drops the zod issue text.
  - The TypeError messages in buildScoped and readVersion are fixed and name no account.
  - read.ts says "never a path or err.message".
  - No console or process.stderr writes in the CAP-015 core files.
- Escaping of book text: the version YAML goes through stringifyBook. Criterion 7's test and test/fixtures/positions/version-escape.yaml show U+202E, U+200B and U+0085 written as escapes and `NO` written in double quotes. The CLI escapeValue in src/cli/main.ts is unchanged (CAP-007).
- Path safety (NFR-14): no symlink is followed and nothing is written outside the book (Security note, Path safety: PASS).
- Synthetic data only: the test data in this diff uses accounts A, B, C, a, NO, "A|B" and an escaped id, instruments such as ETF-WORLD, BOND-EU, X/Y/Z, AAA and NEW, and source "generic". I found no real data.
- Owner-only writes: the readonly profile gives PROFILE_DENIED (Security probe P6).

## Gaps
C1. Retention and erasure of immutable history. LOW, ADVISORY, later item.
- A stored version can never be removed by the core. Removing one means rewriting the book's git history, which also breaks the parent chain and the ledger hashes.
- No product document tells the owner that position history is permanent, what a push to a git host exposes, or how to purge data and what that costs. How doctor and the ledger react to a history rewrite: UNKNOWN - verify.
- I found no ticket that covers this; my grep of memory-bank for retention, erasure and purge found nothing.
- It does not block: the owner's own data stays in the owner's own repository.
- Owner: BA/PM, to place a user-docs item. Risk owner: Olger Oeselg. Deadline: before the M0 release.

C2. A raw Node error can reach stderr with an absolute path. LOW, the existing CAP-007 class.
- Thrown fs errors become INTERNAL_ERROR, and src/cli/main.ts lines 526-546 and 595 write err.message and the stack to stderr. Examples are N2 (EACCES) and N3 (ENAMETOOLONG) in the Security note.
- The path can name the owner's home directory and user name. The positions part of the path is digits and hex only, so no holding value leaks this way.
- No new deadline: this rides with the CAP-007 QE G1 / S1 item already recorded.
- Owner: the risk owner already recorded for CAP-007 S1.

C3. A condition on the planned G1 fix (cap-015-tl9). LOW now. It must hold in the fix.
- Security recommends a TypeError when the built version fails schema 1. That throw becomes INTERNAL_ERROR, which puts the message and stack on stderr.
- So the TypeError message must be a fixed string. It must not include the zod issue text, the error's `input`, or any account, instrument, quantity, amount or source value. Otherwise, from CAP-017 on, one bad import row puts holdings data in stderr and in any captured harness transcript.
- The cap-015-tl9 test should assert that the thrown message names no row value. I recommend Security's delta check of the fix verify this.
- Owner: Tech Lead (cap-015-tl9), verified by Security/NFR. Deadline: in the fix itself, before CAP-015 leaves In Security/NFR.

C4. File modes. LOW, ADVISORY, later item. Seen in code; I did not probe it.
- The writer creates its temp file with openSync(temp, "wx") (writer.ts line 159), and the ledger opens with 0o666 (ledger.ts line 126). Both get mode 0666 minus the umask, which is usually 0644.
- So under a default umask, other local users on a shared host can read holdings files. No control restricts the book to 0600 files or a 0700 directory.
- Owner: Architect, through BA/PM (an init/writer decision or a user-docs note). Risk owner: Olger Oeselg. Deadline: before the M0 release.

C5. Disclosure to the model provider, plus free-text origin fields. ADVISORY, later item, not CAP-015's surface.
- Design section 11 and NFR-08 ("Applies to: docs") require the documentation to say that book contents go to the user's model provider. My grep found no ticket that says this. Whether another ticket covers it: UNKNOWN - verify.
- CAP-015 sends nothing to a model and has no CLI. The exposure starts with context packs and with the outputs of CAP-062 and CAP-017.
- The import origin also stores free strings `source` and `format`. If CAP-017 fills `source` from an import file name, it can carry personal text into the book, the diff output and the packs.
- Owner: BA/PM. Deadline: the disclosure before the M0 release. The `source` content rule goes in CAP-017's plan.

## For the Orchestrator
- The compliance item for CAP-015 is done. Nothing here blocks Ready for UAT beyond the conditions Security already set.
- C3 is the one item that must hold in the cap-015-tl9 fix.
- I recommend that the BA/PM pass gf-plan27 place C1, C4 and C5. C2 rides with CAP-007 S1.
- With no regime, every gap is advisory or LOW. Accepting them under the owner's delegation is within the Orchestrator's authority (owner note 20261129T100240Z-orchestrator-decision-ecadf64c, decision 1).
