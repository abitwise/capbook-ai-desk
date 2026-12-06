---
id: 20261129T142059Z-architect-design-decision-21e330aa
kind: decision
by: architect-design
at: 2026-11-29T14:20:59.929Z
verified_by: 
confidence: high
refs:
  - CAP-008
  - ADR-0004
  - ADR-0005
  - CAP-067
  - CAP-041
  - 20261129T120538Z-tech-lead-decision-9fc78faf
  - 20261129T114511Z-architect-design-decision-baee9f49
  - 20261129T115845Z-security-nfr-decision-29a5fd8f
supersedes: 
seal: sha256:dd9d528c327207a597228a147cd4c1751e0cc482e66a36b1291cc9fe6bd1e474
---

Architect gf-arch35, 2026-11-29: the read bound for `.capdesk/install.json`. This answers the Tech Lead's CAP-008 amendment cap-008-tl8 (note 20261129T120538Z-tech-lead-decision-9fc78faf, section E, the "Pointer, non-blocking, UNKNOWN - verify" line and the Architect ACTION). Low and non-blocking. The owner is not needed: the bound is a constant, it adds a limit, and it changes no existing rule or owner decision.

Inputs:
- gf-arch32 (note 20261129T114511Z-architect-design-decision-baee9f49) and its ADR-0004 gf-arch24 item 2 bullet;
- ADR-0005 rule 5, the gf-arch26 install.json shape (CAP-008 R2, Tech Lead note 20261129T000235Z-tech-lead-decision-6bcd448b);
- Security/NFR gf-sec1 section 1 (note 20261129T115845Z-security-nfr-decision-29a5fd8f): a path in install.json is book text;
- CAP-008 and CAP-067 tickets, read only;
- code on local main 63dfea3, through git show and git grep. It has no readBookFile, no install.json reader and no 65536 constant yet. The only bound on main is INPUT_FILE_MAX_BYTES = 1048576 in input-file.ts.

## Ruling: a bound, 65536 bytes, code INSTALL_DRIFT
- `.capdesk/install.json` is read with the same 65536-byte bound as `config.yaml` and `state.yaml`. The read takes at most 65537 bytes.
- A larger file gives exactly one finding:
  - code `INSTALL_DRIFT`;
  - `file: .capdesk/install.json`, with no `field`;
  - the INSTALL_DRIFT hint;
  - message `the install file is larger than 65536 bytes`.
- Nothing of the file is decoded or parsed.
- The file is handled as a misshapen list (ADR-0005 gf-arch26, plan T6 "install.json for a bad path or list"). No listed path is read, and no path goes into installIgnored, exactly as the plan already does for a list that is not JSON.
- A file of exactly 65536 bytes is read and checked as today.

## Why a bound, and why this value
- **Why a bound at all.** The gf-arch32 rule already says a core file the reader parses has a byte bound. install.json is in the "Core files" list of ADR-0004 item 2. It is written by the core (CAP-041) and parsed whole. gf-sec1 says it is book text, so a pull, a clone, an agent or a hand edit can put any size there. Without a bound, doctor holds the whole file in memory and JSON.parses it. It then gives one INSTALL_DRIFT per bad listed path, and doctor's list is uncapped (gf-arch24, NFR-04). This is the same output and memory class as S2 and N4. So the answer is "a bound", not "no limit needed".
- **Why 65536 and not 1 MiB or 16 MiB.** Like config.yaml and state.yaml, install.json has a fixed shape and its content is small. Each item is `{path, sha256}`, about 100 to 150 bytes. The file grows with the number of generated files, not with owner data. It does not come from a 1 MiB input, which is why versions got 16 MiB. It is not append-only like the ledger. 65536 bytes holds several hundred items. It also caps the INSTALL_DRIFT findings a hostile list can produce at about 700 (the shortest item is about 90 bytes), against about 11500 at 1 MiB. Reusing the gf-arch32 constant adds no new constant.
- **Why INSTALL_DRIFT.** It is the code ADR-0004 item 2 and ADR-0005 already give for an install.json that is not regular, not readable, not JSON or misshapen. No new code is added.
- `UNKNOWN - verify`: the size of a real generated install.json. Only CAP-041 builds one. The CAP-041 plan measures it for each harness. If it is over 16384 bytes, a quarter of the bound and the same margin as gf-arch32's 4 MiB check on 16 MiB, the Architect raises the bound by amendment before CAP-041 merges.

## Which ticket carries it: CAP-008, task T6. Not CAP-067.
- doctor's install read is new CAP-008 code (`src/core/book/doctor.ts`, T6).
- CAP-067's scope is `state.yaml` and stored versions, triggered by readHeads and readVersion. It lists "how doctor lists these findings (CAP-008)" as out of scope.
- The `limit` option exists in either order: cap-008-tl8 says whichever of CAP-008 and CAP-067 lands first builds it, and the other reuses it. So the bound needs nothing from CAP-067.
- What T6 does: call `readBookFile(root, ".capdesk/install.json", {limit: 65536})` with the shared 65536 constant (from CAP-066, which is a prerequisite and merges first), and map `too-large` to the finding above.
- This replaces cap-008-tl8's interim "until then T6 passes no limit". The Tech Lead records that in the plan. I edited no plan or ticket.
- Later readers of install.json (CAP-041's `update` and uninstall) use the same bound and finding. Their Tech Lead plans pick it up from ADR-0004.

## CAP-008 criteria
- No existing criterion changes. Criteria 4, 21 and 26 use small fixtures and are unaffected.
- One additive case is recommended. BA/PM decides; it is not a DoR blocker:
  - **Given** a fresh book with an `.capdesk/install.json` of 65537 bytes, **when** `capdesk doctor --json` runs, **then** the findings include exactly one INSTALL_DRIFT naming `.capdesk/install.json` with the message `the install file is larger than 65536 bytes`, and the read recorder shows at most 65537 bytes read from it.
  - At exactly 65536 bytes of valid JSON, the file is checked as usual.
- Size, level (SENIOR, sum 10) and the dependencies are unchanged.

## ADR changed
- ADR-0004, gf-arch24 item 2, "Opening a file": one sub-bullet under the gf-arch32 bound bullet, marked "(gf-arch35)". It is additive only. It names a bound for a file the gf-arch32 rule already covered without a value. It adds `too-large` as one more reason for the INSTALL_DRIFT that item 2 already gives install.json. No existing line was changed or removed, and no Status line was added.
- ADR-0005 and ADR-0007 were not edited.

No ticket, board, queue or code was edited. Nothing was committed, and no tests were run.
