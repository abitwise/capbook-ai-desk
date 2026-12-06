---
id: 20261206T205215Z-security-nfr-decision-be801775
kind: decision
by: security-nfr
at: 2026-12-06T20:52:15.416Z
verified_by: 
confidence: high
refs:
  - CAP-022
  - FEAT-004
  - FR-04
  - NFR-01
  - NFR-10
  - NFR-15
  - NFR-14
  - NFR-08
  - NFR-04
  - ADR-0017
  - ADR-0011
  - ADR-0006
  - ADR-0002
  - ADR-0007
  - ADR-0026
  - ASVS-V5.2.1
  - ASVS-V5.2.2
  - ASVS-V5.3.2
  - ASVS-V1.2.3
  - ASVS-V11.4.1
  - ASVS-V15.3.1
  - c0900a97229012a86e061e898ffb27fa999dc113
  - 20261206T203427Z-qe-e2e-claim-e1c8758f
  - 20261206T115933Z-qe-e2e-observation-ec801afb
  - 20261206T115933Z-qe-e2e-observation-ca46c105
  - 20261206T080253Z-architect-design-decision-e7b1991a
  - 20261206T101937Z-tech-lead-decision-4b30db7f
  - 20261206T101933Z-tech-lead-observation-fb7e5b60
  - 20261206T195942Z-software-engineer-decision-9a346ea7
supersedes: 
seal: sha256:2e61a73efb692cb1302b2e87022f1e1f7fee0bf8766ba62e2ce1f8c45ecf6930
---

Security/NFR review of CAP-022 (`compute`, plus the criterion 26 `policy set` fix), subtask cap-022-sec, 2026-12-06. Candidate c0900a97229012a86e061e898ffb27fa999dc113 (branch grugops/ticket-to-pr-CAP-022, 8 commits on local main 43bc461). I read and probed it in a new detached worktree, /tmp/capdesk-cap022-sec (npm ci, npm run build exit 0; Node v26.12.1, Linux, 24 cores), and removed the worktree afterwards. I did not touch /tmp/capdesk-cap022, the CAP-017 worktrees, the branch, the board, the ticket or the queue records. Nothing was committed.

Inputs: ticket CAP-022 (32 criteria); Architect fb7e9d14, e7b1991a, 9fdb117a (ADR-0017 d11-d14); Tech Lead 4b30db7f, 791cabbe, fb7e5b60; engineer 376cba6c, 1b335046, 9a346ea7, 2234c4e0, 53cb484c; QE 92e47213, 86eae5c7, 0d597c89, 3579a368, 6b48e52a, e1c8758f, ca46c105, ec801afb; ADR-0011 (reads warn, line 134), ADR-0026, ADR-0006 gf-arch41; NFR-01, NFR-04, NFR-08, NFR-10, NFR-14, NFR-15. Config: lean, ASVS L1 (70-item set filtered to L1), block_on high, compliance_regime [], human_admission off. The gate evidence (8619/8619, N = 0, lint, typecheck, build, licences) is QE's (92e47213). I did not re-run the full suite. Branch protection on main is out of scope here: the owner declined it (cap-017 note e38bebcc).

## Result: PASS_WITH_RISKS. No required fix and no finding. Nothing is high, so with block_on: high nothing blocks.
Two LOW accepted risks, R-022-1 and R-022-2, need the owner's name (observation note). One item goes to the Architect (R-022-2). Compliance: see the observation note.

## 1. `compute` reads owner book files: PASS
- One read primitive. Every file goes through readBookFile (src/core/book/read.ts): each path component must appear in its parent's listing and be a real directory by lstat; open O_RDONLY|O_NONBLOCK|O_NOFOLLOW; fstat isFile; at most maxBytes + 1 bytes read; fixed messages with an ASCII errno only. The heads use readVersion (id = content hash), the master uses readInstruments, the prices files use readPricesFile (CAP-021) with VERSION_FILE_MAX_BYTES. Then fatal UTF-8, parseBook (P4 budget, no custom tags, aliases refused) and a strict zod schema (strictObject, ID and currency regexes, positive decimal strings, unique keys).
- The prices/ listing (listPriceDates, prices/file.ts): one listDir. A missing or non-directory prices/, or a link in its place, gives [] (never followed). An unlistable one is one FILE_MODIFIED, file prices, `the directory cannot be listed (<ERRNO>)`. A name is kept only if it matches ^YYYY-MM-DD\.yaml$, isIsoDate holds and it is on or before the as-of, compared as a string (both are validated ISO dates).
- Probes (scratch, built dist, synthetic data):
  - prices/ as a link to a directory outside the book holding a valid file gives dates [];
  - a date-named link to a file outside the book gives exactly 1 FILE_MODIFIED `the prices file is not a regular file`, and the target is never opened;
  - a date-named FIFO gives the same not-regular fault with no hang;
  - 16777217 bytes gives `larger than 16777216 bytes`, never decoded;
  - invalid UTF-8, a `!!js/function` tag and an alias each give one FILE_MODIFIED;
  - an extra `__proto__` key fails the schema, and Object.prototype is not polluted;
  - `2027-01-01.yaml` (later), `2026-02-30.yaml`, `.YAML`, `.yml`, a leading or trailing space, `+2026-...` and `02026-...` are not read.
  - QE (ca46c105) also probed a symlinked date file, a date-named directory and prices/ as a link through the CLI, with the same results.
