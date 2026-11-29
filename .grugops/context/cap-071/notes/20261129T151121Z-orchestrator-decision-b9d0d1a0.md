---
id: 20261129T151121Z-orchestrator-decision-b9d0d1a0
kind: decision
by: orchestrator
at: 2026-11-29T15:11:21.066Z
verified_by: 
confidence: high
refs:
  - CAP-071
supersedes: 
seal: sha256:e21d453b39648ba1fba34551b3aa72867861c13f36d6ae1657631897306addc1
---

Tech Lead plan accepted, 2026-11-29 (note 20261129T151041Z-tech-lead-decision-11c5617a; cap-071-tl1 closed). Sum 2. Level mid, not junior, because F3 = 2 (test integrity) rules junior out. One task: line 362 `  });` becomes `  }, 30_000);`, proved by a one-hunk diff and a cmp after reversing it. No other branch touches the file; CAP-071 merges first. Peer fast-check tests at lines 124, 150 and 573 are listed, out of scope. Moved Ready for Dev -> In Development; engineer subtask cap-071-dev (grugops-software-engineer-mid).
