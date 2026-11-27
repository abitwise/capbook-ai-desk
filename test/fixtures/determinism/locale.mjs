// Synthetic fixture: prints a locale-formatted number, so it differs by LANG.
process.stdout.write(`${(1234.5).toLocaleString()}\n`);
