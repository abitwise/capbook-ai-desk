// Synthetic fixture: prints "now" through the clock routes fake-clock.mjs covers
// beyond Date.now and new Date(), one line per route.
const lines = [
  new new Date(0).constructor().toISOString(),
  new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    dateStyle: "short",
  }).format(),
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC" })
    .formatToParts()
    .find((part) => part.type === "year").value,
];
const Temporal = globalThis.Temporal;
if (Temporal === undefined) {
  lines.push("no-temporal");
} else {
  lines.push(
    Temporal.Now.instant().toString(),
    Temporal.Now.plainDateISO("UTC").toString(),
  );
}
process.stdout.write(`${lines.join("\n")}\n`);