- Fail closed (NFR-10): the first fault in the d14 order is the only error, with exit 2 and no figures, also for a damaged file whose closes are all superseded. Tests: compute.test.ts criteria 17 and 30 and "the read order"; QE's NFR-10 snapshots.
- Hand-edited or hand-placed prices files that are valid, with only OUT_OF_BAND_PENDING: accepted as R-022-1 (LOW). This is ADR-0011's rule for reads (line 134: reads warn and still answer, and nothing they produce enters the book until the findings clear). QE ca46c105 saw V move to 99.00 with only the warning. Controls: one warning per finding with no cap; the `prices=` id moves with any value used; the kit's Desk Lead refuses `run start` and handles OUT_OF_BAND_PENDING mid-run (kit/roles/desk-lead.md section 7); a submit is a write and refuses.
- Cost of many dated files: R-022-2 (LOW). readLatestPrices reads each date through readBookFile, whose locate() lists the book root and prices/ again for every file. So one compute lists prices/ 1 + N times, and the time is quadratic in N. My measurements (built dist, 20 closes and 1 rate per file, nothing else running):
  - 1000 files: 0.96 s;
  - 3650 files: 5.2 s;
  - 7300 files: 14.1 s;
  - 14600 files: 77.3 s, 5.3 ms per file.
  One readdir of 14600 names takes 3.69 ms, about 54 s over 14600 reads, so most of the time is the re-listing. The Tech Lead's "about 1.1 ms per file" (fb7e5b60) holds only near 3650 files.

## 2. Money figures, the FIGURE_OUT_OF_RANGE domain and the stored-string zero test: PASS
- Each stored figure is converted once (toNumber). The product order is (quantity x close) x rate, or amount x rate. A base-currency row is not multiplied. A row is FIGURE_OUT_OF_RANGE when the product is not finite, or |v| >= 1e13, or v === 0 while no stored string is zero. The zero test is isZeroDecimal, /^-?0(\.0+)?$/, on strings that the schemas already restrict to /^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/, so there is no alternative spelling of zero ("+0", "0e0", "00", ".0"). Close and rate are positive by schema, so only the quantity or amount can be the zero. A quantity "0" with a 400-digit close gives NaN, which is FIGURE_OUT_OF_RANGE (conservative). The reason order is PRICE_NEVER, then FX_NEVER, then FIGURE_OUT_OF_RANGE.
- No throw is reachable:
  - V and the per-instrument sums are below 1e13 x 1e6 rows, under formatAmount's 1e21;
  - every weight-based side is checked finite and below 1e9 (SHARE_BOUND) before toBasisPoints or formatWeight runs;
  - a limit side of 1e9 or more is null;
  - the policy schema refuses NaN and Infinity (Number.isFinite, min 0).
- Fuzz (scratch): 100000 random computeFigures inputs. They used the schemas' extreme strings (1e22, 400 nines, 10^-200, 0.<399 zeros>1, negative cash, the 2^-52 vector), targets including 1e-12 and 5e-324, and abs_pp and rel_pct up to Number.MAX_VALUE. Paths hit: 45021 with weights, 37908 with breaches, 6162 cash_excess, 54979 WEIGHTS_UNAVAILABLE, 52143 with a FIGURE_OUT_OF_RANGE row. Result: 0 throws, and 0 exponent forms in any computed figure.
- Breaches and buckets follow ADR-0002 rule 5 and ADR-0017 d11 as ruled. Breaches compare basis points as displayed. The excess test is on formatAmount. The bucket branch is on unrounded binary64.
- INFO, no action: binary64 sums lose cent precision above about 9e13 in V. ADR-0002 rule 5 rules binary64, and such a value is far outside a personal book. V just above 0 gives large but in-domain weights (QE ca46c105), as ADR-0017 d9 rules.

