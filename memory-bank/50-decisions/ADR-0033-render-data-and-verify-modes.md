# ADR-0033: `render --json` data, block content under decision 9, and `verify`'s modes, run read, input read and cost (CAP-030 A-030-1, A-030-2; CAP-031 A-031-1 to A-031-4)

## Status

accepted (2026-12-14, Architect/Design, subtask arch-030-031, contexts `cap-030` and `cap-031`) for decisions 1, 2, 3, 5, 6 and 7. They answer the open items of the BA/PM re-checks of CAP-030 (note 20261213T234455Z-ba-pm-decision-c8b99993) and CAP-031 (note 20261213T234455Z-ba-pm-decision-fe24d489), routed by the Orchestrator (note 20261214T000005Z-orchestrator-decision-6b83d9ae).

**Decision 4 is proposed, not accepted. It is owner item D-31-1.** Both ways to give `BLOCK_STALE` its two outcomes change accepted decision text: option A changes the code that ADR-0003 and ADR-0010 name for the later warning, and option B changes ADR-0007's one-kind registry rule. Under the owner's delegation (note 20261213T223130Z-orchestrator-decision-4e367a7d, with 28e33095), accepted decision text is not changed without the owner. So decision 4 is drafted here for the owner, with a recommendation (option A).

Map from question to decision:
- A-030-1, the `data` of `render --json`: decision 1.
- A-030-2, the BA/PM rules for what each block shows and for `WEIGHTS_UNAVAILABLE` in blocks: decision 2 (confirmed, with three additions).
- A-031-2, how CLI `verify <file>` picks submit or later mode: decision 3.
- A-031-1, `BLOCK_STALE` as an error and as a warning: decision 4 (owner item D-31-1).
- A-031-3, the front matter `run`, `RUN_ID`, the manifest read and the core version: decision 5.
- A-031-4, `readInputFile`, a cap on errors, and a bound on re-renders: decision 6.
- `verify`'s read class, its place in the read order and its `data`, which the answers above need: decision 7.

Amends by pointer, with no accepted text edited: ADR-0003 (verify's modes), ADR-0007 (`render` and `verify` output), ADR-0010 (the later-verify warning, pending D-31-1), ADR-0017 (decision 9 in blocks), ADR-0026 (gf-arch15 reaches `verify <artifact>`; `verify`'s order) and ADR-0030 (decision 6 "Who" and decision 11 `hash`, read by `verify`). Each gains one pointer line in its Status. Owner: none needed for decisions 1 to 3 and 5 to 7. Neither `render` nor `verify` is on main (e906931a), so nothing here narrows what a shipped command accepts.

Pointer (Architect/Design, subtask cap030-arch, 2026-12-14). ADR-0034: `render` registers one command per kind, so the envelope's `command` is `render <kind>` (decision 2, accepted). Each exposure share in `instruments=` is a JSON string (decision 1a, accepted), and its text is owner item D-030-1 (decision 1b, proposed). Decisions 1 to 7 below are unchanged.

## Context

- ADR-0007 fixes `data` for `context` (`data.pack`, `data.id`, `data.bytes`, `data.omitted`), and ADR-0017 decision 12 fixes it for `compute`. No ADR fixes it for `render`. Agents use text mode, where stdout is the block (ADR-0007 Output). ADR-0032 decision 1 gave `show` the same pattern: the text plus its id and its parameters.
- ADR-0017 decision 9 says what `compute` reports when no weight-based figure can be computed, and that BA/PM may change that default. Decision 15 "Text mode" says that, under `WEIGHTS_UNAVAILABLE`, `compute` prints one fixed concentration line and still prints the gap counts and gap lines. BA/PM wrote the block rules for CAP-030 (scope bullets "What each block shows" and "No weight-based figure", confidence medium).
- ADR-0003 step 4 and ADR-0010 make `BLOCK_STALE` an error at submit and, on "a later verify of a stored artifact", a warning. The registry gives each code one kind (`src/core/codes.ts`, ADR-0007; ADR-0011 gf-arch52 relies on it and rejected an error code in `warnings[]`).
- ADR-0007 gives `verify <artifact>` no flag. The Portfolio Analyst kit runs `capdesk verify '<draft>'` before it submits (`kit/roles/portfolio-analyst.md` step 5: "re-render a block it calls stale").
- ADR-0003 step 4 has `BLOCK_STALE` name "the core version that rendered the artifact (from the run manifest)". The manifest holds `core_version` (`src/core/run/manifest.ts`). ADR-0030 decision 5 checks a run id against `RUN_ID` before any path is built, decision 6 names `verify` among the later users of `readManifest`, and decision 11 records each stored artifact's content `hash` on its `artifacts[]` entry.
- ADR-0026 gf-arch15 reads "every file the caller names for a command to read as input" through one reader with a 1048576-byte cap (`readInputFile`, `src/core/book/input-file.ts`). Its list names `artifact submit`'s `<file>`, not `verify`'s.
- ADR-0007 (gf-arch17, gf-arch18) caps a check that lists one fault per item of a caller-named input at 200 errors, with `data.errors_total`. It leaves "the block checks of CAP-031" to a later Architect pass.
- A block re-renders from the book: the stored versions its refs name, `instruments.yaml`, and every prices file dated on or before its as-of (ADR-0017 decision 14). A 1 MiB artifact holds at most about 4,100 blocks: the smallest, an `unknowns` block with an empty body, takes about 253 bytes. This is computed from the ADR-0003 grammar, not measured.

