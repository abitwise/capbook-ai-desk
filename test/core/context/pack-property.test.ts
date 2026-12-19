// CAP-026 criterion 5 (NFR-07): over generated section sizes up to several times
// the budget, no pack exceeds its budget, no required section is dropped, and
// every other section is either whole in the pack or listed. Pure and in memory.
import fc from "fast-check";
import { expect, it } from "vitest";
import { buildPack } from "../../../src/core/context/pack.js";
import { AS_OF } from "../../helpers/compute-book.js";
import {
  builderOf,
  opt,
  part,
  req,
  ROLE,
} from "../../helpers/context-builders.js";

it("criterion 5: no pack is over its budget and nothing is lost", () => {
  const seen = { packs: 0, refused: 0, omitted: 0 };
  const section = fc.record({
    required: fc.boolean(),
    unit: fc.constantFrom("x", "xé", "x漢", "word\n"),
    length: fc.integer({ min: 0, max: 6000 }),
  });
  fc.assert(
    fc.property(
      fc.array(section, { maxLength: 8 }),
      fc.integer({ min: 1200, max: 12000 }),
      (specs, budgetBytes) => {
        const bodies = specs.map((s, i) => ({
          id: `s${String(i)}`,
          required: s.required && s.length < 3000,
          text: `${s.unit.repeat(s.length)}\n`,
        }));
        const built = buildPack(
          {
            asOf: AS_OF,
            role: ROLE,
            workflow: "status",
            subject: [],
            coreVersion: "0",
            kitVersion: null,
            heads: () => ({
              ok: true,
              value: { policy: null, positions: null },
            }),
          },
          [
            builderOf({
              budgetBytes,
              sections: () =>
                bodies.map((b) =>
                  b.required
                    ? req(b.id, part(b.text))
                    : opt(b.id, [part(b.text)]),
                ),
            }),
          ],
        );
        if (!built.ok) {
          seen.refused += 1;
          expect(built.errors.map((e) => e.code)).toEqual([
            "PACK_REQUIRED_OVER_BUDGET",
          ]);
          expect(built.data?.required_bytes).toBeGreaterThan(budgetBytes);
          return;
        }
        const { text, bytes, omitted } = built.value;
        seen.packs += 1;
        seen.omitted += omitted.length;
        expect(bytes).toBe(Buffer.byteLength(text, "utf8"));
        expect(bytes).toBeLessThanOrEqual(budgetBytes);
        const list = text.slice(text.lastIndexOf("\n## Omitted\n"));
        for (const b of bodies) {
          const whole = text.includes(`## Heading ${b.id}\n\n${b.text}\n`);
          expect(whole).toBe(!omitted.includes(b.id));
          if (b.required) expect(whole).toBe(true);
          expect(list.includes(`\n- ${b.id} (`)).toBe(!whole);
        }
      },
    ),
    { numRuns: 300, seed: 26 },
  );
  // Not vacuous: each outcome was reached.
  expect(Math.min(seen.packs, seen.refused, seen.omitted)).toBeGreaterThan(10);
});