## 3. `--json` data and the `prices=` selection id as a public contract: PASS
- The data is exactly the d12 key set, the same on every success. Lists are sorted by byCodeUnit. There are no data-keyed objects, and figures are decimal strings. QE criteria 27 and 28 check this, and docs/commands.md:264-283 documents it.
- The selection id is "sha256:" + SHA-256 of canonicalJson({closes, fx}) (ASVS V11.4.1, an approved hash). One pure builder (src/core/prices/selection.ts) builds it, from only the needed entries, with the date taken from the validated file name. Criterion 29 pins the bytes against a hand-written canonical JSON (QE ran it through the CLI). It is a provenance reference, not an authenticity check: anyone who can write the book can produce matching bytes. That is the design.
- V15.3.1: unvalued rows are the strict row schema (account, instrument, quantity, cost_basis, currency; or account, currency, amount) plus reason. No origin, source or file name is output.
- Output encoding: JSON goes through canonicalJson and its escape set. Text mode uses escapeValue for book values and quoteValue for sleeve and account ids (ADR-0007 gf-arch51). Instrument IDs and currencies are regex-bound. Error messages are fixed text.
- Contract risk (not a security risk): d13 moves every `prices=` id if it changes later. The Architect's costly-to-undo note (9fdb117a) stands: freeze d13 before the first stored status pack.

## 4. NFR-01, NFR-10, NFR-15
- NFR-01: PASS on Linux with Node 26.12.1. The criteria 1 and 13 24-run matrix (3 TZ x 4 locales x 2 clocks) runs on the built bin in QE's gate run. figures.ts sorts every input before any sum, every Map is read in sorted order, and toFixed does not depend on locale. UNKNOWN - verify: macOS and Node 24.11 (the ADR-0016 matrix) and the SA-Q80 macOS timing, until the branch runs on CI. That is a merge-time check for the human; it is not a finding.
- NFR-10: PASS. compute is a read: no lock and no write, and `--profile readonly` gives the same data and writes nothing (QE). Each refusal exits 2 with a registered code and leaves the book byte-identical (QE snapshots). There are 0 INTERNAL_ERROR on writer-accepted books (section 2).
- NFR-15: PASS. I re-ran the criterion 18 heavy child at c0900a9 (test/cli/compute-heap.test.ts, heavy project): 1/1 passed, 48.7 s. Then I bracketed the peak myself with the same book and three master shapes:
  - the test's JSON-flow master: 105240 rows (QE ec801afb);
  - the CAP-011 canonical block master: 205676 minimal entries, 13780292 bytes, the NFR-15 gf-arch50 "evidence of record" shape;
  - the gap-free block master: 72634 entries, 13582558 bytes.
  Each exits 0 at 1536 and at 1280, and each aborts with SIGABRT (heap out of memory) at 1152. maxRSS at 1536 is 1582 MiB for the canonical block master and 1632 MiB for the gap-free one; QE recorded 1525 and 1607 MiB.
  - So compute's peak heap is 1152 to 1280 MiB in every master shape, 256 to 384 MiB (17 to 25%) below the 1536 MiB cap. That is the gf-arch44 band of the densest position version alone, so compute adds no second parse peak. The parse-then-drop design holds.
  - RSS above 1536 MiB is outside the target ("Not in the target", owner-approved gf-arch44 P3). The same approval covers this headroom, so no new owner item.
  - The test's master is not the shape criterion 18 and the plan name (the CAP-011 writer's largest). My bracket shows the same band, so the evidence holds. Advised, not required: CAP-023 builds its heavy child with the canonical block master.

## 5. The `file` field on `policy set` (EXCESS_LABELS_UNAVAILABLE): PASS
- c0900a9 passes checkPolicyFile's warnings through plan() and setPolicy. The warning's `file` is `given`, the caller's argument as typed. That is the same value checkPolicyFile already puts in every `policy set` and `policy validate <file>` error and warning at main 43bc461 (check.ts, `file: given`), so it is no new exposure.
- The value is the caller's own argv, never a book path or a resolved absolute path. It is escaped in both modes (canonicalJson in --json; the problem line through the value escape in text, as QE 86eae5c7 printed).
- The delta adds no read, write or lock. Only warnings[] changes, and only when the input has `excess_must_be_labelled: true` (QE 6b48e52a). Refusals still carry no excess warning and write nothing (QE 86eae5c7).
- INFO: `compute` names the stored version path, and `policy set` names the input path. Both are as documented (docs/commands.md:211, :316).

## 6. ASVS L1 walk (filtered to L1)
- PASS, with evidence above: V1.2.3, V1.2.5 (compute spawns nothing), V1.3.2 (no eval), V2.1.1, V2.2.1, V2.2.2, V2.3.1 (the fixed read order), V5.2.1, V5.2.2, V5.3.2, V11.4.1, V15.3.1.
- V15.1.1 and V15.2.1: no dependency change (package.json and the lockfile are not in the diff).
- Not applicable to a local, single-user CLI read with no HTTP, auth, session, token, TLS or browser surface: V1.2.1, V1.2.2, V1.2.4, V1.3.1, V1.5.1, V3.x, V4.x, V6.x, V7.x, V8.x (profiles only: compute is allowed under readonly, NFR-04), V9.x, V10.x, V12.x, V13.4.1, V14.x.
- No L1 failure.
