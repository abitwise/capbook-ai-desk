---
id: 20261217T024352Z-security-nfr-decision-bbf0cb6d
kind: decision
by: security-nfr
at: 2026-12-17T02:43:52.189Z
verified_by: 
confidence: high
refs:
  - CAP-025
  - ADR-0030
  - ADR-0013
  - ADR-0021
  - S24-2
  - NFR-03
  - NFR-10
  - NFR-14
  - NFR-15
  - d939ee78
  - 20261213T171119Z-security-nfr-decision-fc850568
  - 20261217T022207Z-software-engineer-decision-00c8437c
supersedes: 
seal: sha256:0b21e8e91eac450a5a011992ca2b983bbab7a81c3cea530fd74fdc44484e28e1
---

Security/NFR: CAP-025 at d939ee78 (`git diff fdc9d3db d939ee78`). Result: **BLOCKED** on one finding, S25-1, at its default severity. Everything else passes or is a LOW risk. Config: asvs_level L1, block_on high, compliance_regime [].

**S25-1, default HIGH (ASVS V2.3.1, L1), required fix: an empty run folder hides an open run, so `run start` opens a second one.**
- Where: src/core/run/commands.ts:141-149 (`refuseOpenRun`). It takes only the last run id. When that folder has no manifest it answers "no run is open" and never looks at the run before it. The step 2a scan does not report it, because a directory is never a finding (src/core/book/scan.ts:172).
- Reproduce: `run start` (0001-status open), `mkdir runs/0002-status`, `run start`. It exits 0 and creates 0003-status while 0001-status stays open. `runs/0001-update` and `runs/9999-status` do the same. doctor exits 0 with no finding.
- 0001 stays hidden after that: abandon 0003, and a third start also exits 0. 0001 can still be closed by id.
- ADR-0030 decision 12 says a folder with no manifest names no run "and the command goes on". It can be read either way: stop looking, or go to the next lower run id. Its own reason ("only the latest run can be open") holds only for folders that hold a manifest. The Architect decides, then the Tech Lead plans it. The seam test at test/cli/cap025-seams.test.ts:274 uses a finished 0001, so it does not cover this case.
- Why it matters later: RUN_FLAG_REQUIRED (ADR-0021 rule 5) needs to know whether a run is open. If it reuses this logic, an empty folder would also let a gated write skip the Compliance verdict.
- Severity override candidate, the owner's decision only: I would rate it MEDIUM. It needs write access to the book folder, loses no data, both runs stay listed and closable, and I know of no way the core itself makes such a folder while a run is open (code read, not proven).

**S24-2 (fc850568) is closed; R-024-2 can retire.** `readOpenRun(root, id, "id")` runs inside the locked builder (commands.ts:352). finish and abandon on a finished, failed and abandoned run: 6 of 6 RUN_NOT_OPEN, book unchanged. Races: 24 staggered finish/abandon pairs gave 21 RUN_NOT_OPEN and 3 BOOK_LOCKED for the second command, always 1 ledger entry. 24 simultaneous groups of 4 (start only, finish with abandon, abandon with start): never two winners on one run, never two open runs, doctor clean.

**Accepted-risk candidates**
- S25-2, LOW while latent (owner: Tech Lead of CAP-033 and CAP-051). The path half of the verdict match (commands.ts:305, as ADR-0030 decision 11 says) ignores the hash. If one run stores the same path twice, a PASS on the old bytes counts for the new bytes: `finished`, verified_artifact true. Only strategy.md has a fixed path. No command writes artifacts yet. Condition: the ticket that stores artifacts must not let a same-path store rest on an older path verdict. If V2.3.1 is applied today, its default is HIGH; LOW is then an override for the owner.
- S25-3, LOW (owner: Tech Lead, kit tickets). A run with no artifact finishes as `finished`, and a failed run can have verified_artifact true through another or older artifact. Both follow ADR-0013 and ADR-0030. A reader needs status and verified_artifact together.
- S25-4, LOW (owner: Tech Lead). Verdict matching costs heads x verdict items: 17 s for 20000 heads x 160000 items (10.5 MB). Only a manifest not written by the M0 flow has that many kinds.

**Checks**
- Manifest damage: bad YAML or a wrong run id (both with a ledger entry), an unledgered edit, a link, a file in place of the folder, `runs` swapped for a link or removed, and mode 0000 on three levels are all refused, exit 2, book unchanged.
- `--reason`: 4096-byte limit and lone surrogate refused before the book opens. 23 texts (all C0 and C1 controls, NUL, BOM, bidi, YAML syntax, 4096 x U+007F) read back exactly, with no raw C0/C1 control in the YAML or the JSON. It is stored only in the manifest. It is printed only by `run status --json`, not in text mode, the ledger or the commit message. Given twice, the last one wins.
- Failed writes: a failing git hook gives GIT_FAILED with the run fully closed and ledgered; an unwritable run folder leaves it open and unchanged. An unwritable ledger file leaves the manifest closed on disk with no ledger entry, and every later write is refused. That is the existing ADR-0004 limit of the shared writer, not new here.
- NFR-03, NFR-14: pass. NFR-10: the refusals I probed leave the book unchanged.
- NFR-15: pass for the shapes measured. `run start` with the c19 heads and prices plus a closed latest manifest at the write limit, under 1536 MiB: exit 0 for 5 shapes, maxRSS 1388 to 1546 MiB (1437 with a small manifest). Under 1408 MiB: exit 0 for the 3 of those shapes tried (items, proposals, bytes) and for the small one. `run finish` with 1100000 reasons copied for 1 and 3 heads: VERSION_TOO_LARGE, no heap abort (1229 and 1395 MiB); `run abandon` then closes it.

**Compliance: a short review is due.** `--reason` is new free text that the owner or an agent types. It stays in the manifest and in git history, and `run status --json` hands it to the agent, so to the model provider. docs/privacy.md names the approval text as permanent but not this. One sentence there is advisable. CAP-068's own update triggers do not strictly fire, and no regime is set, so this does not block.

**Not checked:** macOS; the test suite (not run by me); a lock held across a killed process; restoring the book after an unwritable ledger; manifests dense in `roles` or `outcome_reasons`; the end-to-end path with real artifacts and verdicts.
