# Project Brief
_Updated: 2026-11-27 by greenfield-mapper_

<!--
  FORMAT — read before you fill this in. (clear voice; this is a technical file, not a role prompt.)

  The project's foundation: what it is, why it exists, who it is for. Ships EMPTY — fill
  per-project during bootstrap. Keep it short; this is the one-read brief, not a spec.
-->

## What it is

Capbook AI Desk (`capdesk`): a file-based multi-agent investment desk that installs on top of a
coding-agent CLI the user already has (Claude Code, Codex CLI, Antigravity CLI, OpenCode, Pi).
A lead agent and specialist roles keep one portfolio current against one written strategy,
propose allocations and rebalances, monitor risk daily, and research new ideas. A deterministic
TypeScript core computes every number and is the only writer of the owner's private, git-backed
book. The desk never trades: it proposes, checks and records; the owner decides and executes.
Source: `2026-11-27-capbook-ai-desk-design.md`; plan of record: `greenfield-plan.md`.

## Why it exists

It rebuilds the workflows, rules and agent prompts of the private Daedra toolkit (a Vue /
Fastify / MariaDB web app) as an agent kit, dropping the web stack and hosting. Two ideas drive
it: the desk improves because it writes things down (dossiers, decision journal, lessons,
reviews), and agents write words while code computes numbers, so results are reproducible on
any harness.

## Who it is for

One self-directed investor running one portfolio and one strategy, who already uses a
coding-agent CLI. Decision support, not regulated investment advice. Public repository,
licence `FSL-1.1-MIT` (source-available, not OSI open source).

## Success looks like

- Setup to a correct, verified status pack in one session (G1, NFR-11).
- Allocation proposals that pass every constraint check before the owner sees them (G2).
- A daily monitor that is silent when nothing changed and specific when something did (G3, NFR-05).
- Every recommendation traces to the rule and inputs behind it (G4).
- A normal month costs the owner under half an hour (G6).
- The same kit gives the same results on all five harnesses (G8, NFR-02).
