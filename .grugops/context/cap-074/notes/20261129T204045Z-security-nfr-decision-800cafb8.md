---
id: 20261129T204045Z-security-nfr-decision-800cafb8
kind: decision
by: security-nfr
at: 2026-11-29T20:40:45.135Z
verified_by: 
confidence: high
refs:
  - CAP-074
  - NFR-15
supersedes: 
seal: sha256:e2d351e51ea560ae71007ccfd841d20eef65c00e5d56d1fa79e6a21910c2c99f
---

Security/NFR cap-074-sec: CAP-074 (the version write cap, VERSION_TOO_LARGE). Branch grugops/ticket-to-pr-CAP-074 at 3458b91 (engineer 133f71d plus QE 3458b91, on 46df4f9).

## Result: PASS (PASS_WITH_RISKS in role terms)
No required fix. Two LOW risks are recommended for acceptance, and the Orchestrator applies the owner's delegation to them. One MEDIUM forward item is for the CAP-017 and CAP-020 plans. It is not accepted on CAP-074 and does not block it. **CAP-074 can move to Ready for UAT.**

Rule read: ADR-0006 "The write cap" and the ADR-0026 VERSION_TOO_LARGE row and section (gf-arch39, owner-approved), and NFR-15 with the gf-arch44 "Known gap" bullet. Notes read: TL 90247024 (9-item list), engineer 889b6800, Orchestrator 25dec1df, QE 4c68df92, Architect gf-arch44 05c08507, Orchestrator 280f8f95, and the CAP-072 M4 notes. Config: lean, ASVS L1, block_on high, compliance_regime []. I read the code with git show and git diff only. Nothing committed. Board, tickets and queue not edited.

## Evidence I produced (detached worktree at 3458b91, dist built with tsc, Node 26.12.1, Linux; worktree and data removed afterwards)
- `npx vitest run` on write-cap.test.ts, cap074-qe.test.ts and codes.test.ts: 3 files, 18/18 passed. I did not re-run the full suite. The full gate (2682/2682, 0 skips, lint, typecheck, build and licences all clean) is from QE 4c68df92 and Orchestrator 25dec1df.
- Criterion 6: `git grep -nE '16777216|16 \* 1024 \* 1024|1 << 24|0x1000000|16_777_216|2 \*\* 24' -- src` matches only read.ts:55.
- Probes of the store path in a child `node --max-old-space-size=1536`, in the densest shape the core writes. The head is 16 one-character accounts of cash rows only: 281216 rows, 16592790 bytes, built with storeScopedVersion. Each probe changes a 17th account, Q:

| Probe | Built bytes | Result | maxRSS | Wall |
|---|---|---|---|---|
| P-acc (3000 cash rows) | 16769835 | ok, read back ok, no lock left | 1571 MiB | 29 s |
| P-refcash (17576 cash rows) | 17629819 | VERSION_TOO_LARGE, keys code/message/hint, no lock, porcelain empty | 1552 MiB | 22 s |
| P-refpos (50000 short position rows) | 22142830 | VERSION_TOO_LARGE | 1572 MiB | 24 s |
| P-reflong (60000 rows, 250-char ids; reachable through master-mapped ids from one 1 MiB input) | 37832830 | VERSION_TOO_LARGE | 1581 MiB | 34 s |

- Heap headroom, found by bisection:
  - P-acc aborts under 1280 MiB and completes under 1344, 1408 and 1472 MiB. So its peak live heap is between 1280 and 1344 MiB: 12.5 to 16.7 per cent headroom under 1536.
  - P-refpos completes under 1280 MiB and aborts under 1152 MiB.
  - Each abort (SIGABRT, exit 134) left the book's files byte-identical and `git status --porcelain --ignored` showing only a stale `.capdesk/lock`. lock.ts breaks such a lock on the same host with a warning.

## Rulings
1. **Placement: PASS.**
   - In store.ts the check sits directly after `serializeVersion`. It comes before `nextNumber`, the self-parse `parseVersion(bytes, file)`, `stored =`, `stateYaml` and the change-set Map. It is inside the `applyChangesOrUnchanged` build closure, so a refusal goes through the writer's existing `{errors}` path: no file, no ledger entry, no commit, and the lock is released.
   - It compares `bytes.length` of the `Uint8Array` from TextEncoder, so it counts bytes. The QE multi-byte case kills the character-count mutant (M1). The spy counts (nextNumber 0, parseVersion 0, takeLock 1, releaseLock 1) kill the moved-check mutant (M2).
   - Two operations still come before the check, and both are acceptable. The lock is taken and released: it is a transient non-book file, under the ADR order. The head is read and parsed under the 16 MiB read bound.
   - `>`, not `>=` (the M3 mutant is killed).
2. **Write/read agreement: PASS, including exactly 16777216 bytes.** For a stored position version, the read checks:
   - a FULL_ID name matched by id16;
   - a regular file;
   - at most VERSION_FILE_MAX_BYTES (it reads at most bound+1);
   - sha256(bytes) == id;
   - `parseVersion`.

   The write now matches each check:
   - the name comes from `sha256(text)` over the same UTF-8 bytes (a lone surrogate is escaped by stringifyBook, and sha256 throws rather than hashing U+FFFD);
   - the size is at most 16777216 (CAP-074);
   - the self-parse uses the same `parseVersion`, so a later tightening of parseBook (CAP-075 aliases) applies on both sides. BOOK_YAML_OPTIONS has `aliasDuplicateObjects: false`, so the serializer emits no alias;
   - state.yaml is small and fixed;
   - the ledger line is read back before the first byte (CAP-072 M4).

   Case D and the QE multi-byte accepted case store a file of exactly 16777216 bytes, and readVersion accepts it. I know of no remaining check that the read applies and the write does not.
   - INFO, pre-existing and not introduced here: a hand-placed broken file named with the id16 of the next version would make the new head unreadable. It needs book write access and the next hash. Position versions never repeat (ADR-0006 gf-arch22 item 2).