## Decision

**1. (A-030-1) The `data` of `render --json` is `{kind, refs, body, block}`.**
- `block` is the whole block as text: the begin line, the body and the end line, each line ending in LF. Text-mode stdout is exactly these bytes and nothing else. Diagnostics go to stderr (ADR-0007 Output). So `--json` and text mode carry one render (library parity).
- `kind` is the block kind id, for example `weights`.
- `refs` is an object with one key per input ref in the begin line, and the value as written there (`sha256:<64 hex>`): `{instruments, policy, positions, prices}` for the six valuation kinds, `{unknowns}` for `unknowns`. The keys are the fixed ref names of the ADR-0010 table, not data, so ADR-0002 rule 3 holds, as for `compute`'s `inputs`.
- `body` is the begin line's `body` value, `sha256:` and the SHA-256 of the body bytes.
- `as-of` is not repeated: it is the envelope's `as_of`.
- The key set is the same on every exit 0, under `WEIGHTS_UNAVAILABLE` too. On exit 2, `data` holds no block: it is `{}`, or only what the failing read already returns, such as `data.missing` on a head's `FILE_MISSING` (as for `compute`, ADR-0017 decision 12).
- Later kinds (CAP-046) keep the four keys. Their `refs` hold their own refs, for example `base` for `changes`.
- Why: a JSON reader (a test, a library caller, an agent that uses `--json`) gets the refs without parsing the marker, for example to compare them with `compute`'s `data.inputs` (CAP-030 criterion 10). It follows `context` and `show`: the text plus its id and parameters.

**2. (A-030-2) What each block shows: the BA/PM rules are confirmed, with three additions.**
- **Confirmed.** The block-to-key map of CAP-030 ("What each block shows"): each figure is the `compute` `data` string for it, from `compute`'s code, and the markdown layout and fixed texts are the Tech Lead plan's. Under `WEIGHTS_UNAVAILABLE`, the five weight-based kinds (`weights`, `drift`, `caps`, `cash-buckets`, `concentration`) exit 0, the exclusion line stays when N < M, and `coverage` and `unknowns` do not change.
- **(a) A breach shows its limit.** A block that shows a breach type also shows the limit that type tests, from `compute`'s `limits`, with `compute`'s fixed text for a `null` limit (`not checked`):
  - `drift`: `drift_abs_pp` and `drift_rel_pct`;
  - `caps`: `position_max_at_market_pct`;
  - `concentration`: `sector_max_pct`, `country_max_pct` and `non_base_currency_max_pct`.
  - `cash-buckets` shows the bucket amounts, which are what the `cash_excess` breach tests.
  - Why: every check names the rule behind it (product invariant "Explainability"). A drift breach with no limit cannot be read. No figure is added: each limit is already in `compute`'s `data`.
