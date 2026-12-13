// CAP-039 T3: file sets as text records, `=== <path> ===` LF then the file's text
// (ADR-0005 rule 3). The golden file and the fixture kits use this form, so no
// SKILL.md or agent file with a discoverable name lands in the repository.
const HEADER = /^=== (.+) ===$/;

/** Writes each file as a record, in the given order. */
export function toRecords(files: Iterable<readonly [string, string]>): string {
  let out = "";
  for (const [path, text] of files) {
    if (!text.endsWith("\n")) {
      throw new Error(`toRecords: ${path} does not end with LF`);
    }
    if (text.split("\n").some((l) => HEADER.test(l))) {
      throw new Error(`toRecords: ${path} holds a record header line`);
    }
    out += `=== ${path} ===\n${text}`;
  }
  return out;
}

/** Reads records back into a Map, in record order. */
export function fromRecords(text: string): Map<string, string> {
  const files = new Map<string, string>();
  let path: string | undefined;
  let body: string[] = [];
  const lines = text.split("\n");
  if (lines.at(-1) !== "") throw new Error("fromRecords: no final LF");
  lines.pop();
  const flush = () => {
    if (path !== undefined) files.set(path, body.map((l) => `${l}\n`).join(""));
  };
  for (const line of lines) {
    const header = HEADER.exec(line);
    if (header === null) {
      if (path === undefined)
        throw new Error("fromRecords: text before a header");
      body.push(line);
      continue;
    }
    flush();
    const next = header[1] ?? "";
    if (files.has(next)) throw new Error(`fromRecords: ${next} twice`);
    path = next;
    body = [];
  }
  flush();
  return files;
}
