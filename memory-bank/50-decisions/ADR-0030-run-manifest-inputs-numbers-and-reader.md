# ADR-0030: Run manifest inputs, run numbers and the manifest reader (CAP-024 A1 to A4)

## Status

accepted (2026-12-13, Architect/Design, subtask cap-024-arch, context `cap-024`). (cap-024-arch3) Decision 7 is accepted as **option A, approved by the owner on 2026-12-13** (owner item M1; context `owner-decisions`, note 20261213T124600Z-orchestrator-decision-7b655264). It answers the four design questions that the BA/PM Definition of Ready re-check left open for CAP-024 (note 20261213T101244Z-ba-pm-decision-1de2eab4; the ticket's Readiness entry `cap-024-ba`), routed by the Orchestrator (note 20261213T102000Z-orchestrator-decision-1031e482).

Map from question to decision:
- A1, the manifest's `prices` when a head is missing: decision 1.
- A2, what `run start` reads for `prices`, and where a read fault goes: decisions 2 and 3.
- A3, the `runs/<NNNN>` number when `runs/` cannot be listed: decision 4.
- A4, the manifest reader's code, the read bound and a write cap: decisions 5, 6 and 7 (decision 7 was owner item M1, approved as option A).

The two rules in decision 5 that the questions did not name are needed to make A4 answerable: the run id form (the reader builds a path from argv) and `RUN_NOT_FOUND` (CAP-024 criterion 4 names no code).

Amended 2026-12-13 (Architect/Design, subtask cap-024-arch2, context `cap-024`). Answers the two pre-dispatch questions of the CAP-024 Tech Lead plan (note 20261213T103705Z-tech-lead-decision-6c97434e), routed by the Orchestrator (note 20261213T125000Z-orchestrator-decision-4a6f0f44), and adds the step 2a clarification from BA/PM observation 20261213T102609Z-ba-pm-observation-330c65fe. Edits are marked "(cap-024-arch2)". Neither answer needs the owner: neither narrows what a command accepts, and no `run` command is on main.
- Q1, the manifest's `kit_version`: decision 8. It is the kit version the book's install record names, and `null` until a reader of that record exists. CAP-024 writes `null`.
- Q2, the ledger `run` on a run's own writes: decision 9. It is the run's id, so `WriteContext.run` widens to `string | null`.
- Step 2a: one bullet under decision 2 and one correction in Consequences. The read faults of decisions 2 to 6 are reached only when the ADR-0011 step 2a scan has nothing pending. A real unlistable folder or a hand-damaged file is refused first with `OUT_OF_BAND_PENDING`.
- Pointer lines go into the Status of ADR-0004 (decision 9), ADR-0006 and ADR-0008 (decision 8).

Amended 2026-12-13 (Architect/Design, subtask cap-024-arch3, context `cap-024`). The owner approved M1 as option A, verbatim "M1 option A" (note 7b655264), routed by the Orchestrator (note 20261213T124700Z-orchestrator-decision-ec49dd78). Edits are marked "(cap-024-arch3)". Decision 7 is rewritten as the accepted rule: which writers run the check, against which limits, in which order, what the refusal is, and what is written. Options B and C are kept as one "Rejected" line. The decision 3 build step, Consequences and Rollback follow. It was approved before CAP-024 was pulled, so BA/PM adds the criteria to CAP-024 (decision 7's own rule). No new code: the refusal is `VERSION_TOO_LARGE`.

Amends ADR-0006 ("Run manifest"), ADR-0013 (`RUN_NOT_OPEN` for an id that names no run), ADR-0017 decisions 13 and 14 (the run manifest as a caller of the selection read) and ADR-0026 (one new code and the `run start` group 5 order). Each gains one pointer line in its Status, and its own text is not edited. "Within the rules": nothing here refuses an input a shipped command accepts, because no `run` command is on main at f6997073.

## Context

- ADR-0006 lists the manifest field `prices`. ADR-0017 decision 13 says the field is built by the one selection builder. CAP-022 shipped that builder as `buildSelection` (`src/core/prices/selection.ts`). Its inputs are `base` (the policy's `base_currency`), `held` and `cashCurrencies` (from the position version), and the latest closes and rates on or before the as-of (`listPriceDates` and `readLatestPrices`, `src/core/prices/file.ts`).
- `compute` (`src/core/compute/command.ts`) refuses a missing head with `POLICY_HEAD_NONE` or `POSITIONS_HEAD_NONE`, both listed when both are missing (ADR-0026). So no `compute` result, rendered block or pack carries a `prices=` id from a book that lacks a head. ADR-0026 says `run start` with no heads is not refused, and the manifest records `null` for each missing version id. It says nothing about `prices`.
- ADR-0017 decision 14 fixes `compute`'s read order: `.capdesk/state.yaml`, the policy version, the position version, `instruments.yaml`, the `prices/` listing, then the prices files by date. The first fault is the sole error. `instruments.yaml` gives `compute` the sleeves. It is not a selection input.
- ADR-0026 "One failing check stops the command" fixes the step 3 groups for a write: 1 config, 2 run state (`RUN_OPEN`), 3 head, 4 flags the book makes required (`DISPATCH_REQUIRED`), 5 the change set, 6 the gate. Group 5 is "building and validating what would be written".
- CAP-082 (S80-1, Done) made a `policy/` or `positions/` folder that cannot be listed refuse the read and the next number, with `FILE_MODIFIED`, `file` the folder, and `the directory cannot be listed (<ERRNO>)`. `nextNumber` and `candidates` in `src/core/book/versions.ts` are typed to those two kinds. `listDir` in `src/core/book/read.ts` gives `missing`, `not-dir` or `unreadable`.
- ADR-0001 (gf-arch42, aliases row): a later reader of run manifests parses through `parseBook`, so it inherits the alias refusal and P4, "and the ADR that adds the reader names its code". ADR-0009 (gf-arch76) and ADR-0011 (gf-arch81) set the pattern for a non-version book file: the 16777216-byte read bound (`VERSION_FILE_MAX_BYTES`), then UTF-8, `parseBook` and the schema, each fault one `FILE_MODIFIED` with a fixed message. In those ADRs the matching write check was an owner item each time (P1, U1, W1), because it narrows what a writer accepts.
- `runs/**` cannot be adopted (ADR-0011). The M0 workflow names are `setup`, `update` and `status` (ADR-0028). Run ids are `<NNNN>-<workflow>`, sequential per book (ADR-0006).

## Decision

**1. `prices` with a missing head (A1).** The manifest's `prices` is `null` when its `policy` or its `positions` is `null`. Otherwise it is the selection id at the run's `as_of`, from the one builder.
- The rule as one invariant: `prices` is `null` exactly when `policy` or `positions` is `null`. A read fault never gives `null`. It refuses `run start` (decision 3).
- So criterion 7's fresh book records `policy: null`, `positions: null`, `prices: null`. A book with a policy head and no positions head records `prices: null`, and so does a book with a positions head and no policy head.
- With both heads present, `prices` equals `compute --as-of <as_of> --json`'s `data.inputs.prices` on the same book (CAP-024 criterion 12).

**2. What `run start` reads (A2, first half).** `run start` reads only what the selection needs, and only when both heads are present.
- Both heads present: the policy version, then the position version, then the `prices/` listing, then each prices file dated on or before the run's `as_of` in ascending date order. This is ADR-0017 decision 14's order without `instruments.yaml`. Each read uses the reader `compute` uses, with the same bound, P4 pass and fault messages. The prices files are chosen exactly as decision 14 chooses them, so a file dated after the as-of, or a name that is not a real date, is never opened.
- A head missing: no stored version and nothing under `prices/` is read. So a fresh book with a damaged or unlistable `prices/` still starts its setup run. (cap-024-arch2) That holds only once step 2a has passed (next bullet).
- (cap-024-arch2) **Step 2a comes first.** `run start`, `run finish` and the library additions are writes, so the ADR-0011 step 2a scan runs before every step 3 group. The scan reports each of the following as a blocking finding, and the write refuses with `OUT_OF_BAND_PENDING` before any check in this ADR runs (`src/core/book/scan.ts`, read at 9cfb405f by BA/PM, not run):
  - a real `prices/` or `runs/` folder that cannot be listed (`FILE_UNTRACKED`, `the directory cannot be listed (<ERRNO>)`, core dirs);
  - a prices file or manifest edited, placed or deleted by hand.
  - So the faults in decisions 2 to 6 are reached only when step 2a finds nothing pending. There are two such cases: a fault that comes after the scan (an errno on the command's own listing or read, or a race), and ledgered bytes that the reader refuses (a file written by another capdesk version, or a test fixture written with its ledger entry). The rules stay, as defence in depth behind the scan, and their criteria inject the fault at the seam or write it with its ledger entry. For the hand-made cases, the answer the user sees is `OUT_OF_BAND_PENDING`, as CAP-024 criterion 14 pins.
  - `run status` is a read. The read gate warns on a pending finding and still answers (ADR-0011), so its decision 4 and 6 faults are reached on a real folder or file too.
- `instruments.yaml` is not read. It adds no input to the id. Reading it would add a fault that cannot change `prices`.
- NFR-15: as in `compute`, each document is parsed, reduced and dropped before the next read. Only `base_currency`, the held set, the cash currencies, the latest close per held instrument and the latest needed rate per currency are kept.
- One read chain. The selection read is one shared core path, not a copy of `compute`'s. `compute`, `run start` and the later callers named in ADR-0017 decision 13 call it. The Tech Lead chooses its shape, for example moving `loadPolicy` and `loadPositions` out of `compute/command.ts` and adding a helper that runs `listPriceDates`, `readLatestPrices` and `buildSelection`. `compute`'s own read order and results must not change, `instruments.yaml` included.

**3. Where a read fault goes (A2, second half).** A fault in a decision 2 read **refuses** `run start`. Nothing is recorded in a manifest.
- It is a group 5 check (the change set), because the manifest is what `run start` writes and `prices` is one of its values. So the config check, `RUN_OPEN` (group 2) and `DISPATCH_REQUIRED` (group 4) all come before it.
- The result is the result `compute` gives for the same fault: one `FILE_MODIFIED` (or `FILE_MISSING` with `field` and `data.missing` for a head whose version file is gone), with the reader's message. It is the sole error, exit 2. Nothing is written: no `runs/` folder, no manifest, no ledger entry, no commit (NFR-10).
- `run start`'s group 5, in order. The first fault is the only error.
  1. The `runs/` listing and the next number (decision 4).
  2. `.capdesk/state.yaml` (the heads), with `readHeads`'s errors.
  3. Only if both heads are present: the decision 2 reads, which give the selection id.
  4. The manifest is built. (cap-024-arch3) Then the decision 7 write check runs on the built bytes, at the reserve limits: the byte check, then the parse-work check. Only when both pass is anything written.
- Why `runs/` comes first: it is the folder `run start` writes into. If the open-run check of CAP-025 and CAP-026 lists `runs/` as well, it reports the same fault earlier, in group 2, and the reported fault does not change when CAP-025 lands.

**4. The run number when `runs/` cannot be listed (A3).** Yes, the CAP-082 rule holds for `runs/`.
- `run start` lists `runs/` once. The next number is the highest `<NNNN>` among the entries whose name matches `^([0-9]{4,})-`, plus 1, padded to at least 4 digits. Every matching entry counts, whatever its kind and whatever follows the dash, so no number is given twice.
- A missing `runs/` holds no runs, so the number is `0001`. A `runs/` that is a link or not a directory (`listDir` `not-dir`) is also treated as empty, as in CAP-082. The writer's path check refuses the write through it (`src/core/book/paths.ts`). The Tech Lead confirms that case in the plan, as CAP-082 did.
- A `runs/` that exists but cannot be listed gives one `FILE_MODIFIED` with `file: runs`, no `field`, and the message `the directory cannot be listed (<ERRNO>)`, the CAP-082 text. No number is given. Exit 2, and nothing is written.
- Every other listing of `runs/` (`run status` with no id, and the CAP-025 and CAP-026 open-run check) follows the same rule. None of them treats an unlistable `runs/` as empty.
- `nextNumber` is typed to the version kinds. The Tech Lead decides whether to widen it or to add a run variant. Either way it uses `listDir` and the same message text.
- The book lock (ADR-0004) already serialises writers, so the listing and the write cannot race.

**5. Run ids and a run that does not exist (A4, needed to read a manifest).**
- **`--workflow`.** Its value must be one of the M0 workflow names: `setup`, `update` or `status` (ADR-0028). Anything else is `FLAG_VALUE_INVALID`, `field: workflow`, exit 2. That is a step 1 usage check, which reads only argv, like `FLAG_MISSING`. Later milestones add names by amending this list. Reason: the value becomes a folder name under `runs/`. Without the list, `--workflow a/b` would make `runs/0001-a/b/manifest.yaml`, which the writer's path rules accept.
- **The run id form.** A run id is `^[0-9]{4,}-(setup|update|status)$`. The `<id>` argument of `run finish` and `run status`, and the `--run <id>` flag, are checked against this form before any file is touched.
- **`RUN_NOT_FOUND` (new code).** An id that is not in that form, or whose `runs/<id>/manifest.yaml` is absent, names no run. The result is exit 2 with exactly one error, `RUN_NOT_FOUND`, `field: id` (`field: run` for `--run`), the given id in `data.run`, the message `the book has no run with this id` and the hint `list the runs with capdesk run status`. The message holds no argv text (NFR-14). This is CAP-024 criterion 4's code.
  - On `run finish` it is a group 2 check (run state), because it is the first check that needs the manifest. On `run status` it is the read's own first check, after the config check.
  - In the CAP-026 shared open-run check, an id that names no run gives `RUN_NOT_FOUND`, and a run that exists and is not open gives `RUN_NOT_OPEN`, as ADR-0013 says. No criterion pins `RUN_NOT_OPEN` for an unknown id today (CAP-025, CAP-026, CAP-033, CAP-050 all use a finished or abandoned run).
  - A manifest that git tracks and someone has deleted also shows up as the out-of-band scan's `FILE_MISSING` finding. On a write, step 2a refuses with `OUT_OF_BAND_PENDING` before group 2 runs. So `RUN_NOT_FOUND` does not hide a damaged book.

**6. The manifest reader and its read bound (A4).** Every reader of `runs/<id>/manifest.yaml` reads it the way ADR-0009 (gf-arch76) reads `unknowns.yaml`. It uses the book read (ADR-0004 gf-arch24, never through a link), with the bound 16777216 bytes (`VERSION_FILE_MAX_BYTES`, imported, never a second literal). Then it checks UTF-8, runs `parseBook` (aliases and P4 included, ADR-0001) and applies a strict schema.
- **The schema.** The ADR-0006 manifest fields with their amendments (ADR-0013, ADR-0020, ADR-0021, ADR-0025), unknown keys refused, and `run` equal to the folder name `<id>`. The Tech Lead writes it in zod from those ADRs.
- **Faults.** Each fault is one error with `file: runs/<id>/manifest.yaml`, no `field` or `line`, the existing `FILE_MODIFIED` hint, and one of these fixed messages:

  | Fault | Code | Message |
  |---|---|---|
  | absent | `RUN_NOT_FOUND` | decision 5 (no `file`) |
  | not a regular file | `FILE_MODIFIED` | `the run manifest is not a regular file` |
  | larger than 16777216 bytes, never decoded or parsed | `FILE_MODIFIED` | `the run manifest is larger than 16777216 bytes` |
  | cannot be read | `FILE_MODIFIED` | `the run manifest cannot be read (<ERRNO>)` |
  | not UTF-8 | `FILE_MODIFIED` | `the run manifest is not valid UTF-8` |
  | over the parse-work budget | `FILE_MODIFIED` | `the run manifest needs more parse work than the limit allows` |
  | does not parse (an alias included) | `FILE_MODIFIED` | `the run manifest is not valid YAML` |
  | fails the schema | `FILE_MODIFIED` | `the run manifest does not fit the manifest schema` |

- **Where.** It sits at the check that first needs the manifest. That is group 2 for `run finish` and for a library addition to an open run, and the read's own first check for `run status`. The fault is the sole error, and nothing is written.
- **Who.** `run finish`, `run status` and the CAP-024 library additions first. Later readers (`run abandon`, the open-run check, the pinned profile, `artifact submit`, `verify`) use the same reader.
- `<id>` in `file` has passed the decision 5 form, so `file` is a book-relative path with no argv text beyond that form (ADR-0007 gf-arch24).

**7. A write check on the manifest writers (A4). (cap-024-arch3) Accepted: option A, approved by the owner on 2026-12-13 (M1, note 7b655264).** Why: decision 6's read bound alone would let the core write a manifest that its own reader refuses (the CAP-072 principle, broken). A manifest grows from argv text (`--harness`, later `--reason`) and from entries copied from agent-written artifacts (verdict `reasons`, `items`). How likely a real run is to reach the limits: `UNKNOWN - verify`. No measurement exists. The rule follows ADR-0006 "The write cap" and its parse-work check, with the reserve below.
- **The limits.** Two tiers, each a pair of a byte limit and a parse-work limit. A manifest at exactly a limit is accepted. Only one above it is refused, as in ADR-0006.
  - **Full:** 16777216 bytes (`VERSION_FILE_MAX_BYTES`) and 144179200 parse work (`PARSE_WORK_MAX`), both imported, never a second literal.
  - **Reserve:** 15728640 bytes (`VERSION_FILE_MAX_BYTES` − 1048576) and 135168000 parse work (`PARSE_WORK_MAX` − `PARSE_WORK_MAX` / 16). Each is defined once, derived from the imported constant. The Tech Lead names the two constants and their place.
- **Which writer uses which tier.** A writer is a core function that writes `runs/<id>/manifest.yaml`. Each writer states its tier. A CLI command inherits the tier of the writer it calls.

  | Writer | Built in | Tier |
  |---|---|---|
  | `run start` (`startRun`, the manifest it creates) | CAP-024 | reserve |
  | the library additions (`addToRun`: packs or roles, artifacts, proposals, verdicts) | CAP-024 | reserve |
  | `run finish` (`finishRun`), the CAP-025 finish outcome included | CAP-024 | full |
  | `run abandon` | CAP-025 | full |
  | each CLI caller of the additions (`context --run`, `artifact submit --run` and the rest, CAP-026 and after) | later | reserve, through `addToRun` |

  - So CAP-024 builds the check and calls it from all three of its writers. The additions are in CAP-024 as library functions with no CLI caller, so they get the check now, not with their callers. CAP-025 calls the same check from `run abandon` at the full tier. Its finish outcome goes through `finishRun`, so it inherits the full tier with no new call.
  - A later writer that does not go through these functions calls the same check and states its tier by amendment here. A writer that adds to an open run uses the reserve. A writer that closes a run uses the full limits.
- **One check.** The core has one function that takes the built manifest bytes and a tier and gives a refusal or nothing. It runs the comparisons of ADR-0006 "The write cap" with `parseWork` (`src/core/model/yaml.ts`), never a second table. Its limits can be made smaller in tests, as the `Limits` option of `prices set` does (`src/core/prices/set.ts`). Name and place are the Tech Lead's call.
- **The order.** In every writer:
  1. Every earlier check passes. For `run start` that is steps 1 to 3 of decision 3's group 5. For `run finish` and an addition it is the group 2 manifest read (decisions 5 and 6).
  2. The writer builds the new manifest's bytes with `stringifyBook`. These are the exact bytes it would write.
  3. **The byte check:** the length of those bytes against the tier's byte limit.
  4. **The parse-work check:** `parseWork` on those bytes against the tier's parse-work limit. It runs only when the byte check passed, so a manifest over both limits gets the byte message only.
  5. Only when both pass does the writer write. There is no dry run on the CAP-024 run commands. A writer that gains one runs the same check there and refuses the same way.
  - The check is the last check before the write. Nothing in CAP-024 runs after it (the plan drops the re-read after the write).
- **The refusal.** Exit 2 with exactly one error, `VERSION_TOO_LARGE`. It has no `file`, `line`, `field` or `data`, as in ADR-0026 for the other `VERSION_TOO_LARGE` emitters. The messages are fixed text plus the limit number, taken from the constant (NFR-14):
  - byte check: `the new run manifest would be larger than <limit> bytes`, where `<limit>` is the tier's byte limit (15728640 for `run start` and the additions, 16777216 for `run finish` and `run abandon`);
  - parse-work check: `the new run manifest would need more parse work than the read limit allows`, for both tiers;
  - hint, for both: `a run manifest holds one run's records; finish or abandon this run and start a new one`.
- **Nothing written** (NFR-10). On a refusal the book is byte-identical to before. `run start` creates no `runs/<id>/` folder and no manifest. `run finish` and an addition leave the manifest's bytes unchanged. No writer adds a ledger entry or a commit, and git `HEAD` does not move.
- **Why the reserve.** A run that is full can still be closed. A manifest that the reserve check let through is at most 15728640 bytes and at most 135168000 parse work. `run finish` and `run abandon` then have 1048576 bytes and 9011200 parse work of room before the full limits. In CAP-024, `run finish` adds `finished_at` and changes `status`, a few dozen bytes. So the one-open-run rule (ADR-0013) cannot lock the book for good through a manifest the core wrote.
  - Two limits on that, stated for CAP-025. (a) The CAP-025 finish outcome copies verdict reasons into `outcome_reasons[]`, so `run finish` can grow a manifest by more than the reserve and be refused. `run abandon` is then the way out. (b) `run abandon --reason` adds argv text. The reserve holds it only if the reason as written stays under 1048576 bytes and 9011200 parse work. Escaping can make a raw character up to 6 bytes (ADR-0006 gf-arch42, U+007F), and how long one argv value can be differs by platform (`UNKNOWN - verify`). Whether `--reason` needs a length rule is CAP-025's design question, not CAP-024's.
- **A manifest the core did not write.** One above the full limits, by hand or from another version, is refused by the decision 6 reader before any writer builds bytes. Step 2a refuses a hand-made one first. Decision 7 does not change that.
- **Rejected:** option B, one cap at the full limits on every manifest write. Residual: a manifest near the limit may refuse `run finish` and `run abandon` alike. `runs/**` cannot be adopted, so that run stays open and every `run start` gives `RUN_OPEN`. Option C, no write check. Residual: the core can write a manifest its reader refuses, and the next read of that run fails, with the same lock-out.
- Approved before CAP-024 was pulled, so BA/PM adds the criteria to CAP-024, not a follow-up ticket (Consequences).

**8. (cap-024-arch2) Where `kit_version` comes from (CAP-024 Q1).** The manifest's `kit_version` is the version of the kit **installed in the book**. That is the kit version that `adapter generate` records in `.capdesk/install.json` (ADR-0005 rule 5), not the version of the running package.
- Why: design §12.4 "Kit placement" says the kit is installed into the book and its version recorded in every manifest, "so a book is pinned to the kit version it last ran with" (FEAT-034). The agents in a run read the generated adapter files and `.capdesk/kit/` (ADR-0005), which `adapter generate` and `update` write. After a capdesk upgrade with no `update`, the package's `kit/` and the book's copy differ. The package version would then name a kit the run did not use.
- **The type is a string or `null`.** `null` means the book holds no install record that names a kit version. Design §9.5 records "harness and model where known", and `model` and `harness` already use `null` this way.
- **In CAP-024 the value is always `null`, and `run start` reads nothing for it.** `.capdesk/install.json` is written by CAP-041, which is not built. Its kit-version key is not named yet (ADR-0005 gf-arch26: "CAP-041 names the kit version, core version and harness keys"). So there is no key to read, no new read, and no new fault in `run start`'s group 5 (decision 3 is unchanged).
- **One source.** The core has one function that gives the book's kit version, as a string or `null`. Every writer of a `kit_version` field calls it: the run manifest (CAP-024) and the pack front matter (ADR-0008, CAP-026). In CAP-024 it reads nothing and gives `null`. The Tech Lead chooses its name and place.
- **When the install record names the key**, an amendment here (with CAP-041, or a ticket after it) makes that one function read it. That amendment also rules what a present but unreadable or misshapen `install.json` gives `run start`. Doctor reports it as `INSTALL_DRIFT`, which never blocks a write (ADR-0004, ADR-0011). The choice is a refusal, or `null` with doctor's finding as the signal. It is not decided here, because the reader, its bound (ADR-0004 gf-arch35: 65536 bytes) and its key do not exist yet. A stored `null` from before that change keeps its meaning: no install record named a kit version when that run started.
- `core_version` is unchanged: the package version, from the one reader the CLI's `version` command uses (`src/cli/commands.ts`). It names the code that ran. `kit_version` names the instructions the agents read.

**9. (cap-024-arch2) The ledger `run` on a run's own writes (CAP-024 Q2).** The ledger entry of every write made in a run's name carries that run's id in `run`. Every other entry carries `null`.
- `run start`: the id it creates (`<NNNN>-<workflow>`, decision 4), in the same entry that writes `runs/<id>/manifest.yaml`.
- `run finish` and each library addition (packs, artifacts, proposals, verdicts): the id of the manifest they change. That id passed the decision 5 form and was read by the decision 6 reader before the write.
- Later tickets follow the same rule: `run abandon` (CAP-025), and `context --run`, `artifact submit --run` and a gated write given `--run` (CAP-026 and after), carry the `--run` id. `ledger adopt` keeps `run: null` (ADR-0024 decision 4). `init` and every command with no run keep `null`.
- Why: ADR-0004 already defines the field as "run id or `null`". Its example entry is a `positions import` with `run: "0003-update"`. ADR-0024 decision 4 records `run: null` for adopt as the exception during a run. ADR-0012 takes an approval's `run` from this field. So a run's id belongs on the entries that make up the run, and the one that opens it is one of them. With `null` on `run start`, the ledger could not tell which entry opened which run without parsing `files[].path`.
- **Code.** `WriteContext.run` in `src/core/book/writer.ts` widens from `null` to `string | null`. Every existing caller passes `null`, so none changes. The ledger reader and every rule on the chain already take a string or `null` (ADR-0004: "`run` is a string or `null`"; `src/core/book/ledger.ts`). There is no new check, code, message or stored field. The writer does not check the form of the value, because only the core sets it, from an id that has already passed decision 4 or decision 5.
- Nothing reads the field to decide anything in M0. The artifact chain and the gate read the manifest, not the ledger (ADR-0011 gf-arch6, ADR-0023). It is audit and trace data (NFR-03).

## Alternatives

- (A1) **The empty selection's id when the positions head is missing.** With no positions, `held` and the cash currencies are empty, so the selection is `{"closes":[],"fx":[]}` whatever the base, and its id can be computed. Rejected. `compute`, blocks and packs refuse the same book (`POSITIONS_HEAD_NONE`), so no artifact can carry that id, and the manifest would hold an id nothing can match. The rule would also split by which head is missing, because without a policy the needed rates are undefined. `null` keeps one invariant.
- (A1) **A sentinel string such as `none`.** Rejected. ADR-0026 already uses `null` for a missing version id, and `null` is the form a YAML reader cannot mistake for an id.
- (A2) **Record the fault in the manifest (`prices: null` plus a reason) and start the run.** Rejected. Every later `compute`, `render` and `verify` in the run reads the same files and fails closed (ADR-0017 decision 14), so the run could produce nothing. It would also make `null` ambiguous between "no heads" and "damaged file". The remedy, restoring the file or adopting a prices edit, needs no run.
- (A2) **Read the whole `compute` order, `instruments.yaml` included.** Rejected. The master is not a selection input, so a damaged master would refuse a run whose `prices` it cannot change. The cost is one asymmetry: on a damaged master, `compute` refuses and `run start` succeeds. `compute`'s refusal stays the signal.
- (A2) **Put the read fault right after the config check, before `RUN_OPEN`, as `adapter generate`'s target check sits.** Rejected. It would be a second exception to the group order, and it would read every prices file before `RUN_OPEN` or `DISPATCH_REQUIRED`, both cheap refusals. Group 5 costs at most one extra retry on a book that is already damaged.
- (A2) **Read the version files even when only one head is present, to check they are intact.** Rejected. Their contents feed nothing in the manifest when `prices` is `null`. `doctor` and the scan already check the book.
- (A3) **Treat an unlistable `runs/` as empty.** Rejected. It is the S80-1 fault itself: a second `0001-<workflow>` folder, and an ambiguous run id.
- (A4) **`FILE_MISSING` for an absent manifest.** Rejected. It treats a mistyped id as a damaged book, and its hint ("restore it from git") misleads. A deleted tracked manifest is still reported by the scan (decision 5).
- (A4) **`RUN_NOT_OPEN` for an id that names no run.** Rejected. `run status` reads finished runs, so "not open" is the wrong answer for it, and the hint (start a run) does not help with a typo.
- (A4) **No `--workflow` list, escape the value into the folder name instead.** Rejected. That is a second name grammar that every reader must undo. Three names cover M0.
- (cap-024-arch2, Q1) **The package version as `kit_version`** (Tech Lead option a). Rejected. It equals `core_version`, so it adds nothing. After an upgrade with no `update`, it names a kit the agents did not read, which is a false trace value (NFR-03). Its one gain, a non-null value in M0, rests on that coincidence.
- (cap-024-arch2, Q1) **Read `.capdesk/install.json` in CAP-024** (Tech Lead option c). Not now. No key for the kit version is named yet, so the read would be deciding CAP-041's file format inside CAP-024. It would also add a read, a bound and a fault rule to `run start` for a file that no capdesk command writes yet. Decision 8 keeps this as the target and puts the read in the amendment that comes with the key.
- (cap-024-arch2, Q1) **Refuse `run start` when no install record exists.** Rejected. ADR-0005 rule 7 puts `adapter generate` before setup, but nothing has made the install record a precondition. A refusal would also block every terminal `run start` in tests and on a book with no adapter.
- (cap-024-arch2, Q2) **`run: null` on `run start`, `run finish` and the additions** (Tech Lead option a). Rejected. It keeps the type as it is, but it splits the rule: a `positions import --run` entry would carry the id while the entries that open, fill and close the run would not. It also contradicts ADR-0004's example of a run-scoped entry.
- (cap-024-arch2, Q2) **The id on additions and `run finish`, `null` on `run start`.** Rejected. The run exists from the entry that writes its manifest, so that entry belongs to it. One rule, "a write in a run's name", is easier to test and to read back.

## Consequences

- CAP-024 (BA/PM folds these in, then re-checks):
  - criterion 7 gains `prices: null`, plus a case on a fresh book whose `prices/` cannot be listed, which still exits 0. (cap-024-arch2) The listing fails at the seam, after step 2a. A real unlistable folder gives `OUT_OF_BAND_PENDING` first (decision 2, "Step 2a comes first"). The same holds for every read-fault, listing and reader case below. One criterion each covers a policy head with no positions head and a positions head with no policy head.
  - one criterion for a read fault with both heads: a damaged prices file dated on or before the as-of gives exit 2, the same single error as `compute`, and the book unchanged. A damaged file dated after the as-of gives exit 0.
  - one criterion for the order: a damaged prices file and no `--dispatch` under `auto` gives `DISPATCH_REQUIRED` only.
  - one criterion for an unlistable `runs/` that holds `0001-status`: exactly the decision 4 error, no `0001` and no write. The same non-root and errno-seam fixtures as CAP-082.
  - criterion 4 names `RUN_NOT_FOUND`. One more case for a malformed id: `run finish ../x` touches no file.
  - one criterion for `--workflow` outside the list: `FLAG_VALUE_INVALID`, `field: workflow`.
  - one criterion for the reader table: each fault of decision 6 on `run finish` and on `run status`.
  - Size: `UNKNOWN - verify`, BA/PM's call. The reads reuse CAP-022's readers, but the cases above add tests, and NFR-15 adds one measurement.
  - (cap-024-arch3) Decision 7 comes into CAP-024. The "Out of scope" line on the write check goes, and BA/PM adds criteria. The cases a criterion needs:
    - an addition whose built manifest is 15728641 bytes or more: `VERSION_TOO_LARGE` only, the byte message naming 15728640, the book byte-identical (manifest bytes, ledger, `HEAD`);
    - the reserve's point, at the real constants: one open run whose stored manifest is at most 15728640 bytes and so close to it that `run finish` builds more than 15728640 bytes, written with its ledger entry so step 2a finds nothing pending. An addition that takes it above 15728640 bytes is refused as above. `run finish` on the same run then exits 0 and writes a manifest above 15728640 bytes;
    - `run finish` whose built manifest is 16777217 bytes or more: `VERSION_TOO_LARGE` only, the byte message naming 16777216, the book byte-identical;
    - the parse-work message for each tier, and a manifest over both limits giving the byte message only;
    - `run start` refused by the check: no `runs/<id>/` folder, no manifest, no ledger entry, `HEAD` unchanged.
    - Argv alone cannot make a fresh manifest reach 15728640 bytes, so the `run start` case and the parse-work cases may use the smaller test limits of the one check. Which cases use the real constants and which the test limits is the Tech Lead's call, except the reserve's-point case above. A boundary case at exactly a limit (accepted) belongs with each tier.
    - Size: BA/PM's call, after a Tech Lead plan delta.
- (cap-024-arch3) Registry and docs for decision 7: no new code. `VERSION_TOO_LARGE` keeps its registry entry (`error`, exit 2). In `docs/commands.md` the codes-table Commands cell gains `run start` and `run finish` (CAP-025 adds `run abandon`). The messages and the hint go in the `run` section, as ADR-0026 did for `prices set` (gf-arch81). There, no `VERSION_TOO_LARGE` pin in `test/core/codes.test.ts` moved. Whether that holds again is `UNKNOWN - verify` for the Tech Lead. A moved pin is one more E-line for the owner to sign.
- (cap-024-arch3) CAP-025: `run abandon` calls the decision 7 check at the full tier. BA/PM adds its criteria at CAP-025's next Ready check, together with the two limits in decision 7 "Why the reserve" (finish outcome growth, and whether `--reason` needs a length rule).
- CAP-025 and CAP-026: the open-run check and `run abandon` use the decision 6 reader and the decision 4 listing rule. CAP-026's shared check gives `RUN_NOT_FOUND` for an unknown id. BA/PM aligns those tickets. This ADR edits no ticket.
- Registry and docs: `RUN_NOT_FOUND` goes into `src/core/codes.ts` and `docs/commands.md` with CAP-024.
- NFRs:
  - NFR-15 applies to `run start` by its own text ("every command that parses a stored version"). `run start` parses a subset of `compute`'s files in the same order with the same loaders. The Tech Lead names the measurement, and may reuse CAP-022's harness. P4 covers the manifest read.
  - NFR-10: every refusal here writes nothing.
  - NFR-14: every message is fixed text plus an errno. (cap-024-arch3) Decision 7's byte message holds a limit number, taken from the constant, and no argv text.
  - (cap-024-arch3) NFR-15: decision 7 makes every manifest the core writes at most 16777216 bytes and at most `PARSE_WORK_MAX`, so the decision 6 read of such a manifest is a read of a file the core writes. The check itself is one lexer pass over bytes the writer already holds. Peak heap of `run finish` or an addition on a manifest near the limit is not measured (`UNKNOWN - verify`). Whether the T6 heap child gains that case is the Tech Lead's call.
  - NFR-03: unchanged.
  - Owner of each, as recorded: tech-lead. Security/NFR checks them at the gate.
- `prices` moves only when the selection's files move (ADR-0017 decision 13). A rerun of `run start` after a close dated later than the as-of gives the same id (criterion 12).
- (cap-024-arch2) Decisions 8 and 9, for CAP-024. These are plan changes that the Tech Lead plan picks up, and no criterion changes:
  - the manifest schema has `kit_version` as a string or `null`, and `run start` writes `null` from the one source of decision 8;
  - `WriteContext.run` is `string | null`, and `run start`, `run finish` and the additions pass the run id.
  - BA/PM may add a criterion clause when it next touches the ticket: criterion 1's ledger entry has `run: "0001-status"`, and the manifest has `kit_version: null`. Otherwise the golden manifest fixture and the T5 tests pin them.
- (cap-024-arch2) CAP-026 (packs): the pack front matter's `kit_version` comes from the same source, `null` until the install record names it. CAP-025 (`run abandon`) and CAP-026 (`context --run`) carry the run id in the ledger `run`. BA/PM aligns those tickets at their next Ready check.
- (cap-024-arch2) CAP-041: when it names the install record's kit-version key, the decision 8 amendment comes with it, and the trace gains the value. Until then every manifest and pack records `kit_version: null`. That is a known gap in the NFR-03 trace, and it is stated, not hidden.

## Rollback

Decisions 1 to 6 are code, and no stored file exists yet, because no `run` command is on main. Changing decision 1 after manifests exist would change what a stored `prices: null` means, and every stored manifest would need re-reading. Do it only by amendment here, before M0 ships. `RUN_NOT_FOUND` is one registry row and one test set. Removing it puts criterion 4 back to "names the id" with no code. The `--workflow` list is one usage check. Removing it lets argv text into `runs/` folder names. (cap-024-arch3) Decision 7 is owner-approved (option A), and it comes in with CAP-024. Removing it, or dropping the reserve to option B, needs the owner. Without it the core could write a manifest its own reader refuses. A refusal writes nothing, so removing the check changes no stored file. Changing a limit later changes only which future writes are refused. (cap-024-arch2) Decision 8: going from `null` to the install record's value is the planned forward step, and stored `null`s keep their meaning. Going back to the package version later would make old and new manifests mean different things by one field name. Do not do it. Decision 9: before M0 ships, going back to `null` is one type change and one value per command. After that, stored entries already carry ids. The field is audit data only and no check reads it, so a change would need only an amendment here, not a migration.