- **(b) `concentration` under `WEIGHTS_UNAVAILABLE` also holds the fixed no-figure line.** So all five weight-based bodies hold it. The `concentration` body then holds each dimension's gap count and gap instrument ids, and no share. No body holds a limit or a breach line then, because nothing is judged (ADR-0017 decision 9). This matches `compute`'s text mode (ADR-0017 decision 15, "Text mode"), so the owner reads one rule in both places.
- **(c) Each warning goes with the kinds whose figures it concerns,** in `compute`'s order (ADR-0017 decision 12, "Warnings"):
  - the book gate's `OUT_OF_BAND_PENDING` warnings: every kind;
  - `EXCESS_LABELS_UNAVAILABLE`: `cash-buckets` only;
  - `WEIGHTS_UNAVAILABLE`: the five weight-based kinds only, exactly one, with `compute`'s message.
- Not an owner item. No figure is added, no input is refused, and ADR-0017 decision 9 leaves its default to BA/PM. These rules apply that default to blocks.

**3. (A-031-2) `verify` has two modes, and the CLI picks one from the artifact's bytes, not from a flag.**
- **The modes.** `submit` mode applies ADR-0010's submit rule: a moved derived ref or a re-render that differs is a refusal. `stored` mode applies its later-verify rule: the same conditions give a warning, and the re-render is skipped for a block whose derived ref moved.
- **The library** `verify` function takes the mode as an argument. `artifact submit` (CAP-033) always passes `submit`.
- **The CLI** `capdesk verify <file>` uses `stored` mode exactly when both of these hold:
  1. step 1 accepted the front matter `run`, and its manifest was read without a fault (decision 5);
  2. the SHA-256 of the bytes of the one input read (decision 6) equals the `hash` of an `artifacts[]` entry in that manifest (ADR-0030 decision 11).

  In every other case it uses `submit` mode. `data.mode` names the mode used (decision 7).
- **Why the bytes.** ADR-0003 and ADR-0010 give the later rule to "a stored artifact". The run's manifest records the exact bytes it stored, so the bytes decide, not the path.
  - A draft in `.capdesk/scratch/` is never a stored artifact, so the kit's draft check gives the same answer as `artifact submit`.
  - A stored artifact whose bytes were changed is no longer the stored artifact, so it is checked strictly. Fail closed.
  - A byte-identical copy of a stored artifact is that artifact, wherever it lies.
  - There is no flag, so an agent cannot choose the lenient mode for a draft.
  - `verify` already reads the manifest for the core version and the as-of (decision 5), so this costs no extra read.
- **Dependency.** `verify` reads `hash` from `artifacts[]`. ADR-0030 decision 11 says whichever of CAP-025 and CAP-033 builds first adds the key to the strict schema. If neither has merged when CAP-031 builds, CAP-031 adds it under the same rule (required, after `supersedes`). CAP-031 does not write it.
- **Accepted consequence.** A `strategy.md` that the owner later adopts (ADR-0024 decision 4) is not bytes a run stored, so `verify strategy.md` uses `submit` mode, and a moved derived ref there is a refusal. Whether an M0 `strategy` artifact holds computed blocks is `UNKNOWN - verify`: ADR-0010 requires blocks only in a `status-pack`.

**4. (A-031-1) PROPOSED, owner item D-31-1: two codes, `BLOCK_STALE` (error) and `BLOCK_OUTDATED` (warning).** Not accepted. Recommended: option A.
- **Option A (recommended).**
  - `BLOCK_STALE` stays as ADR-0003 and ADR-0026 (gf-arch14) use it: an error, exit 2. In `submit` mode it is a moved derived ref (`field` the ref name) or a re-render that differs (no `field`).
  - A new warning, `BLOCK_OUTDATED` (`kind: warning`, `exit: null`), is the same two conditions in `stored` mode. It has the same `file`, `line` and `field`. The result exits 0 when nothing else fails.
  - The text that changes: ADR-0003 step 4's last sentence ("a later `verify` of a stored artifact reports `BLOCK_STALE` as a warning") and ADR-0010's "On a later verify … a `BLOCK_STALE` *warning*" would name `BLOCK_OUTDATED`. FEAT-006's two rows that say "a `BLOCK_STALE` warning" follow (System Analyst). The registry rule does not change.
  - Why: it keeps the one-kind registry rule that every command, the CLI result check and the codes test share, as gf-arch52 kept it for `OUT_OF_BAND_PENDING`. `BLOCK_STALE` keeps the meaning it has in most places: a refusal at submit (ADR-0003, ADR-0010, ADR-0026 gf-arch14's table, CAP-031 criterion 2, and the kit's "re-render a block it calls stale").
