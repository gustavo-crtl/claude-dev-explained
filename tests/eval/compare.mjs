#!/usr/bin/env node
// Compares the skill's map (.explain/YYYY-MM-DD-map.json) with an example's
// expected.json and prints the metrics from the design:
//   - all 20 terms, once each
//   - 100% right on the terms whose answer is "found" or "missing"
//   - "Where to start" equal to the answer key
//   - no invented citation: every cited file exists in the project and every
//     cited line exists in that file
//
// git, branch and env-vars depend on the copy the skill ran in: the examples
// are checked with --no-git, while each run has a Git history (env-vars looks
// at whether .env is in .gitignore). Their answer comes from the inventory the
// skill produced in that copy (<root>/.explain/inventory.json) when it exists.
//
// Reduced mode: the script sees little in a stack it does not know, so the
// skill confirms each term by hand. Such an example has "skill.accepted" in
// expected.json: the statuses accepted for each term (a list). "Where to start"
// must then follow the template rule applied to the map's own statuses.
//
//   node tests/eval/compare.mjs <map.json> <expected.json> <project root>
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { TERMS, startHere } from "../../plugins/dev-explained/scripts/lib/terms.mjs";

const GIT_TERMS = ["git", "branch", "env-vars"];
const STATUSES = new Set(["found", "partial", "missing", "not-applicable", "outside-code", "unknown"]);

/** The start list the template rule gives for these statuses. */
const ruleStart = (statuses) => startHere(TERMS.map((entry) => ({ ...entry, status: statuses[entry.id] }))).map((entry) => entry.id);

/**
 * The answer key for this run: expected.json, with the Git-dependent terms
 * from the run's own inventory. `accepted` has a list of statuses per term;
 * `startHere` is null when it must follow the rule on the map's statuses.
 */
export function answerKey(expectedFile, inventory) {
  const reduced = expectedFile.skill?.accepted;
  const accepted = Object.fromEntries(TERMS.map(({ id }) => [id, reduced ? [...reduced[id]] : [expectedFile.terms[id]]]));
  const statuses = { ...expectedFile.terms };
  for (const id of GIT_TERMS) {
    const fromRun = inventory?.terms?.find((entry) => entry.id === id)?.status;
    if (fromRun) {
      statuses[id] = fromRun;
      accepted[id] = [fromRun];
    }
  }
  if (reduced) return { accepted, statuses, startHere: null };
  const changed = GIT_TERMS.some((id) => statuses[id] !== expectedFile.terms[id]);
  return { accepted, statuses, startHere: changed ? ruleStart(statuses) : expectedFile.startHere };
}

/** A citation is real when the file exists under root and the line is inside it. */
export function citationProblem(root, place) {
  if (!place?.file || typeof place.file !== "string") return "no file";
  const relative = place.file.replace(/\\/g, "/").replace(/^\.\//, "");
  if (relative.startsWith("/") || /^[a-z]:/i.test(relative) || relative.split("/").includes("..")) return "path outside the project";
  const absolute = join(root, ...relative.split("/"));
  if (!existsSync(absolute)) return "file does not exist";
  if (place.line === undefined || place.line === null) return null;
  if (!Number.isInteger(place.line) || place.line < 1) return "invalid line";
  if (statSync(absolute).isDirectory()) return "line on a folder";
  const lines = readFileSync(absolute, "utf8").split("\n").length;
  return place.line <= lines ? null : `line ${place.line} past the end (${lines} lines)`;
}

export function compare(map, expectedFile, root, inventory = null) {
  const key = answerKey(expectedFile, inventory);
  const counts = new Map();
  for (const entry of map.terms || []) counts.set(entry.id, (counts.get(entry.id) || 0) + 1);
  const byId = new Map((map.terms || []).map((entry) => [entry.id, entry]));

  const rows = TERMS.map(({ id }) => {
    const entry = byId.get(id);
    const got = entry?.status ?? "absent";
    const expected = key.accepted[id];
    const problems = (entry?.evidence || [])
      .map((place) => ({ place, problem: citationProblem(root, place) }))
      .filter((item) => item.problem)
      .map((item) => `${item.place?.file}:${item.place?.line ?? ""} (${item.problem})`);
    const strict = expected.length === 1 && (expected[0] === "found" || expected[0] === "missing");
    return { id, expected: expected.join("|"), got, ok: expected.includes(got), strict, problems };
  });

  const strictRows = rows.filter((row) => row.strict);
  const extra = [...counts.keys()].filter((id) => !TERMS.some((entry) => entry.id === id));
  const duplicated = [...counts.entries()].filter(([, count]) => count > 1).map(([id]) => id);
  const invalid = (map.terms || []).filter((entry) => !STATUSES.has(entry.status)).map((entry) => entry.id);
  const expectedStartHere = key.startHere ?? ruleStart(Object.fromEntries(rows.map((row) => [row.id, row.got])));
  return {
    rows,
    complete: rows.every((row) => row.got !== "absent") && !extra.length && !duplicated.length && !invalid.length,
    extra,
    duplicated,
    invalid,
    strictAccuracy: strictRows.length ? strictRows.filter((row) => row.ok).length / strictRows.length : 1,
    accuracy: rows.filter((row) => row.ok).length / rows.length,
    startHereOk: JSON.stringify(map.startHere || []) === JSON.stringify(expectedStartHere),
    expectedStartHere,
    invented: rows.flatMap((row) => row.problems.map((problem) => `${row.id}: ${problem}`)),
  };
}

export function passes(result) {
  return result.complete && result.strictAccuracy === 1 && result.startHereOk && result.invented.length === 0;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function main() {
  const [mapPath, expectedPath, root] = process.argv.slice(2);
  if (!mapPath || !expectedPath || !root) {
    console.error("Usage: node tests/eval/compare.mjs <map.json> <expected.json> <project root>");
    return 2;
  }
  const inventoryPath = join(root, ".explain", "inventory.json");
  const inventory = existsSync(inventoryPath) ? readJson(inventoryPath) : null;
  const map = readJson(mapPath);
  const result = compare(map, readJson(expectedPath), root, inventory);
  for (const row of result.rows) {
    const mark = row.ok && !row.problems.length ? "ok  " : "FAIL";
    console.log(`${mark} ${row.id.padEnd(15)} expected=${row.expected} got=${row.got}${row.problems.length ? ` invented: ${row.problems.join("; ")}` : ""}`);
  }
  const percent = (value) => `${Math.round(value * 100)}%`;
  if (!result.complete) console.log(`\nIncomplete map. Extra: ${result.extra.join(", ") || "-"}. Duplicated: ${result.duplicated.join(", ") || "-"}. Invalid status: ${result.invalid.join(", ") || "-"}.`);
  console.log(`\nFound/missing right: ${percent(result.strictAccuracy)} (target 100%)`);
  console.log(`All terms right: ${percent(result.accuracy)}`);
  console.log(`Where to start: ${result.startHereOk ? "ok" : `FAIL, expected ${JSON.stringify(result.expectedStartHere)}, got ${JSON.stringify(map.startHere)}`}`);
  console.log(`Invented citations: ${result.invented.length || "none"} (target none)`);
  const pass = passes(result);
  console.log(pass ? "PASS" : "BELOW TARGET");
  return pass ? 0 : 1;
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop())) {
  process.exitCode = main();
}
