// CAP-024 T3: the ADR-0020 decision 4 dispatch table (criterion 5 at the core).
import { describe, expect, it } from "vitest";
import { resolveDispatch } from "../../../src/core/run/commands.js";

const FORCED = {
  code: "DISPATCH_FORCED",
  message: "the book's dispatch setting forces role-load mode",
  field: "dispatch",
};
const REQUIRED = {
  code: "DISPATCH_REQUIRED",
  message: "the book's dispatch setting is auto, so run start needs --dispatch",
  field: "dispatch",
  hint: "pass --dispatch spawn or --dispatch role-load",
};

describe("resolveDispatch: the 6 rows", () => {
  it.each([
    ["auto", "spawn", { ok: true, mode: "spawn", forced: false }],
    ["auto", "role-load", { ok: true, mode: "role-load", forced: false }],
    ["auto", undefined, { ok: false, error: REQUIRED }],
    [
      "role-load",
      "spawn",
      { ok: true, mode: "role-load", forced: true, warning: FORCED },
    ],
    ["role-load", "role-load", { ok: true, mode: "role-load", forced: false }],
    ["role-load", undefined, { ok: true, mode: "role-load", forced: false }],
  ] as const)("config %s, flag %s", (setting, flag, want) => {
    expect(resolveDispatch(setting, flag)).toEqual(want);
  });
});
