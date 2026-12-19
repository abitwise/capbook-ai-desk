# Privacy

What capdesk sends to your model provider, what it keeps for good, and what removing data costs. The examples use synthetic data only (account `ACC-1`, instrument `ETF-WORLD`).

## What reaches your model provider

capdesk runs inside the coding-agent harness you choose. Whatever the agent reads during a desk workflow goes to that harness's model provider: context packs, command output, your strategy, your policy, your positions and the artifacts it works on. capdesk does not control that path.

capdesk itself makes no network call in M0 and sends no telemetry. Later releases call only the price provider and the notifier you configure.

Read your provider's data terms before you put real holdings in a book.

## Book history is permanent

capdesk stores some files once and never changes or deletes them. They are content-addressed, and a correction is a new version, not an edit:

- `policy/`: every policy version.
- `positions/`: every positions version.
- `imports/`: every raw import file.
- `runs/<run>/proposals/`: every proposal a run made.
- `runs/<run>/packs/`: every context pack a run stored.

A stored context pack is a copy of the parts of the book a role needed. It can hold positions, account ids, policy, strategy, strategy digest, profile, open unknowns and report text. Removing a version or an import file does not remove the copies in packs.

The ledger (`.capdesk/ledger.jsonl`) is append-only. Each approved write adds one entry, and that entry holds the approval text exactly as you gave it (`--approval` or `--approval-file`). That text is permanent too.

The reason given to `capdesk run abandon --reason`, by you or your agent, is stored exactly as given in `runs/<run>/manifest.yaml`. No capdesk command changes or removes it afterwards. `capdesk run status --json` prints it, so it reaches your model provider when your agent runs that command. Keep account numbers and other personal details out of it.

A raw import file holds one account's rows in the nine allow-listed columns, byte for byte. That includes the account id as you typed it, which can be a real account number, and any `isin` or `symbol` cell text. A column outside the allow-list is refused, so it is never stored.

With `git.autocommit` on (the default), every write is also committed to the book's own git history. Deleting a stored file by hand does not remove it from that history.

## Pushing the book

capdesk never pushes. If you push the book, the whole history goes to the git host: every stored version, every raw import file, every run record (manifests, proposals and context packs) and the ledger. Use a private repository of your own.

## Removing data

capdesk has no command that removes stored data, and it does not support removal. Removing a stored file means rewriting the book repository's history outside capdesk, on every clone and every remote. That rewrite also leaves git's own backup refs and reflog entries, which have to be cleared as well.

The ledger still lists a removed file, so capdesk sees the removal as an edit made outside capdesk. The cost was measured on a synthetic book with two position versions, V1 and then V2 (the head), after the history was rewritten to drop one file from every commit and from the working tree. The results are the same whether V1 is dropped (case a) or the head is dropped (case b). Each run exits 2:

| Run                           | Codes                                                             |
| ----------------------------- | ----------------------------------------------------------------- |
| `capdesk doctor`              | errors `FILE_MISSING` and `UNCOMMITTED`, both at the dropped path |
| `capdesk positions import`    | error `FILE_MISSING`, warning `OUT_OF_BAND_PENDING`               |
| `capdesk ledger adopt <path>` | error `NOT_ADOPTABLE`: a deletion cannot be adopted               |

In words:

- A write refuses until the file is back. The import above wrote nothing: the book, the ledger and the commits were unchanged.
- `ledger adopt` cannot record the deletion, and it changed nothing either.
- No capdesk command clears the finding. `capdesk doctor` keeps reporting it.
- Two reads were measured and both refuse: `capdesk doctor` (above) and `capdesk positions diff`, which exits 2 with the error `FILE_MISSING` and the warning `OUT_OF_BAND_PENDING`. Other reads were not measured.

So removing stored data ends capdesk writes on that book until the file is restored. This page gives no recovery procedure and no legal advice; whether a data-protection law applies to you is a question for a person qualified to answer it.
