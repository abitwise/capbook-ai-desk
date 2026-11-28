import { describe, expect, it } from "vitest";
import { sha256, sha256Canonical } from "../../../src/core/model/hash.js";

const FORMAT = /^sha256:[0-9a-f]{64}$/;

describe("sha256", () => {
  it("matches the standard vectors", () => {
    expect(sha256("")).toBe(
      "sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
    expect(sha256("abc")).toBe(
      "sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("hashes a string as its UTF-8 bytes", () => {
    expect(sha256("é")).toBe(sha256(new TextEncoder().encode("é")));
    expect(sha256("é")).not.toBe(sha256(Uint8Array.of(0xe9)));
  });

  it("refuses a string with a lone surrogate instead of hashing U+FFFD", () => {
    expect(() => sha256("\uD800")).toThrow(TypeError);
    expect(() => sha256("\uDBFF")).toThrow("not well-formed");
    expect(() => sha256("a\uDC00b")).toThrow(TypeError);
    expect(sha256("\u{1F600}")).toBe(
      sha256(Uint8Array.of(0xf0, 0x9f, 0x98, 0x80)),
    );
  });

  it("hashes the canonical JSON string", () => {
    expect(sha256Canonical({ b: 1, a: "x" })).toBe(sha256('{"a":"x","b":1}'));
  });

  it("always returns sha256:<64 lowercase hex>", () => {
    for (const result of [
      sha256(""),
      sha256("abc"),
      sha256(Uint8Array.of(0, 255)),
      sha256Canonical({ a: [1, "\u{1F600}"] }),
    ]) {
      expect(result).toMatch(FORMAT);
    }
  });
});
