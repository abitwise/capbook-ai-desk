// The Desk Lead's pack (CAP-028; design 6.3, ADR-0008, ADR-0026 gf-arch8): the
// charter, the workflow index, the strategy digest, the owner profile and the inbox.
// No holdings. No required section needs a head, so a fresh book gets a pack.
import type { PackBuilder, Section } from "../builders.js";
import {
  charterSection,
  currentSection,
  listed,
  refuseSubjects,
  reportSection,
  textPart,
  type PackReads,
} from "./shared.js";

const ROLE = "desk-lead";
/**
 * The most unknowns the inbox lists itself. With more they are a section of their
 * own, so a long list that does not fit never takes the two counts with it.
 */
const INBOX_UNKNOWNS_MAX = 10;

/** The same for every workflow (design section 8, ADR-0021). */
const WORKFLOW_INDEX: Section = {
  id: "workflow-index",
  layer: "task",
  heading: "Workflow index",
  parts: [
    textPart(
      [
        "| Workflow | Use it when | Roles, in order | Owner gate |",
        "| --- | --- | --- | --- |",
        "| setup | the book is not set up, or its setup was interrupted | Strategist, Bookkeeper, Compliance Checker | approves the instruments, strategy, digest, profile and policy, then the positions |",
        "| status | the owner asks where the portfolio stands | Portfolio Analyst, Compliance Checker | none |",
        "| update | a new export, or a trade to record | Bookkeeper, Compliance Checker | approves the new positions and resolves unknown rows |",
      ].join("\n"),
    ),
  ],
  required: true,
};

export function deskLead(reads: PackReads): PackBuilder {
  const inbox = currentSection({
    prefix: ROLE,
    name: "inbox",
    id: "inbox",
    layer: "situation",
    heading: "Inbox",
    parts: ({ asOf }) => {
      const open = reads.unknowns();
      if (!open.ok) return open;
      const { count, table } = open.value;
      const list =
        count > INBOX_UNKNOWNS_MAX
          ? "The open unknowns are listed in the section Open unknowns.\n"
          : table;
      return {
        ok: true,
        value: [
          textPart(`Open unknowns: ${count}\n\n`),
          {
            heads: ["policy", "positions"],
            render: () => {
              const read = reads.unvalued(asOf);
              return read.ok
                ? { ok: true, value: `Unvalued holdings: ${read.value.count}` }
                : read;
            },
          },
          ...(count === 0 ? [] : [textPart(`\n${list}`)]),
        ],
      };
    },
  });
  const openUnknowns = currentSection({
    prefix: ROLE,
    name: "unknowns",
    id: "open-unknowns",
    layer: "situation",
    heading: "Open unknowns",
    parts: () => {
      const open = reads.unknowns();
      if (!open.ok) return open;
      const { count, table } = open.value;
      return {
        ok: true,
        value: count > INBOX_UNKNOWNS_MAX ? [textPart(table)] : null,
      };
    },
  });
  const book = [
    reportSection(reads, ROLE, "strategy-digest"),
    reportSection(reads, ROLE, "profile"),
    inbox,
    openUnknowns,
  ];
  return {
    role: ROLE,
    workflows: ["setup", "status", "update"],
    // The engine reads it after sections(), which has returned any fault.
    get budgetBytes() {
      const budget = reads.budget(ROLE);
      return budget.ok ? budget.value : 0;
    },
    kinds: book.map((s) => s.kind),
    prices: ({ asOf, heads }) => {
      if (heads.policy === null || heads.positions === null) {
        return { ok: true, value: null };
      }
      const read = reads.unvalued(asOf);
      return read.ok ? { ok: true, value: read.value.prices } : read;
    },
    sections: (input) => {
      const refused = refuseSubjects(input);
      if (refused !== undefined) return refused;
      const budget = reads.budget(ROLE);
      if (!budget.ok) return budget;
      const charter = charterSection(reads);
      if (!charter.ok) return charter;
      const rest = listed(book, input);
      if (!rest.ok) return rest;
      return {
        ok: true,
        value: [charter.value, WORKFLOW_INDEX, ...rest.value],
      };
    },
  };
}
