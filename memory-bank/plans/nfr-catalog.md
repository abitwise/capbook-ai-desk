# NFR Catalog
_Updated: 2026-11-29 by architect-design (gf-arch49)_

<!--
  FORMAT — read before you add an NFR. (clear voice; this is a technical file, not a role prompt.)

  This catalog is the index of the non-functional targets (SLOs and quality bars) for this
  repository. Each NFR is its own file, memory-bank/plans/nfr/NFR-xxx.md, and this index has one
  line per file, in this form:

    - [NFR-xxx](nfr/NFR-xxx.md) <category>: <target>

  The index is kept by hand: add the line when you add the file, and remove it when you remove the
  file. Each index line is at most 200 bytes (BUDGETS.indexEntryBytes). The index ships with no
  line, and there is no table.

  `node tools/grugops/state-check.js <repo-root>` checks the index against the files in both
  directions: every line names an existing file, and every file has exactly one line.

  An NFR file holds the category, the target, what it applies to, how it is verified, and the
  evidence that it is met. Categories to consider: performance, scalability, availability,
  reliability/DR, security, privacy/compliance, accessibility, observability, maintainability,
  portability, i18n/l10n, cost.

  Ownership: Architect/Design adds NFRs; Security/NFR checks work against them; Release Manager
  attaches evidence. Tickets name the NFR IDs they touch, and Security/NFR fails a gate if a
  touched flow breaks a named target. Keep targets few and real.
-->

- [NFR-01](nfr/NFR-01.md) reliability: same book + policy version give byte-identical computed output and packs
- [NFR-02](nfr/NFR-02.md) portability: conformance scenarios pass on every supported harness (M0: Claude Code, Antigravity)
- [NFR-03](nfr/NFR-03.md) observability: every artifact cites its manifest and pack; every core write is ledgered
- [NFR-04](nfr/NFR-04.md) security: monitor profile never modifies policy, positions, journal, lessons, profile; doctor reports edits
- [NFR-05](nfr/NFR-05.md) reliability: unchanged portfolio gives no new notification on consecutive scans (M2)
- [NFR-06](nfr/NFR-06.md) cost: daily scan uses no model tokens; unattended agent runs capped (M2)
- [NFR-07](nfr/NFR-07.md) scalability: every context pack within its role budget after three simulated years
- [NFR-08](nfr/NFR-08.md) privacy: no telemetry; network only to price provider and notifier; secrets from env only
- [NFR-09](nfr/NFR-09.md) maintainability: runtime deps only yaml and zod; markdown kit; no service to run
- [NFR-10](nfr/NFR-10.md) reliability: any validation failure leaves the book unchanged, exit 2, readable error
- [NFR-11](nfr/NFR-11.md) usability: setup to first status pack in one session; normal month at most 3 hours
- [NFR-12](nfr/NFR-12.md) compliance: every npm dependency has an allowlisted permissive licence, CI-checked
- [NFR-13](nfr/NFR-13.md) portability: core passes on Node >=24.11 (24 LTS) and 26 LTS, Linux and macOS; Windows via WSL
- [NFR-14](nfr/NFR-14.md) security: untrusted files only parsed against schemas; no write outside the book root
- [NFR-15](nfr/NFR-15.md) performance: one command completes under a 1536 MiB V8 heap with every parsed file the largest the core writes, densest shape
