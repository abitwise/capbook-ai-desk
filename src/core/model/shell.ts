// POSIX shell quoting for the exact commands a command prints (ADR-0007 Output,
// gf-arch18; ASVS V1.2.5). Pure: the same argument gives the same bytes (NFR-01).

const BARE = /^[A-Za-z0-9_./:@%+,-]+$/;

/**
 * An argument as it is when it is not empty and every character is one of
 * A-Z a-z 0-9 _ . / : @ % + , -; otherwise wrapped in single quotes, each `'`
 * written `'\''`. The empty argument is `''`. `=` and `~` are never bare.
 */
export function quoteArg(arg: string): string {
  return BARE.test(arg) ? arg : `'${arg.replaceAll("'", "'\\''")}'`;
}

/** The arguments quoted and joined with one space. */
export function joinCommand(args: readonly string[]): string {
  return args.map(quoteArg).join(" ");
}
