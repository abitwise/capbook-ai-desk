# Greenfield plan — Capbook AI Desk (`capdesk`)
_Updated: 2026-11-27 by greenfield-mapper (subtask gf-map)_

The plan of record for standing up the project. Source: `2026-11-27-capbook-ai-desk-design.md`
at the repo root (the "design"; section numbers below are its §). The design wins where this
plan and it disagree; this plan only shapes it into a repo, a stack and a first slice.
Product scope, epics and tickets are BA/PM's (subtask gf-product); ADRs are Architect/Design's.

## 1. Product goal

Ship a file-based agent kit that lets one person run one investment portfolio against one
written strategy, on top of a coding-agent CLI they already use. A deterministic TypeScript
core (`capdesk`) computes every number and is the only writer of a private, git-backed "book";
markdown roles and workflows (the kit) do the words; a thin generated adapter per harness
exposes the kit. The desk never trades (§1, §4, §5 approach B).

## 2. Assumptions

| # | Assumption | Basis |
|---|---|---|
| A1 | The design document is the owner-approved user request; its "calls made" (§18) stand unless the owner corrects them. | Orchestrator note on gf-map; design status line |
| A2 | This repository holds the kit, the core and the adapter generator. A user's book is always a separate private repository (§11 Privacy). | §5, §9, §11 |
| A3 | The grugops dirs already at this repo root (`AGENTS.md`, `CLAUDE.md`, `.claude/`, `.agents/`, `tools/grugops/`) belong to the build factory, not to the product. Product adapter output is generated into a book, never into this repo root. | repo state; §12.2 |
| A4 | "Node 22+" is a floor for users; the dev machine runs Node v26.12.1 (observed). CI must test the floor. | §18 call 2; `node -v` |
| A5 | Harness facts in §12 are dated 2026-11-27 and are `UNKNOWN - verify` until checked against each vendor's current docs and `--help`. | §12 preamble |
| A6 | No fundamentals provider, price provider or packaging channel is chosen yet; `manual` prices must always work. | §18 "Left to the builder" |

## 3. Stack — which source decides each item