- **Option B.** `BLOCK_STALE` alone, with both kinds. The registry's `Entry` gains a shape for a code that can be both. The CLI result check, the `docs/commands.md` kind column and `test/core/codes.test.ts` change for every command. That changes ADR-0007's one-kind rule (and the ADR-0011 line that relies on it) for one code, which gf-arch52 rejected for the same reason.
- **Impact either way.** Neither code is registered, and `verify` is not on main. No shipped output changes and no input is refused. CAP-031 cannot pin criterion 5 or register its codes until the owner answers. Its criteria name `BLOCK_OUTDATED` provisionally.
- **On yes (A):** the Architect writes the two sentences above into ADR-0003 and ADR-0010, marked with the owner's date, and CAP-031's provisional wording becomes final. **On B:** the Architect writes the registry change into ADR-0007, and CAP-031 renames the warning back to `BLOCK_STALE` and adds the registry shape to its scope (size grows).

**5. (A-031-3) The front matter `run`, the manifest read and the core version.**
- **Step 1's codes for the front matter.** A required key that is absent is `VALUE_MISSING`. A key that is present with an invalid value is `VALUE_INVALID`. Each has `file` (the argument as given), `field` (the key) and `line` (the key's line, when present). The `compliance-verdict` rule keeps `VERDICT_SUBJECT_INVALID` (ADR-0021). Front matter that does not parse, an alias included, is one `YAML_MALFORMED` with its line. It is parsed with `parseBook`, as an input policy file is (ADR-0001). These codes are registered already. The Tech Lead plan names each key's valid form from ADR-0006, ADR-0013 and ADR-0021.
- **`run`.** Absent: `VALUE_MISSING`, `field: run`. Not a string: `VALUE_INVALID`, `field: run`. A string that does not match `RUN_ID`, or names a run with no `runs/<id>/manifest.yaml`: `RUN_NOT_FOUND` with ADR-0030 decision 5's shape, message and hint, `field: run`, and the string in `data.run`. Each is a step 1 reason, listed with step 1's other reasons.
- **No path from an unchecked value.** The manifest is read only through `readManifest`, which checks `RUN_ID` before it builds a path (ADR-0030 decisions 5 and 6). No other front matter value builds a path in CAP-031 (NFR-14).
- **One manifest read.** It happens once, right after step 1's key checks, and only when `run` passed `RUN_ID`. At submit, `verify` uses the manifest that `artifact submit`'s group 2 already read under the lock. The read gives:
  - `core_version`, for `data.core_version` (decision 7), which is the core version that ADR-0003 step 4 names;
  - `as_of`, for step 3's one-as-of check (CAP-047);
  - `artifacts[]`, for the mode (decision 3) and for step 4's chain checks (CAP-048).
- **A manifest fault other than absence** is one of ADR-0030 decision 6's `FILE_MODIFIED` rows. It is a fault of the book, not of the artifact, so it ends `verify` as the sole error (decision 6, "Book read faults").
- **Where the core version goes.** It is book text, so it goes in `data`, never in a `message` (ADR-0007 gf-arch15). It is `null` when the manifest was not read. A `BLOCK_STALE` or the stale warning reads it from `data.core_version`.
- **gf-plan8's rule holds in effect.** Step 2 uses `run` only through the manifest: for the mode and the core version. When step 1 refused `run`, step 2 still runs, in `submit` mode, with `data.core_version` `null`. So step 2 always runs, and CAP-031 criterion 9 stands.

