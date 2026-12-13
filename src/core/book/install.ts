// The book's install record (ADR-0005 rule 5, `.capdesk/install.json`). CAP-041
// writes it; until then this module is the one source of the book's kit version.

/**
 * The kit version the book's install record names, or null (ADR-0030 decision 8).
 * No install record names a kit version yet, so it reads nothing and gives null.
 * Every writer of a `kit_version` field calls it: the run manifest (CAP-024) and
 * the pack front matter (CAP-026). CAP-041 makes it read the record, and gives
 * it the book root it needs then.
 */
export function bookKitVersion(): string | null {
  return null;
}
