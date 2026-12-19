// The Strategist's pack (CAP-028; design 6.3, ADR-0008, ADR-0026 gf-arch8): the
// charter, the M0 preset, and what the book has of the strategy text, the policy and
// the owner profile. No required section needs a head, so setup starts on a fresh book.
import { mdFence } from "../../model/escape.js";
import type { Built, PackBuilder, Section } from "../builders.js";
import {
  charterSection,
  currentSection,
  listed,
  refuseSubjects,
  reportSection,
  storedBody,
  textPart,
  type PackReads,
} from "./shared.js";

const ROLE = "strategist";
const PRESET = "presets/passive-core";

function presetSection(reads: PackReads): Built<Section> {
  const strategy = reads.kit(`${PRESET}/strategy.md`);
  if (!strategy.ok) return strategy;
  const policy = reads.kit(`${PRESET}/policy.yaml`);
  if (!policy.ok) return policy;
  return {
    ok: true,
    value: {
      id: "preset",
      layer: "task",
      heading: "Preset passive-core",
      parts: [
        textPart(`File strategy.md:\n\n${mdFence(strategy.value, "md")}\n`),
        textPart(`File policy.yaml:\n\n${mdFence(policy.value, "yaml")}`),
      ],
      required: true,
    },
  };
}

export function strategist(reads: PackReads): PackBuilder {
  const strategy = currentSection({
    prefix: ROLE,
    name: "strategy",
    id: "strategy",
    layer: "standing",
    heading: "Strategy text",
    parts: () => {
      const read = reads.strategy();
      return read.ok
        ? {
            ok: true,
            value: [textPart(storedBody(read.value, "strategy text"))],
          }
        : read;
    },
  });
  const policy = currentSection({
    prefix: ROLE,
    name: "policy",
    id: "policy",
    layer: "standing",
    heading: "Policy",
    parts: ({ heads }) => ({
      ok: true,
      value: [
        {
          heads: ["policy"],
          render: () => {
            // The engine renders this part only when the book has a policy head.
            const read = reads.policy(heads.policy as string);
            return read.ok
              ? { ok: true, value: mdFence(read.value, "yaml") }
              : read;
          },
        },
      ],
    }),
  });
  const book = [strategy, policy, reportSection(reads, ROLE, "profile")];
  return {
    role: ROLE,
    workflows: ["setup"],
    // The engine reads it after sections(), which has returned any fault.
    get budgetBytes() {
      const budget = reads.budget(ROLE);
      return budget.ok ? budget.value : 0;
    },
    kinds: book.map((s) => s.kind),
    prices: () => ({ ok: true, value: null }),
    sections: (input) => {
      const refused = refuseSubjects(input);
      if (refused !== undefined) return refused;
      const budget = reads.budget(ROLE);
      if (!budget.ok) return budget;
      const charter = charterSection(reads);
      if (!charter.ok) return charter;
      const preset = presetSection(reads);
      if (!preset.ok) return preset;
      const rest = listed(book, input);
      if (!rest.ok) return rest;
      return { ok: true, value: [charter.value, preset.value, ...rest.value] };
    },
  };
}
