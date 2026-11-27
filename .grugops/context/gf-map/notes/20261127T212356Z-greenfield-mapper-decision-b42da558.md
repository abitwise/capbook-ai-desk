---
id: 20261127T212356Z-greenfield-mapper-decision-b42da558
kind: decision
by: greenfield-mapper
at: 2026-11-27T21:23:56.328Z
verified_by: 
confidence: high
refs:
  - 2026-11-27-capbook-ai-desk-design.md
  - WF-00
  - memory-bank/greenfield-plan.md
  - default_stack
supersedes: 
seal: sha256:fa190c2b23636b8e37ce30ce93088a70ecd0c1577a099e9d6d2fdc8102716418
---

Stack decision for capdesk, per default_stack item (Workflow 00 step 1: no upstream configured, so no source owns architecture; the design doc is the user's own choice and decides every item it names).

- language: typescript — KEPT. design §18 call 2 agrees with default_stack.
- backend: node-fastify — OVERRIDDEN. No server/daemon/REST API (design §2, §10, NFR-09). Runtime: Node.js 22+ library + thin `capdesk` CLI (design §18 calls 1–2).
- frontend: vue — OVERRIDDEN. No UI; the agent CLI is the interface (design §3 non-goals).
- db: postgresql — OVERRIDDEN. Plain files (markdown + YAML) in a private git repo (the book), hash-chained ledger, core is the only writer (design §9, §18 call 10).
- e2e: playwright — OVERRIDDEN. No browser. E2E = CLI golden files on the synthetic example book, simulated-time runs, harness conformance (design §15); conformance runs on the maintainer's machine, not public CI.
- container: docker — OVERRIDDEN. Nothing hosted (design §3, NFR-09).
- deploy: kubernetes-ready — OVERRIDDEN. No hosting; keep the core usable as a library so a later hosted service stays possible (design §3).

Also fixed by the design: FSL-1.1-MIT licence, permissive dependencies only (§16); no telemetry, no network except price provider and notifier (NFR-08).

Tooling (npm, single package with bin + library exports, ESM + tsc, vitest, ESLint+Prettier, `yaml`, `zod`, node:util parseArgs, node:crypto, shell-out to git) is PROPOSED only, cheap to change, for Architect/Design to ratify in a toolchain ADR (greenfield-plan §8 O-11).

Record: memory-bank/greenfield-plan.md §3; memory-bank/30-architecture.md "Tech context".
