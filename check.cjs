"use strict";
const fs = require("node:fs");
const { compare } = require("./catalog.js");

function check(args) {
  const json = args.at(-1) === "--json";
  if (json) args.pop();
  if (args.length !== 2) throw Error("Usage: node check.cjs source.json target.json [--json]");
  const [source, target] = args.map(path => JSON.parse(fs.readFileSync(path, "utf8").replace(/^\uFEFF/, "")));
  const rows = compare(source, target);
  const issues = rows.filter(r => r.issues.length);
  if (json) console.log(JSON.stringify(rows, null, 2));
  else {
    for (const r of issues) {
      console.log(JSON.stringify(r.key), r.issues.join(", "),
        ...r.removed.map(t => "-" + t), ...r.added.map(t => "+" + t));
    }
    console.log(issues.length + " of " + rows.length + " keys need review (content only)");
  }
  return issues.length ? 1 : 0;
}
try { process.exitCode = check(process.argv.slice(2)); }
catch (error) { console.error(error.message); process.exitCode = 2; }
