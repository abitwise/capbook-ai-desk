---
id: 20261206T122019Z-compliance-officer-observation-aa257dc4
kind: observation
by: compliance-officer
at: 2026-12-06T12:20:19.490Z
verified_by: 
confidence: high
refs:
  - CAP-017
  - CAP-029
  - CAP-050
  - CAP-068
  - CAP-069
  - ADR-0008
  - R-017-1
  - 182f3d4427390438c2d0d2224673db3ac164557f
  - 20261206T122016Z-compliance-officer-observation-9b3cf04b
  - 20261206T121602Z-security-nfr-observation-c1743028
  - 20261129T113735Z-orchestrator-decision-3ee4e62d
supersedes: 
seal: sha256:26df523f56054d87733145f84d3b2594adf30e484eeba95882bcf9c49806fd40
---

Compliance Officer, subtask cap-017-compliance, 2026-12-06. Gaps, the answer to the ticket's open UNKNOWN, the owner item and the trace line for CAP-017 at candidate 182f3d4427390438c2d0d2224673db3ac164557f. The classification, data flow and controls are in the companion Compliance observation in this context. With compliance_regime [], every item here is ADVISORY. None is a missing required control. Nothing is BLOCKED.

## Trace
- Compliance result: PASS_WITH_RISKS, ADVISORY (no regime). No blocking gap.
- Data class: CONFIDENTIAL personal financial data of the owner. Account ids may be real account numbers. They are stored in plaintext in `positions/` and now in `imports/<id16>.csv`, byte for byte, immutable, in git history.
- Security/NFR's hand-off (c1743028, "Compliance Officer check or the owner's waiver") is met by this check.

## The ticket's UNKNOWN - verify: "whether a stored run artifact can quote a dry-run result". ANSWERED.
- At 182f3d4: NO.
  - CAP-017 has no `--run`. No code at this SHA writes under `runs/`: `git grep runs/ -- src` finds only the adopt refusal (adopt.ts:116), the init directory list and the scan list.
  - A dry run writes 0 bytes (NFR-10, QE and Security probes). Its result goes only to stdout and stderr.
  - The file argument as given appears only in the `retry_command` and `map_command` of a row-check refusal. That is output, never stored. A passing dry run's `data` (head, id, positions, cash, diff) holds no path.
  - The ledger line and the commit message hold no file name (criterion 26 test; commit text is `capdesk: <command>`).
- By design, later: YES.
  - ADR-0008 "Storage": with `--run <id>`, a pack is written to `runs/<id>/packs/<role>.md`, ledgered. CAP-029 makes "the dry-run result (parsed rows, diff, unmapped rows, mapping additions)" a required section of the Bookkeeper pack.
  - CAP-050 stores the proposal bytes under `runs/<id>/proposals/` (in IMMUTABLE).
  - So once CAP-029 and CAP-050 land, a dry-run result is stored permanently in the book and its git history, and is read by the model provider. Holdings and account ids there are the same class as the version, so that part adds nothing new.
  - The new item is the file argument as given. If the pack keeps `data.unmapped[]` with its commands, or `retry_command`, then a path such as a home directory plus a statement file name with the owner's name or account number becomes permanent book content.
  - Whether CAP-029's "unmapped rows" can exist at all, given that CAP-050 criterion 4 records nothing for a refused dry run: UNKNOWN - verify, for CAP-029's planner.

## Gaps (all LOW or advisory)
- CC-017-1, the forward condition from the answer above. ADVISORY, new. Owner: BA/PM, placed in CAP-029 (with CAP-050 in view). Deadline: CAP-029's Tech Lead plan.
  - The plan states which dry-run `data` keys the Bookkeeper pack stores.
  - If it stores `retry_command`, `map_command` or `add_command`, or anything else that holds the file argument as given, it states so.
  - The CAP-068 privacy page then names "the file name and path you pass to an import" among the permanent run content. CAP-068's step 2 trigger, "a new kind of book content in a context pack", already catches this, but only once CAP-068 is Done. Both tickets are in Backlog.
- CC-017-2. C1 now covers `imports/` in practice. LOW, already accepted (3ee4e62d). Owner: CAP-068, BA/PM. Deadline: before the M0 release (unchanged).
  - CAP-017 is the first writer of `imports/`. Each approved import adds a permanent, plaintext, unescaped copy of one account's rows, including the account id, to the book's git history.
  - CAP-068 scope sections 2 and 3 already name raw import files and account numbers. No ticket change is needed.
  - Precision for CAP-068's wording, which is optional: the stored file holds only the 9 allow-listed columns and one account's rows, not "whatever the broker export held". It can also hold non-deciding `isin` and `symbol` cell text that the version does not keep.
- CC-017-3. C4, file modes, now reaches `imports/`. LOW, already accepted. Owner: CAP-069, BA/PM then the Architect. Deadline: before the M0 release (unchanged).
  - The raw file is created through writer.ts:192 `openSync(temp, "wx")`, so its mode is 0666 minus the umask, usually 0644. Other local users on a shared host can read it.
  - CAP-069 already lists the `imports` directory. No ticket change is needed.
- CC-017-4. Free text in the stored raw file through non-deciding identifier cells. INFO, no action.
  - A non-deciding `isin` or `symbol` cell that matches nothing in the master passes the ADR-0014 agreement rule (cap-017-arch). It is stored only in `imports/`, never in the version, a message or the ledger. The 1 MiB read bounds it.
  - Its exposure is the same as CC-017-2, so it rides with CAP-068.
- R-017-1 (Security, LOW, the `--account` value in the CASH_NEGATIVE message): compliance view only. It adds no new data class, because the same value is already in `data`, `retry_command` and the stored version. I agree with LOW.

## Needs the owner (one item, non-blocking)
- Question: accept, for M0, that once CAP-029 and CAP-050 land, a stored run record or pack can hold an import's dry-run result, including the import file's name and path as passed, permanently in the book's git history and visible to the model provider?
- Recommended default: ACCEPT as LOW and advisory, with CC-017-1 as the condition. BA/PM adds a line to CAP-029 so its plan states the stored keys, and CAP-068 names file names and paths among the permanent run content.
  - Why: it is the owner's own data in the owner's own private repository, and no regime is set.
  - The Orchestrator may record this under the owner's standing delegation for low items (ecadf64c, as applied in 3ee4e62d). Risk owner: Olger Oeselg.
- Alternative: CAP-029 keeps the file argument out of the stored pack, for example by storing the unmapped rows without the commands. That is a CAP-029 design choice and does not touch CAP-017.

## Unchanged, carried
- Legal: whether data-protection law applies if capdesk is ever run for anyone but the owner. A named human must answer this first (Olger Oeselg). Not answered here.
- C2 (an absolute path in an INTERNAL_ERROR on stderr): LOW, accepted, unchanged. Security d3275519 section 4 closes only its line-break half (S1, CAP-065: stack lines are labelled and escaped). Whether a path can still appear is unchanged by CAP-017, and no holding value travels that way.
- C3 holds: the store TypeError is fixed text (Security d3275519, "Other surface checked").
- C5's `source` rule is met (criterion 26).

## Board (recommendation only; this task edits no board)
The Compliance hand-off is done. The ticket can leave In Security/NFR once the owner's name is on R-017-1 and R-017-2 (Security c1743028) and on the item above. Each may be recorded under the low-item delegation. The In UAT hold until CAP-123 is on local main stands.
