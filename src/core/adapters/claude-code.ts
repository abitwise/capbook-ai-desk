// The Claude Code adapter generator (CAP-039; ADR-0005 rules 1 and 5, ADR-0031).
// Pure: kit files in, a file set out, no I/O. Merging into a book's existing
// files is the writer's job (CAP-041); this emits the file set for a fresh book.
import { byCodeUnit } from "../model/order.js";
import { parseBook, stringifyBook } from "../model/yaml.js";
import {
  readRoles,
  splitFrontMatter,
  type FileSet,
  type KitFiles,
  type KitRefusal,
} from "./kit.js";

/**
 * The adapter section of `AGENTS.md` (Tech Lead plan W-1). No instruction or
 * value sits in an HTML comment, and the text never names the markers
 * (ADR-0005 rule 5). The capability statement is ADR-0031 decision 1.
 */
const AGENTS_MD = [
  "<!-- capdesk:begin adapter -->",
  "## Capbook AI Desk",
  "",
  "This directory is a Capbook AI Desk book.",
  "",
  "A capdesk subagent follows its own role file, and only the main conversation acts as the Desk Lead.",
  "",
  "If you are the main conversation, you are the Desk Lead. Before anything else, read the file `.capdesk/kit/roles/desk-lead.md` in full and take on that role.",
  "",
  "## Capability statement",
  "",
  "- Can spawn subagents: yes",
  "- Can run headless: yes",
  "<!-- capdesk:end adapter -->",
  "",
].join("\n");

const CLAUDE_MD = "@AGENTS.md\n";

/** ADR-0031 decision 3: one ask-rule, no allow or deny. */
const SETTINGS_JSON =
  JSON.stringify(
    { permissions: { ask: ["Bash(capdesk *--approval*)"] } },
    null,
    2,
  ) + "\n";

const SKILL_PATH = /^workflows\/([^/]+)\/SKILL\.md$/;

/** ADR-0031 decision 2: the fixed pointer paragraph of a subagent file. */
function pointer(name: string): string {
  return `You are the capdesk ${name} role. Before anything else, read the file \`.capdesk/kit/roles/${name}.md\` in full and take on that role. Follow its procedure, its bar and its stop conditions exactly.`;
}

function frontMatter(value: Record<string, string>): string {
  return `---\n${stringifyBook(value)}---\n`;
}

/** A kit skill rewritten to `capdesk-<w>`, body unchanged (ADR-0005 rule 6). */
function skill(
  file: string,
  workflow: string,
  text: string,
): { ok: true; text: string } | KitRefusal {
  const refuse = (key: string | null, reason: string): KitRefusal => ({
    ok: false,
    file,
    key,
    reason,
  });
  const fm = splitFrontMatter(text);
  if ("reason" in fm) return refuse(null, fm.reason);
  const parsed = parseBook(fm.yaml);
  if (!parsed.ok) return refuse(null, `front matter: ${parsed.reason}`);
  const v = parsed.value;
  if (typeof v !== "object" || v === null || Array.isArray(v)) {
    return refuse(null, "front matter is not a map");
  }
  const keys = Object.keys(v);
  for (const k of ["name", "description"]) {
    if (!keys.includes(k)) return refuse(k, "missing key");
  }
  const extra = keys.find((k) => k !== "name" && k !== "description");
  if (extra !== undefined) return refuse(extra, "extra key");
  const { description } = v as Record<string, unknown>;
  if (typeof description !== "string") {
    return refuse("description", "not a string");
  }
  return {
    ok: true,
    text: frontMatter({ name: `capdesk-${workflow}`, description }) + fm.body,
  };
}

/**
 * The Claude Code file set for a fresh book (ADR-0005 rule 5, ADR-0031), or the
 * first refusal and no file set.
 */
export function generateClaudeCode(
  kit: KitFiles,
): { ok: true; files: FileSet } | KitRefusal {
  const read = readRoles(kit);
  if (!read.ok) return read;
  const out = new Map<string, string>([
    ["AGENTS.md", AGENTS_MD],
    ["CLAUDE.md", CLAUDE_MD],
    [".claude/settings.json", SETTINGS_JSON],
  ]);
  for (const { name, job } of read.roles) {
    out.set(
      `.claude/agents/capdesk-${name}.md`,
      `${frontMatter({ name: `capdesk-${name}`, description: job })}\n${pointer(name)}\n`,
    );
  }
  for (const [file, text] of [...kit].sort(([a], [b]) => byCodeUnit(a, b))) {
    const workflow = SKILL_PATH.exec(file)?.[1];
    if (workflow !== undefined) {
      const made = skill(file, workflow, text);
      if (!made.ok) return made;
      out.set(`.claude/skills/capdesk-${workflow}/SKILL.md`, made.text);
    }
    out.set(`.capdesk/kit/${file}`, text);
  }
  return {
    ok: true,
    files: new Map([...out].sort(([a], [b]) => byCodeUnit(a, b))),
  };
}
