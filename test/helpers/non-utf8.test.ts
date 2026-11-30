// CAP-099 (owner ruling: a platform condition is a skip): the non-UTF-8 name tests of
// doctor and the walk take their branch from the outcome of creating the names, not
// from the platform. These cases drive the classifier with an injected create, so the
// refusal half (macOS) and every other outcome are proven on a Linux host too.
import { writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { tempDir } from "./book.js";
import {
  createNonUtf8Names,
  entriesStartingWithF,
  FE,
  FF,
  NON_UTF8_NAMES,
} from "./non-utf8.js";

function coded(code: string): Error {
  return Object.assign(new Error(`${code}: refused`), { code });
}

describe("createNonUtf8Names", () => {
  it("creates 66 FF then 66 FE", () => {
    expect(NON_UTF8_NAMES).toEqual([
      Buffer.from([0x66, 0xff]),
      Buffer.from([0x66, 0xfe]),
    ]);
    expect([FF, FE]).toEqual(NON_UTF8_NAMES);
    const seen: Buffer[] = [];
    createNonUtf8Names("/d", {
      create: (_dir, name) => {
        seen.push(name);
      },
      platform: "linux",
    });
    expect(seen).toEqual(NON_UTF8_NAMES);
  });

  it.each(["linux", "darwin"] as const)(
    "both creates succeed on %s: accepted",
    (platform) => {
      expect(
        createNonUtf8Names("/d", { create: () => undefined, platform }),
      ).toBe("accepted");
    },
  );

  it("both creates throw EILSEQ on darwin: refused", () => {
    expect(
      createNonUtf8Names("/d", {
        create: () => {
          throw coded("EILSEQ");
        },
        platform: "darwin",
      }),
    ).toBe("refused");
  });

  it("both creates throw EILSEQ on linux: it fails, naming the Linux refusal", () => {
    expect(() =>
      createNonUtf8Names("/d", {
        create: () => {
          throw coded("EILSEQ");
        },
        platform: "linux",
      }),
    ).toThrow("the Linux volume refused a non-UTF-8 name");
  });

  it("a create that throws another code fails, naming the code", () => {
    expect(() =>
      createNonUtf8Names("/d", {
        create: () => {
          throw coded("EACCES");
        },
        platform: "darwin",
      }),
    ).toThrow("EACCES");
  });

  it("66 FF created and 66 FE refused fails, naming both outcomes", () => {
    let call = 0;
    const run = (): unknown =>
      createNonUtf8Names("/d", {
        create: () => {
          call += 1;
          if (call === 2) throw coded("EILSEQ");
        },
        platform: "darwin",
      });
    expect(run).toThrow("66 ff: created, 66 fe: EILSEQ");
  });

  it("an error with no code fails, naming it", () => {
    expect(() =>
      createNonUtf8Names("/d", {
        create: () => {
          throw new Error("odd volume");
        },
        platform: "darwin",
      }),
    ).toThrow("no code (odd volume)");
  });

  it("the default create writes the names into the directory", () => {
    const dir = tempDir();
    const outcome = createNonUtf8Names(dir);
    if (outcome === "accepted") {
      expect(entriesStartingWithF(dir)).toHaveLength(2);
    } else {
      expect(entriesStartingWithF(dir)).toEqual([]);
    }
  });
});

describe("entriesStartingWithF", () => {
  it("lists only the entries whose first byte is 66", () => {
    const dir = tempDir();
    writeFileSync(path.join(dir, "f1"), "x");
    writeFileSync(path.join(dir, "g"), "x");
    expect(entriesStartingWithF(dir)).toEqual([Buffer.from("f1")]);
  });

  it("a fresh directory gives nothing", () => {
    expect(entriesStartingWithF(tempDir())).toEqual([]);
  });
});
