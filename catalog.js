// Shared by the offline page and the Node CLI. Keys use JSON Pointer escaping.
"use strict";
const TextFit = (() => {
  const pointer = key => key.replaceAll("~", "~0").replaceAll("/", "~1");

  function flatten(obj) {
    const result = new Map();
    function visit(value, path, depth) {
      if (depth > 64) throw Error("Catalog nesting exceeds 64 levels");
      if (path && typeof value === "string") {
        result.set(path, value);
      } else if (value && typeof value === "object" && !Array.isArray(value)) {
        for (const [key, child] of Object.entries(value)) {
          visit(child, path + "/" + pointer(key), depth + 1);
        }
      } else {
        throw Error("Expected a string at " + (path || "the root object"));
      }
    }
    visit(obj, "", 0);
    if (!result.size) throw Error("The catalog has no strings");
    return result;
  }

  // Deliberately limited to simple named placeholders. Preserve multiplicity.
  function tokens(text) {
    return (text.match(/\{\{\s*[\w.-]+\s*\}\}|\$\{[\w.-]+\}|\{[\w.-]+\}|%\([\w.-]+\)[sd]|%(?:\d+\$)?[sd]/gu)
      || []).map(t => t.replace(/\s/g, "")).sort();
  }

  function subtract(a, b) {
    const counts = new Map();
    for (const key of b) counts.set(key, (counts.get(key) || 0) + 1);
    return a.filter(key => {
      if (!counts.get(key)) return true;
      counts.set(key, counts.get(key) - 1);
      return false;
    });
  }

  function compare(source, target, options = {}) {
    const a = flatten(source), b = flatten(target);
    const { measure, budget } = options;
    if (measure && !(Number.isFinite(budget) && budget > 0)) throw Error("Invalid pixel budget");
    return [...new Set([...a.keys(), ...b.keys()])].map(key => {
      const from = a.get(key) ?? null, to = b.get(key) ?? null;
      const issues = [];
      let removed = [], added = [];
      if (from === null) issues.push("extra");
      else if (to === null) issues.push("missing");
      else {
        if (from.trim() && !to.trim()) issues.push("blank");
        const first = tokens(from), second = tokens(to);
        removed = subtract(first, second);
        added = subtract(second, first);
        if (removed.length || added.length) issues.push("placeholders");
      }
      const pixels = measure && to !== null ? Math.ceil(measure(to)) : null;
      if (pixels !== null && pixels > budget) issues.push("overflow");
      return { key, from, to, removed, added, pixels, issues };
    });
  }

  return { flatten, tokens, compare };
})();
if (typeof module !== "undefined") module.exports = TextFit;
