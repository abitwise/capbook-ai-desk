---
id: 20261219T100026Z-security-nfr-observation-8811b278
kind: observation
by: security-nfr
at: 2026-12-19T10:00:26.729Z
verified_by: 
confidence: high
refs:
  - CAP-172
  - S166-3
  - ADR-0032
  - NFR-01
  - d03710cb
  - b57885e9
  - 1ccc9ea7
supersedes: 
seal: sha256:85dd74020998927582420414eb13d6d8646b4d570806c93eb0a4c4cd29def0ce
---

Security: PASS
Commit: f0bb7c540b02628f51c9921f66b94d3cbb1a6641

# CAP-172 Security check (base 83d6b336): S166-3 closed, nothing new opened

**S166-3 is closed.** Outside a fence, no blank or invisible character can lead a line of a section body, alone or after `- `.
- My own probe ran the real `sectionText` with every code point U+0000 to U+10FFFF except LF as the lead before `## Omitted`, bare and after `- ` (1,114,111 each; surrogates included). Accepted: 62 each, exactly `A-Z`, `a-z`, `0-9`.
- Also refused: two blanks, a blank then `- `, `- - `, `-` then U+00A0, `- ` with two spaces, a blank-only line, a blank after a closed fence, a blank before a fence opener.
- A line cannot be broken in the middle to get round the rule: VT, FF, CR, U+001C to U+001E, U+0085, U+2028 and U+2029 are refused anywhere in a body by the earlier character check.
- `context` and `show` both go through `sectionText`. The other pack lines (marker, heading, omitted list) are engine text; front matter strings are double-quoted and not folded, by reading `yaml.ts`.

**Nothing new is opened.**
- `[A-Za-z0-9]` is a subset of the old class and the rest of the expression is unchanged. 1,000,000 random lines: 0 newly accepted.
- No new backtracking: 16 MiB bodies took 29 to 374 ms on core 0 (one line, all digits, 8M short lines).
- It fails closed. A builder that puts a raw value such as `É...` at a line start now gets `INTERNAL_ERROR` for the pack. No builder is registered at this commit (`BUILDERS` is empty), so no shipped command changes. CAP-027, CAP-028 and CAP-029 must label or fence such values.

**Accepted by design, not S166-3.** Blanks inside a fence, later in a line, or after `| ` in a table row stay allowed (ADR-0032 decision 6, on local `main`).

**Runs.** `cap172-line-start` and `cap166-section-qe`: 225 of 225 pass on core 0. The worktree is clean.

**Not checked.** Full suite, gate, heavy files, the merged tree. No QE result was in `cap172-qe` when I read it, so this verdict does not cover QE or the E-lines, and I moved nothing on the board.
