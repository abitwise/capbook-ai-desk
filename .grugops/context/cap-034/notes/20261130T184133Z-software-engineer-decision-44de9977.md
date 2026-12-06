---
id: 20261130T184133Z-software-engineer-decision-44de9977
kind: decision
by: software-engineer
at: 2026-11-30T18:41:33.701Z
verified_by: 
confidence: high
refs:
  - CAP-034
supersedes: 
seal: sha256:128a89b89d2ac218c975a89d3a3582224686dae5a1ed7b7fbbe0dc24224e8515
---

# cap-034-fix2: S1 applied at 9fb10a5 (base b6d227d); every command example quoted

Branch grugops/ticket-to-pr-CAP-034, only kit/ changed. Edit 1 (charter bullet after "A refusal is an answer.") and Edit 2 (desk-lead 5.3 sentence) are in word for word; verified by exact substring match against the Security note e84f2937 blocks. Charter 4738 bytes (cap 6144). core_commands untouched. Gate green: lint, typecheck, build, vitest 221 files / 5310 tests (0 failed/skipped/todo), licences, skip-integrity.

Quoting rule used: every value placeholder in a `capdesk` example (paths, ids incl. run id, account, source, dates, heads, approval file, bindings, record, subject, price values) is in single quotes. Flags and command names stay bare. Fixed-vocabulary choices stay bare (`--workflow <w>`, `--workflow <setup|update>`, `--kind <kind>`, `--kind <strategy|strategy-digest|profile>`, `--dispatch <spawn|role-load>`, `capdesk render <block>`); they are not from a file, import, core result or another role.

Examples changed (line numbers are in the new file; `--run <id>` -> `--run '<id>'` unless noted):
- bookkeeper.md:30 context line (--run). :34 positions import: `<file>`, `--account`, `--source`, `--run` quoted. :35 positions add `<file>`, --run. :37 `--map <isin|symbol>:<value>=<instrument-id>` -> `--map 'isin:<value>=<instrument-id>'` or `--map 'symbol:<value>=<instrument-id>'`. :39 instruments set `<file>`, --run. :47 --run. :53 prices set `<instrument|pair> <value> --date <date> --currency <currency>` -> `'<instrument|pair>' '<value>' --date '<date>' --currency '<currency>'`. :55 `--reason <the owner's reason>` -> `--reason '<reason from the owner>'` (wording changed so the placeholder holds no apostrophe).
- compliance-checker.md:38 --run, `--subject proposal:<id16>` -> `--subject 'proposal:<id16>'`. :39 --run, `--subject <stored artifact path>` -> quoted. :41 artifact submit `<verdict>`, --run.
- desk-lead.md:48, :58 `run abandon <id>`; :50 context --run; :62 --run; :70 `--approval-file '<approval>'`; :72 `--instruments '<file>'`; :75-:79 the five apply lines (instruments set, policy set, artifact submit, positions import with --account/--source/--map/--as-of/--expect-head/--run/--approval-file, positions add with --as-of/--expect-head/--run/--approval-file); :81 Edit 2 sentence; :86 `run finish '<id>'`; :87 `run status '<id>'`; :99 `ledger adopt '<path>' --approval-file '<approval>'`.
- portfolio-analyst.md:29 context --run, `show '<record>'`. :33 `verify '<draft>'`. :34 artifact submit `'<draft>'`, --run.
- strategist.md:29 context --run. :32 `policy validate '<policy>' --instruments '<instruments>'`. :34 instruments set, --run. :35 policy set `'<policy>'`, `--instruments`, --run. :36 artifact submit `'<draft>'`, --run.

Not changed on purpose: template front matter and report templates (`run: "<run-id>"`, `as_of: "<...>"` etc, which are file content, not command lines); record tokens `capdesk:<kind>/<id>`; `imports/mappings/<source>.yaml` prose path; `supersedes: <path>` front-matter instruction.