3. **NFR-15, store path.**
   - CAP-074's own cases pass well inside the limit: D at 1242 MiB maxRSS with short rows, the QE accepted case at 1133 MiB.
   - The realistic densest store path (P-acc: a 16 MiB cash-only head live, then serialise, self-parse and write a 16 MiB cash-only version) also completes under 1536 MiB. Its headroom is 12.5 to 16.7 per cent. That is thinner than the 17 to 25 per cent gf-arch44 measured for one parse, and thinner than the 35 per cent NFR-15 assumed.
   - The target is met, so this is a margin risk, not a failure. See R-074-1.
   - CAP-074's D case uses short rows. It is boundary evidence, not the densest-shape NFR-15 evidence. Orchestrator 280f8f95 already puts that evidence on CAP-017, CAP-020 and CAP-062.
4. **Information leakage: PASS.**
   - The message and hint are fixed ASCII built only from the constant. The error keys are exactly code, message and hint. There is no file, line, field or data, and `warnings: []`.
   - Tests A and B show no ZZMARK in `JSON.stringify(result)`. The QE test shows no marker, no multi-byte text, no `positions/` and no `.yaml`. My probes give the same keys.
   - ASVS L1 V7 (no sensitive data in errors) passes. V5 (input bounded) passes for the store path.
5. **Memory of the refused path in the parent: no risk to rate (INFO). Prediction is not recommended.**
   - The refused path never self-parses, so it peaks below the accepted path. The worst built size reachable from one change is about the head (at most 16 MiB) plus at most about 17 to 20 MiB (one 1 MiB input, plus master-mapped ids bounded by the 16 MiB master). With a dense 16 MiB head, a 37.8 MB built version still refuses cleanly under 1536 MiB.
   - The 1.2 GB in the vitest worker is under Node's default heap (about 4 GB). It is a test-machine matter (R-074-2), not a product one.
   - Could the size be predicted? An exact prediction would duplicate stringifyBook's quoting and escaping: a second source of truth for the cap. If it drifts, the core either writes what its read refuses or refuses what the read accepts. Reject it.
   - A conservative lower bound (raw UTF-8 lengths plus fixed per-row overhead) would refuse nothing new. The measurements do not justify it, so adding it would be gold-plating. The ADR's "serialise, then compare" stays.
6. **QE INFO items.**
   - INFO 1, no CLI or dry-run entry point: INFO. CAP-017 criterion 28 and CAP-020 criterion 20 carry it. See F-074-1 for what they lack.
   - INFO 2, the docs row shortens the ADR-0026 cell and names commands not yet shipped: INFO, acceptable. ADR-0026 stays authoritative, and the forward names are correct.
   - INFO 3, about 1.2 GB per vitest worker on a smaller CI runner: rated LOW as R-074-2.
   - INFO 4, a SIGKILL could orphan a git grandchild: INFO, test-only and not observed.

## Risks
- **R-074-1, LOW (NFR-15 margin).**
  - What: on Node 26 and Linux, the densest store path completes with only 12.5 to 16.7 per cent heap headroom under the NFR-15 limit. Node 24.11 and macOS are UNKNOWN - verify.
  - Impact, if a later V8 or code change erodes it: a V8 out-of-memory abort with no JSON result. There is no data loss and no wrong output, the book stays byte-identical, and the stale lock self-heals on the same host.
  - Not reachable today: storeScopedVersion has no CLI caller.
  - Recommend accepting, as the owner's risk, under the Orchestrator's LOW delegation, on this condition: the CAP-017 and CAP-020 NFR-15 tests use this dense-head shape (a 16 MiB cash-only head plus an accepted near-cap version, in a 1536 MiB child) and record maxRSS. Their timeouts must allow about 30 s of child work unloaded. Under GC pressure I saw 65 s.
- **R-074-2, LOW (test machine).**
  - What: cases A to C and the QE refused case each need about 1.2 GB in a vitest worker, and cases D and the QE accepted case each spawn a 1536 MiB child. The CI matrix includes macos-latest, whose runners have less memory than the Linux ones. That is UNKNOWN - verify until the first CI run.
  - Impact: a red or flaky gate, not a product fault.
  - Recommend accepting under the LOW delegation, owner's risk. The check is the first CI run. If it fails, apply the TL plan's fallback (move the refused cases into the child), with no skip.
- **F-074-1, MEDIUM, forward (not accepted on CAP-074; for the CAP-017 and CAP-020 Tech Lead plans).**
  - What: CAP-017 criterion 28 and CAP-020 criterion 20 test the refusal, but not under `--max-old-space-size=1536` with a dense head.
  - CAP-017 also parses `instruments.yaml`, up to its 16 MiB bound, to resolve identifiers. The store path alone leaves only about 190 to 250 MiB of heap. So a parsed master at its bound, still live when storeScopedVersion runs, would likely break NFR-15. That is UNKNOWN - verify.
  - Ask:
    - Each of CAP-017 and CAP-020 measures, in a 1536 MiB child, the accepted and the refused store, on a dense 16 MiB head.
    - CAP-017 also has the master at its bound.
    - If the parsed master is held across the store, CAP-017 drops the reference first.
  - The severity is MEDIUM, as the Orchestrator rated the similar availability gap (280f8f95). It is for those tickets' gates, not this one.

## Board
In Security/NFR -> Ready for UAT is recommended (I edit no board). No Compliance hand-off is needed. compliance_regime is empty, and the change adds a refusal with fixed text that carries no portfolio data.
