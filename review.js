"use strict";
const $ = id => document.getElementById(id);
const ctx = document.createElement("canvas").getContext("2d");
const issueName = {missing:"Missing", extra:"Extra key", blank:"Blank",
                   placeholders:"Placeholder mismatch", overflow:"Too wide"};
let report;
function node(tag, text, cls) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

function card(row) {
  const el = node("article");
  const top = node("div", undefined, "top");
  const ok = !row.issues.length;
  top.append(node("code", row.key),
    node("span", ok ? "Fits" : row.issues.map(i => issueName[i]).join(" · "), ok ? "flag good" : "flag"));
  el.append(top, node("p", "Source · " + (row.from ?? "—")));
  if (row.to !== null) {
    const line = node("div", undefined, "preview");
    const over = row.pixels > report.budget;
    const frame = node("div", row.to || " ", over ? "frame over" : "frame");
    frame.style.width = report.budget + "px";
    frame.style.fontSize = report.fontSize + "px";
    frame.dir = report.direction;
    if (over) frame.tabIndex = 0;
    const gap = row.pixels - report.budget;
    line.append(frame, node("small", row.pixels + " px" + (over ? " · " + gap + " over" : "")));
    el.append(line);
    if (over) el.append(node("p", "Full text · " + row.to));
  }
  if (row.removed.length) el.append(node("p", "Restore " + row.removed.join(", "), "note"));
  if (row.added.length) el.append(node("p", "Unexpected " + row.added.join(", "), "note"));
  return el;
}

function show() {
  if (!report) return;
  const term = $("search").value.toLowerCase(), filter = $("filter").value;
  const visible = report.rows.filter(r => {
    if (![r.key,r.from,r.to].some(v => v?.toLowerCase().includes(term))) return false;
    if (filter === "all") return true;
    if (filter === "keys") return r.issues.some(i => ["missing","extra"].includes(i));
    if (filter === "review") return r.issues.length > 0;
    if (filter === "ok") return !r.issues.length;
    return r.issues.includes(filter);
  });
  const cards = visible.slice(0,200).map(card);
  if (visible.length > 200) cards.push(node("p", "Showing 200 of " + visible.length + ". Narrow your search or export all."));
  $("rows").replaceChildren(...(cards.length ? cards : [node("p","No matching strings.")]));
}

function invalid(message) {
  report = null;
  $("count").textContent = "Check your input";
  $("save").disabled = true;
  $("rows").replaceChildren();
  $("error").textContent = message;
}

function catalog(id) {
  try { return JSON.parse($(id).value.replace(/^\uFEFF/, "")); }
  catch (e) { throw Error((id === "source" ? "Source" : "Translation") + " JSON — " + e.message); }
}

function update() {
  const budget = Number($("budget").value), fontSize = Number($("size").value);
  const direction = $("dir").value;
  $("px").textContent = budget + " px";
  try {
    ctx.font = fontSize + "px system-ui, sans-serif";
    ctx.direction = direction === "auto" ? "inherit" : direction;
    const measure = text => ctx.measureText(text.replace(/[\r\n\t]/g, " ")).width;
    const rows = TextFit.compare(catalog("source"), catalog("target"), {measure, budget});
    report = {budget, fontSize, direction, rows};
    $("count").textContent = rows.filter(r => r.issues.length).length + " of " + rows.length + " need review";
    $("error").textContent = "";
    $("save").disabled = false;
    show();
  } catch (e) { invalid(e.message); }
}

function example() {
  $("source").value = JSON.stringify({cart:{pay:"Pay now",greet:"Hi, {name}",items:"{{count}} items",empty:"Empty cart",help:"Help"}}, null, 2);
  $("target").value = JSON.stringify({cart:{pay:"Zahlung jetzt abschließen",greet:"Hallo, {user}",items:"{{count}} Artikel",empty:"Warenkorb leeren"}}, null, 2);
  $("filter").value = "all";
  $("search").value = "";
  update();
}

for (const id of ["source","target","budget","size","dir"]) $(id).oninput = update;
for (const f of document.querySelectorAll("input[type=file]")) {
  f.onchange = async () => {
    const file = f.files[0];
    if (!file) return;
    const dest = $(f.dataset.for);
    try {
      if (file.size > 2 * 1024 * 1024) throw Error("Select a JSON file under 2 MiB.");
      dest.value = await file.text();
      update();
    } catch (e) { dest.value = ""; invalid(e.message); }
    f.value = "";
  };
}
$("save").onclick = () => {
  const a = node("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], {type:"application/json"}));
  a.download = "textfit-report.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$("demo").onclick = example;
$("filter").onchange = $("search").oninput = show;
example();
