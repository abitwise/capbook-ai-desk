// QE/E2E cases for the CAP-001 licence gate (ADR-0001, NFR-12).
// The ADR-0001 vite 7 pin exists because vite 8 pulls lightningcss (MPL-2.0). These
// cases keep the gate refusing that licence, and near-miss ids, if the pin drifts.
import { describe, expect, it } from "vitest";
import { licenceProblems } from "../../scripts/check-licences.mjs";

describe("licenceProblems refuses licences outside the ADR-0001 allowlist", () => {
  it("names an MPL-2.0 package, the vite 8 / lightningcss case", () => {
    expect(
      licenceProblems({
        packages: {
          "": { version: "0.0.0", license: "FSL-1.1-MIT" },
          "node_modules/fixture-css-lib": {
            version: "1.33.0",
            license: "MPL-2.0",
          },
          "node_modules/fixture-ok-lib": { version: "1.0.0", license: "MIT" },
        },
      }),
    ).toEqual(["node_modules/fixture-css-lib 1.33.0 MPL-2.0"]);
  });

  it("matches ids exactly: case and whitespace variants fail closed", () => {
    expect(
      licenceProblems({
        packages: {
          "node_modules/fixture-a": { version: "1.0.0", license: "mit" },
          "node_modules/fixture-b": { version: "1.0.0", license: "MIT " },
          "node_modules/fixture-c": { version: "1.0.0", license: "" },
        },
      }),
    ).toEqual([
      "node_modules/fixture-a 1.0.0 mit",
      "node_modules/fixture-b 1.0.0 MIT ",
      "node_modules/fixture-c 1.0.0 ",
    ]);
  });
});