**6. (A-031-4) The input read, the error cap, the reasons per block and the re-render bound.**
- **The input read.** `verify <artifact>`'s positional is a file the caller names for a command to read as input, so ADR-0026 gf-arch15 covers it as written. It is read through `readInputFile` (`INPUT_FILE_UNREADABLE`, `INPUT_FILE_NOT_REGULAR`, `INPUT_FILE_TOO_LARGE`, 1048576 bytes) as the first of `verify`'s own checks (decision 7). A fault there is the only error. The bytes of that one read are the only bytes `verify` uses: for the hash in decision 3, the front matter, the blocks and the record references. This holds also for a path inside the book, because the caller names it and the core does not read it as a ledgered file of its own.
- **Reasons per block.** A block gives the reasons of its first failing step only, in the ADR-0003 order, with ADR-0010's derived-ref check between steps 3 and 4:
  1. one `BLOCK_MALFORMED`;
  2. else one `BLOCK_ALTERED`;
  3. else one `BLOCK_INPUT_MISSING` per stored ref that does not resolve, `field` the ref name;
  4. else one stale problem per derived ref that moved, `field` the ref name (`BLOCK_STALE` in `submit` mode, the decision 4 warning in `stored` mode);
  5. else, only when no derived ref moved, one stale problem with no `field` when the re-render differs.

  Each carries `file` (the argument) and `line` (the begin line's number). Its `message` is fixed text. Once the kind matches one of the registered kinds exactly, the message may name it with the code's own literal, as `BLOCK_ALTERED` names "the block kind" (CAP-031 criterion 1). No artifact byte is copied into a message.
- **The error cap.** The ADR-0007 gf-arch17 rule applies to `verify`'s artifact check, steps 1 to 5 together, with the input read before it, as gf-arch18 applied it to the policy check:
  - `errors[]` keeps the first 200 errors (`CHECK_ERRORS_MAX`) in step order, and in line order within a step;
  - `data.errors_total` is present on every result in which the check fails;
  - the text-mode cut line is the gf-arch42 line.

  Why: a 1 MiB artifact can hold tens of thousands of unpaired end markers or record tokens (ADR-0007, "Not ruled here").
- **Stale warnings are not capped.** In `stored` mode there is at most one per derived ref per block, so at most about 4,100 blocks times three refs. How large that output is in practice is `UNKNOWN - verify`, and CAP-031 records it. A cap is a later amendment if the measurement calls for one.
- **Book read faults.** These reads are faults of the book, not of the artifact:
  - the manifest, except absence (decision 5);
  - `instruments.yaml`;
  - the `prices/` listing and the prices files;
  - `unknowns.yaml`.

  The first such fault, in `compute`'s read order (ADR-0017 decision 14), ends `verify`. It is the sole error, exit 2, with `data` `{}`, and the artifact reasons found so far are dropped, as for `compute` and `render`. A stored ref that does not resolve to an intact version stays `BLOCK_INPUT_MISSING`, an artifact reason (ADR-0006 gf-arch22 item 4). At submit, step 2a refuses a hand-damaged ledgered file first (ADR-0011).
- **The re-render bound: once per render key.** A render key is a block's `as-of` with its stored refs (`policy`, `positions`, and later `base`).
  - For each distinct key, the book reads that rebuild the derived refs and re-render the blocks run once. All the blocks with that key share them.
  - `unknowns=` depends on no key and is rebuilt once per `verify`.
  - At most one key's figures are held at a time, and each parse is dropped before the next (NFR-15). Problems are still reported in line order.
  - So a status pack, which has one key, costs about one `compute`. The worst case is one key per block, about 4,100 keys. Its wall time is `UNKNOWN - verify`. CAP-031 records it and never asserts it. No NFR sets a time target (`perf_p95_ms` is `n/a`). A cap on keys is a later amendment, if the measurement calls for one.

**7. `verify`'s read class, order and `data`.**
- **A read.** Standalone `verify` takes no lock, writes nothing, adds no ledger entry and is allowed under `--profile readonly`. It takes one positional and the global flags. It takes no `--as-of`, because each block carries its own as-of and nothing reads the clock: `--as-of` is `FLAG_NOT_APPLICABLE`, `field: as-of` (ADR-0007). A wrong positional count is `ARGUMENT_MISSING` or `ARGUMENT_UNEXPECTED`.
- **Order.** First the ADR-0026 read order: usage, `NOT_A_BOOK`, the scan (its findings become `OUT_OF_BAND_PENDING` warnings), and the config check. Then the input read (decision 6). Then the artifact check, steps 1 to 5, listed together and capped (decision 6), with the manifest read after step 1's key checks (decision 5). A book read fault ends it (decision 6).
- **`data`.**
  - From the artifact check on, `data` holds `mode` (`submit` or `stored`), `run` (the front matter string, or `null` when it is absent or not a string) and `core_version` (the manifest's, or `null`).
  - It also holds `errors_total` when the artifact check fails (decision 6).
  - On a refusal before the artifact check, `data` is `{}`, except `{errors_total: 1}` after an input read fault (gf-arch17: "after an input file fault it is 1"). On a book read fault, `data` is `{}`.
- **Text mode.** The Tech Lead plan names the lines, each starting with fixed text. `core_version` is book text and goes through the value escape (ADR-0007 gf-arch15).

## Alternatives

- (A-030-1) **`data` is the block text alone (`{block}`).** Rejected. A JSON reader would parse the marker to get the refs, which the core already has.
- (A-030-1) **`data` is the parameters alone, with no text.** Rejected. `--json` would then not carry the output that agents place in artifacts.
- (A-030-2) **Keep BA/PM's "the first four bodies hold the fixed line" for `concentration`.** Rejected. A `concentration` body with gap lists and no line that says why no share is shown reads like a book with no shares. `compute`'s text already prints the line.
- (A-030-2) **Every warning on every kind.** Rejected. `WEIGHTS_UNAVAILABLE` on `coverage` would say a figure is missing from a block that shows none. BA/PM's criterion 12 already keeps it off `coverage`.
- (A-031-2) **A flag (`--stored` or `--submit`).** Rejected. An agent could pick the lenient mode for a draft, and the kit's draft check would then disagree with `artifact submit`.
- (A-031-2) **The mode follows the path (`reports/**` or `strategy.md` inside the book).** Rejected. A draft placed under `reports/` by hand would get the lenient mode, and a byte-changed stored file would too.
- (A-031-2) **CLI `verify` always uses `submit` mode.** Rejected. A stored artifact would then fail after every price added, which is the outcome ADR-0010 rejected ("Keep `INPUT_MISSING` for moved derived refs").
- (A-031-3) **A missing manifest ends `verify` like a book fault.** Rejected. A `run` that names no run is a fault of the artifact's front matter. Listing it with the other front matter and block reasons lets the agent fix all of them in one round.
- (A-031-3) **Put the core version in `BLOCK_STALE`'s message.** Rejected. It is book text, so it stays in `data` (gf-arch15).
- (A-031-4) **Re-render every block from scratch.** Rejected. A status pack would read every prices file nine times, and a 1 MiB artifact about 4,100 times.
- (A-031-4) **A cap on render keys now.** Not chosen. No measurement shows it is needed, and a real artifact has one key. It stays a later amendment.
- (A-031-4) **Cap the stale warnings too.** Not chosen. They are bounded by the block count and one per moved ref, and gf-arch17's count rule is written for errors. It is revisited if CAP-031's measurement calls for it.

## Consequences

- CAP-030 gains criteria for the `--json` `data` (decision 1), the limit lines and the warnings per kind (decision 2). Its criterion 12 reads "each of the five bodies" (decision 2 (b)).
- CAP-031 can pin criteria 2, 3 and 9 and add criteria for decisions 3, 5, 6 and 7. Criterion 5 and the registration of the warning code wait on D-31-1.
- `verify`'s re-render reuses CAP-030's render functions and `compute`'s read path, never a second builder (ADR-0017 decision 13). The render key grouping is the Tech Lead plan's design, and the plan names the seam a test uses to count reads.
- FEAT-006 (System Analyst) gains, on its next refresh, the two modes and the rule for picking one, `RUN_NOT_FOUND` for a front matter `run`, the input read, the error cap, and, after D-31-1, the warning code.
- NFR-15: `verify` parses at most what `render` parses for each render key, one key at a time. CAP-031 measures one artifact holding one block of each kind (criterion 10) and a 1 MiB artifact with one key. The many-key wall time is recorded, never asserted.

## Rollback

Neither command is on main. Before CAP-030 or CAP-031 merges, supersede this ADR. After they merge:
- Decision 1: change the `data` keys by amendment. Agents read text mode, and no book byte holds `render --json` output.
- Decision 3: a flag or a path rule replaces the hash rule in the CLI only. The library mode argument stays.
- Decision 6: the cap and the key grouping are constants and one loop in `src/core`. Changing them changes no stored byte.
- Decision 4 (if accepted as A): unregister `BLOCK_OUTDATED` and take option B. Stored artifacts hold no warning codes.
