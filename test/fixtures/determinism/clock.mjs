// Synthetic fixture: prints the (faked) current time, so it differs by clock.
process.stdout.write(`${new Date().toISOString()}\n`);
