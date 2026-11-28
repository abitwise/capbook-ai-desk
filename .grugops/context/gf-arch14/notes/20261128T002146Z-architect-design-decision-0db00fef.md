---
id: 20261128T002146Z-architect-design-decision-0db00fef
kind: decision
by: architect-design
at: 2026-11-28T00:21:46.491Z
verified_by: 
confidence: high
refs:
  - ADR-0018
  - ADR-0026
  - ADR-0001
  - CAP-020
  - FEAT-003
  - EPIC-001
  - NFR-10
  - NFR-14
  - memory-bank/50-decisions/ADR-0018-positions-add-trade-batch.md
  - memory-bank/50-decisions/ADR-0026-remaining-m0-error-codes.md
supersedes: 
seal: sha256:7dc824235ddd3caf2e92c7921468427e905327f60596c425844c99545bcaad63
---

Architect/Design, gf-arch14: the stages of the `positions add` trade-batch check. This answers System Analyst SA-Q49 (context gf-analysis7, note 20261128T001003Z-system-analyst-observation-997868c7). ADR-0018 decision 4 is amended in place with a new block, "The batch check". Decision 2 and the Consequences and Alternatives sections are also edited. All edits are marked "(gf-arch14)", and the history is kept. The ADR-0026 group 5 paragraph points to ADR-0018. One code is new: YAML_MALFORMED.

Ruling: the batch check mirrors the import's row check. It is one check in ADR-0026 step 3 group 5, after HEAD_MOVED and APPROVAL_REQUIRED, before VERDICT_REQUIRED.

1. File stage. Any fault here stops the check, and no entry is checked.
- A file that does not parse as one YAML 1.2 document under the ADR-0001 options gives YAML_MALFORMED (new) alone. Examples: invalid UTF-8, a syntax error, a duplicate key, a custom tag, a merge key, more than one document. The error carries `file`, `line` when the parser reports one, and no `field`.
- Otherwise every top-level fault is listed together:
  - the document is not a mapping: VALUE_INVALID, no field;
  - `schema` missing: VALUE_MISSING `schema`; not the integer 1: VALUE_INVALID `schema`;
  - `entries` missing or null: VALUE_MISSING `entries`; not a list: VALUE_INVALID `entries`; empty: TRADES_EMPTY `entries`;
  - any other top-level key: VALUE_INVALID, with the key as the field.

2. Entry stage. Each entry is carried until its first failing step, and all of that step's faults are listed for the entry.
- (i) Fields step. It reads no book state, and each key gets at most one error.
  - An entry that is not a mapping: VALUE_INVALID entries[i], and nothing else for it.
  - `action` missing or empty: VALUE_MISSING. Not one of the four actions: VALUE_INVALID. Either way the entry then gets only its account and currency checks.
  - A required key that is missing, null or "": VALUE_MISSING. Every key decision 2 shows for the action is required, and a trade with no fees states fees "0".
  - A key the action does not allow: VALUE_INVALID entries[i].<key>. This covers unknown keys, and keys of the other action family such as `amount` on a buy.
  - A figure that is not a YAML string: DECIMAL_STRING_REQUIRED. Pattern fault: DECIMAL_INVALID. Range fault: VALUE_INVALID.
  - `account` or `instrument` not a string: VALUE_INVALID.
  - `currency` not a string matching ^[A-Z]{3}$: VALUE_INVALID. "ISO 4217" means this shape, as for the import. No currency table is kept.
- (ii) Head step, only for entries that passed the fields step:
  - ACCOUNT_UNKNOWN (.account);
  - INSTRUMENT_UNKNOWN (.instrument);
  - CURRENCY_MISMATCH (.currency), only when the instrument is known;
  - AS_OF_BEFORE_HEAD, counted over the entries that reach this step with a known account.
- (iii) Holdings step, for sells only: POSITION_NOT_HELD (.instrument) and QUANTITY_EXCEEDS_HELD (.quantity).
  - The file-order simulation applies only the entries that passed every step. A failed entry is not applied.
  - A sell is holdings-checked only when every earlier entry that names the same account and instrument passed. Otherwise the sell gets no holdings error.
  - Sells on other holdings are still checked.

3. Order of errors[]:
- file-stage errors first: the document, schema, entries, then other keys in byCodeUnit order;
- then entries by index;
- within an entry, key order: action, account, instrument, quantity, price, fees, amount, currency, then disallowed keys in byCodeUnit order.

4. CASH_NEGATIVE is reported only for a batch that passes.

SA-Q49 answers:
- (a) A figure fault on entry 0 and a head fault on entry 1 are both listed.
- (b) An entry with a figure fault gets no head checks.
- (c) Entry 0 is a buy of X at price "0", and entry 1 is a sell of X. The result is VALUE_INVALID entries[0].price only, and entry 1 gets no POSITION_NOT_HELD or QUANTITY_EXCEEDS_HELD.
- (d) Codes:
  - unknown key: VALUE_INVALID;
  - unknown action: VALUE_INVALID;
  - missing key: VALUE_MISSING;
  - currency that is not ^[A-Z]{3}$: VALUE_INVALID;
  - unparseable file: YAML_MALFORMED (new).

Why:
- It is one rule for both inputs. A head check needs the entry's own fields.
- The two-stage option would cost a round trip and would break CAP-020 criterion 5, which lists figure and head faults together.
- A failed entry's effect on later sells is unknown. Skipping it would report false holdings errors, and applying it would apply a refused figure.
- No existing code fits an unparseable YAML file. CSV_MALFORMED is CSV-only and CONFIG_INVALID is the config file's. YAML_MALFORMED is named generically, and later YAML inputs may adopt it through their own tickets. This note does not decide those inputs.

Rejected:
- two stages;
- head checks on an entry with a figure fault;
- skipping a failed entry in the simulation;
- an ISO 4217 table;
- a new KEY_UNKNOWN code.

The ADR-0018 SA-Q49 table holds the normative cases.

Not decided here: a batch file path that does not exist or cannot be read. That question is shared with every <file> argument (policy set, instruments set, positions import) and belongs to those tickets.

Follow-ups (not edited here):
- BA/PM, CAP-020:
  - Register YAML_MALFORMED.
  - Add criteria from the ADR-0018 SA-Q49 table, the holdings rule and the errors[] order.
  - Fix criterion 5: put each of its four faults on its own entry, so that no failed entry names the account and instrument of the sell that exceeds the quantity held. Otherwise that sell is not checked, and QUANTITY_EXCEEDS_HELD would not appear.
  - Size impact: small. These are checks the batch already had to make.
- System Analyst: in FEAT-003, replace the SA-Q49 open row with the ADR-0018 table rows.
