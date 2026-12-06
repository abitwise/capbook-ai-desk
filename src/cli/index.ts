#!/usr/bin/env node
import { hostname } from "node:os";
import { run } from "./main.js";

// No git child fetches a missing object from a promisor remote (ADR-0004 gf-arch48).
process.env.GIT_NO_LAZY_FETCH = "1";
// Every git child reads objects with replacement refs off, so a planted
// refs/replace/ entry cannot hide a raced blob (ADR-0004 gf-arch69).
process.env.GIT_NO_REPLACE_OBJECTS = "1";
// On git 2.19 to 2.41 a core.useReplaceRefs=true from any config source turns
// replacement refs back on after the line above; the entry goes last, the
// inherited value stays first and intact (ADR-0004 gf-arch79).
const inherited = process.env.GIT_CONFIG_PARAMETERS;
const entry = "'core.usereplacerefs=false'";
process.env.GIT_CONFIG_PARAMETERS =
  inherited === undefined || inherited === "" ? entry : `${inherited} ${entry}`;
// The one place the process state is read (ADR-0002 rule 1).
const result = await run(process.argv.slice(2), {
  now: new Date(),
  env: process.env,
  cwd: process.cwd(),
  host: hostname(),
  pid: process.pid,
});
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exitCode = result.code;
