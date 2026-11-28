---
id: 20261128T221523Z-security-nfr-decision-d9a5fd7f
kind: decision
by: security-nfr
at: 2026-11-28T22:15:23.064Z
verified_by: 
confidence: high
refs:
  - CAP-055
  - CAP-006
  - CAP-007
  - CAP-017
  - CAP-056
  - ADR-0002
  - ADR-0007
  - ADR-0016
  - NFR-01
  - NFR-11
  - NFR-13
  - NFR-14
  - 91bfaad
  - 20261128T221517Z-security-nfr-observation-fb070ef8
  - 20261128T220544Z-qe-e2e-observation-c3f36ea7
  - 20261128T175814Z-security-nfr-decision-beeb88c4
  - src/cli/main.ts
  - src/core/model/canonical.ts
  - src/core/model/escape.ts
  - eslint.config.js
supersedes: 
seal: sha256:bb67009bfa0ac44ebdc893ff569699a576618574dffc494824e4c8d74951b251
---

Accepted risks for CAP-055, Security/NFR step 13 (subtask cap-055-sec, 2026-11-28). Result PASS_WITH_RISKS at 91bfaad on grugops/ticket-to-pr-CAP-055. The evidence (probes P1 to P10) is in the Security/NFR observation note published with this one.
- Blocking fixes: none.
- Non-blocking fix: F1 (LOW, owner tech-lead), in that note.
- CAP-006 A1 is closed.

Each risk below names an owner, and the human owner confirms the list at merge (humans hold merge). None of these is an ASVS L1 failure, so no default severity is overridden.

Notation: characters as U+XXXX; nothing here is a raw member of the set.

R1. A forged capdesk: line inside a stack trace on stderr (QE gap 2). LOW now. It becomes MEDIUM when an uncaught library error can quote input text.
- What: the INTERNAL_ERROR stack goes through the document pass only, which keeps LF (ADR-0007, criterion 8). A thrown message holding LF + "capdesk: ..." prints a line that starts "capdesk:" on stderr, in text mode and in --json. Probe P2 shows it. ESC, C1 and bidi characters stay escaped.
- Why accepted now: no code under src throws with input text today. The INTERNAL_ERROR line itself is value-escaped. stdout in --json stays exact.
- Trigger: a V8 JSON.parse SyntaxError quotes its input. A yaml parse error carries a multi-line code frame of the source. Either one escaping a handler uncaught reaches this path.
- Fix direction (an ADR-0007 amendment, so not done here): mark every stack line so that none can start with "capdesk:", for example a fixed prefix on each line. Or catch and map parse errors to registered codes, never INTERNAL_ERROR.
- Owner: architect-design (an ADR-0007 design choice), together with tech-lead, which carries CAP-006 A2. Re-rate at the CAP-007 Security/NFR review, or at the first ticket that parses book or import YAML or JSON, whichever comes first.

R2. Renderers must value-escape every copied value (QE gap 3). LOW. There is no exposure today.
- What: text stdout gets only the document pass, which keeps LF. A renderer that copies an untrusted value holding LF can forge a line on stdout (probe P4).
- Why accepted: the only renderers today are --version and help, and both print code literals. ADR-0007 puts the value escape on each renderer that copies text from argv, an input file, the book or a directory listing.
- Owner: tech-lead. Each renderer ticket's plan routes every copied value through escapeValue and carries one hostile-text test (LF + "capdesk:", ESC, U+202E). CAP-007 (init entry names) is first.

R3. ADR-0002 rule 4 deny-list residuals (QE gap 4). LOW.
- What: Proxy(Map), Intl objects, and Array and String iterators write "{}". A WeakRef or FinalizationRegistry with own keys writes its keys.
- Why: only code that builds such an object reaches it. JSON.parse, the yaml parser (no custom tags) and the CSV reader produce only plain data.
- Owner: architect-design (already accepted in ADR-0002 gf-arch16). The CAP-007 Security/NFR review rates them again. This review concurs at LOW.

R4. Invisible characters outside the 195-code-point set are written raw. LOW.
- What: variation selectors U+FE00 to U+FE0F and U+E0100 to U+E01EF, the Hangul fillers U+115F, U+1160, U+3164 and U+FFA0, U+034F, U+17B4, U+17B5, U+2800 and U+1D173 to U+1D17A. All of them reach --json, YAML and text output raw (probe P10).
- Some of these can hide text from the owner. Variation selectors can carry hidden data to an agent.
- Why accepted: ADR-0002 rule 4 fixes the set at 195, and this change implements it exactly. NFR-14 keeps input exact.
- Deadline: changing the set costs only golden files before M0 exit, and needs a ledger migration after it (ADR-0002 Rollback).
- Owner: architect-design. Decide before M0 exit whether to extend the set, and at the latest before CAP-017 exposes broker CSV text.

R5. Performance of the escape pass and the probes. LOW.
- What: canonicalJson against main on Node 26.12.1:
  - 50k-row array: 47-72 ms to 1020-1093 ms.
  - 1 MB string: 1-2 ms to 409-477 ms.
  - 100k empty objects: 18-26 ms to 442-460 ms, because each receiver probe throws.
  - stringifyBook and the text escapes cost the same per code point.
  - Nesting depth is about the same: objects 2343 to 2282, arrays 6250 on both.
- Why accepted: no performance NFR target exists (factory config nfr perf n/a, and no catalog entry). M0 books are small.
- Remedy if needed: a fast path that skips a string holding no member, built from ESCAPE_SET (never a property class), and a cheaper empty-object check. Both keep the bytes.
- Owner: tech-lead. Revisit when the first ledger or manifest hash over a real-size book lands (NFR-11).

R6. The src/core import bans do not cover dynamic import(). LOW. The gap predates this change.
- What: `await import("node:util")`, `await import("node:fs")` and `await import("node:os")` in src/core/model give no lint finding (probe P9). Static import, export-from and import type are all caught.
- Why accepted: it needs a deliberate dynamic import, which code review sees.
- Owner: tech-lead, routed to CAP-056 (import boundary). Fix direction: a no-restricted-syntax selector on ImportExpression in the core tiers.

R7. NFR-01 and NFR-13 platform coverage. LOW.
- What: the Node 24.11.0 floor (node:util/types predicates, Float16Array) and macOS are UNKNOWN - verify. Every result here is from Node 26.12.1 on Linux.
- Why accepted: the ADR-0016 CI matrix measures this. It continues CAP-006 A4.
- Owner: tech-lead, until the CI matrix runs.

CAP-006 A1 (20261128T175814Z-security-nfr-decision-beeb88c4) is CLOSED by this change. The owner need not keep accepting it once CAP-055 merges.

Ask the owner once at merge: "CAP-055 Security/NFR PASS_WITH_RISKS: accept R1 (forged line possible inside a stack trace, owner architect-design with tech-lead), R2 (renderers must value-escape copied text, tech-lead), R3 (rule 4 residuals, architect-design), R4 (invisible characters outside the 195 set, decide before M0 exit, architect-design), R5 (escape pass about 15 to 200 times slower than main, tech-lead), R6 (dynamic import() not covered by the core import bans, tech-lead via CAP-056) and R7 (Node 24.11 and macOS unverified, tech-lead); F1 (one escapeValue in the --json serialise-failure stderr line) fixed now or later at tech-lead's call — yes or no?"