No `upstream` is configured, so no source owns `architecture` (Workflow 00 step 1 skipped).
`.grugops/factory.config.json#default_stack` describes a web service (Vue / Fastify /
PostgreSQL / Docker / Kubernetes). The design drops exactly that stack (§2 table row 1, §3
non-goals "A web or desktop interface", "A hosted service"; §10 "no daemon"; NFR-09 "no service
to run"). So the design, as the user's own choice, decides every item it names, and
`default_stack` keeps only what agrees with it.

| `default_stack` item | Default | Decision | Decided by | Why |
|---|---|---|---|---|
| `language` | typescript | **TypeScript** — kept | design §18 call 2 (agrees with default) | Same answer from both sources. |
| `backend` | node-fastify | **Overridden: no server.** Runtime is Node.js 22+ running a library plus a thin CLI (`capdesk`). | design §18 calls 1–2, §10 | No daemon, no REST API (§2, §10, NFR-09). |
| `frontend` | vue | **Overridden: none.** The agent CLI is the interface. | design §3 non-goals, §2 | A web or desktop UI is a non-goal. |
| `db` | postgresql | **Overridden: plain files in a git repository** (the book: markdown + YAML, content-hashed, hash-chained ledger). | design §9, §18 call 10 | The core is the only writer; git and the ledger are the store and audit trail. |
| `e2e` | playwright | **Overridden: no browser E2E.** End-to-end is CLI golden-file tests on the example book, simulated-time runs, and the harness conformance suite (§15). | design §15 | No UI to drive. Conformance needs vendor credentials, so it runs on the maintainer's machine, not in public CI (§15). |
| `container` | docker | **Overridden: none.** | design §3 non-goals, NFR-09 | Nothing is hosted; a container adds a dependency without a user. |
| `deploy` | kubernetes-ready | **Overridden: none.** "Release" means publishing the CLI/library and kit (channel open, see §8). | design §3 non-goals | The design asks only that a later hosted service stays possible: keep the core usable as a library, one book per customer (§3). |

Further stack items the design fixes:

- Licence `FSL-1.1-MIT`; permissively licensed dependencies only (§16). Every dependency
  added needs a licence check.
- Few runtime dependencies (NFR-09). No telemetry; no network except the price provider and
  notifier (NFR-08).

Tooling the design leaves open. These are boring, cheap to change, and only **proposed** here;
Architect/Design ratifies or replaces them in the toolchain ADR (§8, item O-11):

| Concern | Proposal | Reason |
|---|---|---|
| Package manager | npm | Ships with Node; no extra tool. |
| Package layout | one package `capdesk` with a `bin` and a library `exports` entry | "Library with a thin CLI" without workspace overhead; split later only if a hosted service needs it. |
| Module format / build | ESM, `tsc` only | No bundler needed for a CLI. |
| Tests | `vitest` (or `node:test` if the ADR prefers zero dev deps) | Golden files, property tests (with `fast-check`), JSON reporter gives the skip count the gate needs. |
| Lint / format | ESLint + Prettier | Most common; config gate `lint` needs one. |
| YAML | `yaml` package | Policy and instrument files are YAML (§9). |
| Schema validation | `zod` | One schema source for validation errors (NFR-10). |
| CLI parsing | `node:util` `parseArgs` | Zero dependencies. |
| Hashing | `node:crypto` SHA-256 | Content hashes, ledger chain, block-input hashes. |
| Git | shell out to the user's `git` | Boring; the book is a normal git repo. |

## 4. Repository structure

Fits the four parts of §5 (adapter, kit, core, book) and keeps the kit/book line strict.

```
capbook-ai-desk/
  package.json            name: capdesk; bin: capdesk; exports: library entry
  tsconfig.json
  src/
    core/                 the library — no argv, no console, no Date.now()
      model/              pure types + pure functions: policy maths, compute, (later) solvers, rules, screen
      book/               book layout, read/write, ledger, git commit, doctor
      positions/          versions, import (generic CSV/JSON), diff, unknowns
      prices/             manual prices + provider interface
      context/            context-pack builders, budgets
      artifacts/          render (computed blocks), submit, verify
      runs/               run manifests, capability profiles
      adapters/           pure generator: kit -> per-harness files (Claude Code, Antigravity first); ADR-0005 rule 1, cap-039-arch2
    cli/                  thin `capdesk` CLI: parse args, inject clock/env, call core, print, exit codes (§10.5)
  kit/                    read-only content shipped to users
    charter.md
    roles/                one .md per role (§6.4 front matter)
    workflows/            one skill per workflow (SKILL.md, name + description only, §12.1)
    templates/            artifact templates
    presets/              strategy presets
  examples/book/          synthetic example book: fixture, golden outputs, public demo (§15)
  test/                   unit, golden, property, profile, simulated-time tests
  scripts/                scheduler wrapper + example schedules (M2)
  docs/                   user docs, harness notes, conformance table (M6–M7)
  memory-bank/  .grugops/  AGENTS.md  CLAUDE.md  .claude/  .agents/  tools/grugops/   <- build factory only
```

Module boundaries:

1. `src/core/model` is pure: inputs in, outputs out; the "as of" date is an argument (invariant 3).
2. Only `src/core/book` touches the book on disk. Every write goes through it, is checked
   against the run's capability profile, and is recorded in the ledger (§9, §10.4).
3. `src/cli` is the only place that reads the clock, the environment and argv.
4. `kit/` is data, not code. The adapter generator reads it; nothing hand-edits generated output (§12.2).
5. `examples/book/` holds synthetic data only. Nothing from the Daedra repository's private data (§2).

Docs plan: `README.md` (what it is, source-available wording, disclaimer, install to first
status pack), `docs/book-format.md`, `docs/commands.md` (generated from the CLI where possible),
`docs/harnesses/<harness>.md` with the verified version, `docs/conformance.md` (published table),
`LICENSE` (FSL-1.1-MIT), `SECURITY.md`, `CONTRIBUTING.md` + CLA (M7). Project memory stays in `memory-bank/`.

## 5. First architecture sketch

```
 owner (chat) / cron
      │
 harness (Claude Code | Antigravity CLI)  ── generated adapter: AGENTS.md section, skills, subagents
      │   Desk Lead routes → role reads its context pack → drafts outside the book
      ▼
 capdesk CLI  ── clock/env injected here; --json, --as-of; exit 0/1/2/10
      ▼
 core library ── model (pure) · context packs · render/verify · profiles
      ▼
 book (separate private git repo) ── files + ledger; core auto-commits each state change
```

Request path for M0 `status`: Desk Lead runs `capdesk context portfolio-analyst --workflow status`
→ the Portfolio Analyst reads the pack, runs `capdesk render <block>` for computed sections,
drafts the status pack around the blocks → `capdesk artifact submit` runs `verify` and stores
it → Compliance Checker gets a pack holding only the artifact and the verify result → verdict
recorded in the run manifest.

### Data model, M0 slice (names indicative; exact schemas are an ADR, O-1)

| Record | Key fields | Rule |
|---|---|---|
| `policy.yaml` | `schema`, `base_currency`, `sleeves[] {id, target, vehicles[]}`, `drift_band`, `cash`, `limits` | targets sum to 1.0; versioned and hashed (§9.1) |
| `instruments.yaml` | `id`, `isin`, `symbol`, `type`, `currency`, `sleeve`, `exposures` | exactly one sleeve, else an unknown (§9.1) |
| position version | `hash`, `parent`, `origin`, `as_of`, `positions[] {account, instrument, quantity, cost_basis, currency}`, cash | full snapshot; immutable; import scoped to one account, all-or-nothing (§9.2) |
| price / FX | `instrument`, `date`, `close`, `currency`, `source` | manual must work (§18) |
| `unknowns.yaml` | `subject`, `field`, `reason`, `raised_in` | never guessed (invariant 6) |
| ledger entry | `seq`, `prev_hash`, `entry_hash`, `path`, `content_hash`, `command`, `run` | hash-chained; `doctor` compares files with it (§9) |
| run manifest | workflow, kit/policy/position versions, price dates, harness, dispatch mode, roles + pack hashes, artifacts, verdicts | one per run (§9.5) |
| computed block | marker with block id and input hash | `verify` fails if altered (§10.3) |

### Interface slice, M0 (the CLI is the API)

`init`, `doctor`, `policy validate|show`, `positions add|import|diff`, `prices set`,
`compute`, `context <role> --workflow <w>`, `render <block>`, `artifact submit`, `verify`,
`run start|finish|status`. Every command takes `--json`; time-dependent ones take `--as-of`.

## 6. Local dev commands and CI baseline

No code exists yet, so every command is `UNKNOWN - verify`. The intended shape (the AGENTS.md
Scribe fills `AGENTS.md` only after the scaffold proves them):

| Purpose | Intended command | Status |
|---|---|---|
| Install | `npm ci` | `UNKNOWN - verify` |
| Test (all / single file) | `npm test` / `npx vitest run <file>` | `UNKNOWN - verify` |
| Lint | `npm run lint` | `UNKNOWN - verify` |
| Typecheck | `npm run typecheck` (`tsc --noEmit`) | `UNKNOWN - verify` |
| Build | `npm run build` (`tsc`) | `UNKNOWN - verify` |
| Run the CLI locally | `node dist/cli/index.js` or `npx capdesk` | `UNKNOWN - verify` |

CI baseline: the config's mandatory gates `lint`, `typecheck`, `unit`, `build`, coverage
threshold 0.8, on the Node 22 floor and the current Node release. The remote is GitHub
(`origin` → `github.com/abitwise/capbook-ai-desk`), so GitHub Actions is the boring default —
`UNKNOWN - verify` that the owner wants it. Public CI never needs vendor credentials or model
spend; harness conformance runs on the maintainer's machine (§15).

## 7. Milestone path M0–M7 (design §17)

| Milestone | Scope in one line | Exit criterion (design) |
|---|---|---|
| M0 Walking skeleton | book, ledger, policy, positions (manual + CSV), manual prices, `compute`, context packs, `render`/`submit`/`verify`, manifests; charter + Desk Lead, Strategist, Bookkeeper, Portfolio Analyst, Compliance; one preset; `setup`/`update`/`status`; Claude Code + Antigravity adapters; forced role-load mode | Example book: both harnesses go setup → status pack that passes `verify`; repeated once on Claude Code in role-load mode |
| M1 Allocations, journal, dossiers | solvers, `check`, journal, cash labels, reconciliation, inbox; Allocator; owner-stated dossiers; `allocate`/`rebalance`/`decide`/monthly `report` | a contribution goes proposal → reconciled decision; monthly review shows it |
| M2 Monitoring | signal rules + queue, `signals scan`, capability profiles, price provider, Risk Sentinel, `monitor`, scheduler wrapper, notifier | seven simulated days produce exactly the expected notifications |
| M3 Research and valuation | watchlist, valuations, zones, Research Analyst, `research`/`review`/`brief`, Challenger, `THESIS`, dossier logs | zone signal → evidence pack using the dossier → logged decision |
| M4 Exploration | search brief, idea pipeline, datasets, `screen`, `fit`, Scout, `explore` | reproducible shortlist; promoted idea gets a dossier; passed idea does not reappear |
| M5 Learning loop | outcome reviews, lessons, profile proposals, quality/pipeline reviews, roll-ups, `learn` | simulated year yields §7.4 records; confirmed lesson reaches the Allocator's pack; packs within budget |
| M6 Portability | Codex, OpenCode, Pi adapters; installer/uninstaller; conformance suite + table | conformance passes on all five harnesses |
| M7 Public release | docs, walkthrough, presets, licence, CLA, security policy, CI, disclaimer | a new user goes README → first status pack unaided |

Note: the design puts the capability profiles in M2, but M0 already runs `setup` and `status`;
the profile check can start as `interactive`-only in M0 as long as every write already passes
through the one guarded writer in `src/core/book`.

### Proposed first slices for M0 (riskiest assumption first)

Candidates for BA/PM to turn into tickets once the id prefix is settled. Not tickets.

1. **Harness spike (riskiest).** Generate one role and one workflow skill from `kit/` for Claude
   Code and Antigravity CLI; prove both discover them, spawn the role, run `capdesk --version`,
   and that a forced role-load setting works. Verifies A5 before anything depends on it.
2. **Computed-block round trip.** `render` + `artifact submit` + `verify` on a toy artifact; check
   that an agent on each harness places blocks unchanged (anti-goal: an agent states a number it
   did not get from the core).
3. **Scaffold + CI baseline.** package, tsconfig, lint, test runner, build, CI on the Node 22 floor; makes §6 commands real.
4. **Book + ledger + `init`/`doctor`.** Layout, guarded writer, hash-chained ledger, git auto-commit, out-of-band edit detection.
5. **Policy schema + one preset.** `policy validate|show`; readable validation errors (NFR-10).
6. **Positions.** Manual add, generic CSV import (all-or-nothing, unknowns), version hash, diff.
7. **Manual prices + `compute`.** Weights, drift, cash buckets, caps, concentration, coverage; golden files on the example book; byte-identical output (NFR-01).
8. **Context packs + run manifests.** `context <role>` with a per-role budget and a reported overflow; pack hash in the manifest.
9. **Kit content + adapter generator.** Charter, five M0 roles, `setup`/`update`/`status` skills; generated Claude Code and Antigravity output.
10. **M0 acceptance run.** Example book, both harnesses, plus Claude Code in role-load mode.

## 8. Open items for Architect/Design (ADRs) — not decided here

From design §18 "Left to the builder":

- **O-1** Exact file names, schemas and command flags within §9 and §10.
- **O-2** Context-pack size budget per role and the fill priority order.
- **O-3** Default price provider (EOD prices + FX, free tier, public-default terms, ISIN/exchange-ticker resolution; `manual` always works).
- **O-4** Whether to ship a fundamentals adapter for screening, and which.
- **O-5** Named screening metrics; normalising or refusing figures in another currency or period.
- **O-6** Fund look-through exposures (owner-confirmed first; gaps as coverage).
- **O-7** Packaging and distribution of the kit and adapters per harness (and whether the CLI ships on npm). Still open. Owner ruling 2026-12-09 (Orchestrator decision a8403e92, context `cap-135`): keep `"private": true` for now; whether to publish on npm is not decided and stays an M6 owner decision. CAP-053's `files` allowlist no longer waits on O-7 (BA/PM, `owner-q1q2-ba`).
- **O-8** Severity mapping per rule and preset default thresholds.
- **O-9** Reference model for OpenCode and Pi conformance.
- **O-10** Format of the conformance and agent-evaluation scenarios.

Raised by this plan:

- **O-11** Toolchain ADR: ratify or replace the §3 tooling proposals (package layout, test runner, lint, YAML, schema library, CLI parsing, git integration).
- **O-12** Determinism enforcement: how the "never read the clock" rule is checked (lint rule, injected clock, test).
- **O-13** Computed-block marker format and ledger entry format (hash chain).
- **O-14** Where generated adapter output goes in a book, and how it stays clear of this repo's own grugops `.claude/`, `.agents/`, `AGENTS.md` and `CLAUDE.md` during development and conformance runs (A3).
- **O-15** Config fit: `.grugops/factory.config.json` carries web-service NFR defaults (`perf_p95_ms: 300`, `availability: 99.9%`, `a11y_target: WCAG-2.2-AA`) and `environments: dev/staging/prod` with prod deploy confirmation. Decide which apply to a CLI with no hosting, and replace them with the design's NFR-01…NFR-11 in `memory-bank/plans/nfr/`. The `id_prefix` was pending an owner decision (Orchestrator note); the working-tree config now reads `CAP` (changed during gf-map, not by the Mapper).

## 9. Risks and open questions

| Risk / question | Effect | Response |
|---|---|---|
| Harness facts (§12) are stale or wrong for Antigravity CLI | M0 adapter work stalls | Slice 1 spike first; record verified versions |
| Agents alter or invent numbers despite blocks | breaks anti-goal 1 | Slice 2 round trip early; `verify` refuses |
| Product adapter output collides with the factory's own `.claude/`/`.agents/` in this repo | wrong agent behaviour during dev | A3 + O-14: generate only into a book directory |
| Hidden clock reads break determinism | flaky golden files, NFR-01 fails | O-12; clock injected only in `src/cli` |
| Licence of a dependency is not permissive | conflicts with §16 | licence check on every dependency added |
| Owner wants a CI host other than GitHub Actions | CI rework | cheap to change; confirm with owner (`UNKNOWN - verify`) |
