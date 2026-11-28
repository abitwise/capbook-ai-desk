// Synthetic fixture: prints the local hour of the epoch, so it differs by TZ.
process.stdout.write(`${new Date(0).getHours()}\n`);
