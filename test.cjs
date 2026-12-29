const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { join } = require("node:path");
const { flatten, tokens, compare } = require("./catalog.js");

test("nested and literal keys stay distinct", () => {
  const a = flatten({"a/b":"x",a:{b:"y"},"~": "z","": "blank"});
  assert.deepEqual([...a.keys()], ["/a~1b","/a/b","/~0","/"]);
});
test("special property names", () => {
  const obj = JSON.parse('{"__proto__":"ok","constructor":"safe"}');
  assert.equal(compare(obj,obj).length, 2);
});
test("reject unsupported shapes", () => {
  for (const o of [null, [], {}, {a:1}, {x:[1]}, {y:null}, "text"]) assert.throws(() => flatten(o));
});
test("depth is bounded", () => {
  let obj = "leaf";
  for (let i=0; i<65; i++) obj = {nested:obj};
  assert.throws(() => flatten(obj), /nesting/);
});
test("missing, extra and blank are different", () => {
  const rows = compare({a:"x", b:"y"}, {b:" ", c:"z"});
  assert.deepEqual(rows.map(r => r.issues), [["missing"],["blank"],["extra"]]);
});
test("placeholder counts and names", () => {
  const [r] = compare({k:"{a}{a}{b}"}, {k:"{a}{c}"});
  assert.deepEqual(r.removed,["{a}","{b}"]);
  assert.deepEqual(r.added,["{c}"]);
});
test("reordering and spacing", () => {
  assert.deepEqual(tokens("{{ n }} {name}"), tokens("{name} {{n}}"));
});
test("preserve syntax", () => {
  assert.deepEqual(tokens("${x} %(a)s %1$d %s {{b}} {a}"), ["${x}","%(a)s","%1$d","%s","{{b}}","{a}"].sort());
});
test("pixel limit is inclusive", () => {
  const sample = {a:"אב", b:"🏡"};
  const rows = compare(sample,sample,{budget:42,measure:s=>s==="אב"?42:42.01});
  assert.deepEqual(rows.map(r=>r.issues),[[],["overflow"]]);
  assert.equal(rows[1].pixels,43);
});
test("one key can have multiple issues", () => {
  const [r] = compare({a:"{n}"},{a:"abc"},{measure:()=>10,budget:9});
  assert.deepEqual(r.issues,["placeholders","overflow"]);
});
test("no width guess in CLI mode", () => {
  assert.equal(compare({x:"Hi"},{x:"שלום"})[0].pixels,null);
});
test("CLI return codes and JSON", () => {
  const run = (...args) => spawnSync(process.execPath, [join(__dirname,"check.cjs"),...args],{cwd:__dirname});
  const ok = run("source.json","target.json","--json");
  assert.equal(ok.status,0);
  assert.equal(JSON.parse(ok.stdout).length,3);
  assert.equal(run("source.json","missing.json").status,2);
  assert.equal(run("source.json","catalog.js").status,2);
  assert.equal(run().status,2);
});
