import { after, test } from "node:test";
import assert from "node:assert/strict";
import { answerKey, citationProblem, compare, passes } from "./eval/compare.mjs";
import { TERMS } from "../plugins/dev-explained/scripts/lib/terms.mjs";
import { cleanup, makeProject } from "./helpers.mjs";

const root = makeProject({ "server.js": "line 1\nline 2\nline 3\n", "routes/login.js": "a\nb\n" });
after(() => cleanup(root));

const statuses = Object.fromEntries(TERMS.map(({ id }) => [id, "found"]));
Object.assign(statuses, { "rate-limit": "missing", rls: "not-applicable", git: "not-applicable", branch: "not-applicable", staging: "outside-code" });
const expected = { terms: statuses, startHere: ["rate-limit"] };

function mapWith(overrides = {}, startHere = ["rate-limit"]) {
  return {
    terms: TERMS.map(({ id }) => ({ id, status: statuses[id], evidence: statuses[id] === "found" ? [{ file: "server.js", line: 2 }] : [], ...overrides[id] })),
    startHere,
  };
}

test("a map equal to the answer key passes", () => {
  const result = compare(mapWith(), expected, root);
  assert.equal(result.complete, true);
  assert.equal(result.strictAccuracy, 1);
  assert.equal(result.startHereOk, true);
  assert.deepEqual(result.invented, []);
  assert.equal(passes(result), true);
});

test("a wrong found/missing status, a wrong start and an invented line all fail", () => {
  const result = compare(mapWith({
    "rate-limit": { status: "found", evidence: [{ file: "routes/login.js", line: 40 }] },
    cache: { evidence: [{ file: "lib/cache.js", line: 1 }] },
  }, []), expected, root);
  assert.equal(result.strictAccuracy < 1, true);
  assert.equal(result.startHereOk, false);
  // Rows follow the term order: rate-limit (11) comes before cache (12).
  assert.deepEqual(result.invented, [
    "rate-limit: routes/login.js:40 (line 40 past the end (3 lines))",
    "cache: lib/cache.js:1 (file does not exist)",
  ]);
  assert.equal(passes(result), false);
});

test("a missing or duplicated term makes the map incomplete", () => {
  const map = mapWith();
  map.terms.pop();
  map.terms.push({ ...map.terms[0] });
  const result = compare(map, expected, root);
  assert.equal(result.complete, false);
  assert.deepEqual(result.duplicated, ["front-end"]);
});

test("git, branch and env-vars come from the run's inventory, and the start list follows", () => {
  const inventory = { terms: [{ id: "git", status: "found" }, { id: "branch", status: "partial" }, { id: "env-vars", status: "partial" }, { id: "cache", status: "missing" }] };
  const key = answerKey(expected, inventory);
  assert.equal(key.statuses.git, "found");
  assert.equal(key.statuses.branch, "partial");
  assert.equal(key.statuses["env-vars"], "partial");
  assert.equal(key.statuses.cache, "found", "other terms keep the answer key");
  assert.deepEqual(key.startHere, ["rate-limit", "env-vars", "branch"]);
});

test("reduced mode: accepted statuses, and the start list follows the map's own statuses", () => {
  const accepted = Object.fromEntries(TERMS.map(({ id }) => [id, [statuses[id]]]));
  accepted.cache = ["found", "partial"];
  const reduced = { terms: statuses, startHere: [], skill: { accepted } };
  // cache partial is accepted; the rule then puts it after rate-limit.
  const good = compare(mapWith({ cache: { status: "partial", evidence: [] } }, ["rate-limit", "cache"]), reduced, root);
  assert.equal(passes(good), true);
  assert.equal(good.rows.find((row) => row.id === "cache").expected, "found|partial");
  // A start list that does not follow the map's statuses fails.
  const badStart = compare(mapWith({ cache: { status: "partial", evidence: [] } }, ["rate-limit"]), reduced, root);
  assert.equal(badStart.startHereOk, false);
  assert.deepEqual(badStart.expectedStartHere, ["rate-limit", "cache"]);
  // A status outside the list fails, and a single found/missing stays strict.
  const wrong = compare(mapWith({ "rate-limit": { status: "unknown", evidence: [] } }, []), reduced, root);
  assert.equal(wrong.strictAccuracy < 1, true);
  assert.equal(passes(wrong), false);
});

test("citations outside the project or without a valid line are rejected", () => {
  assert.equal(citationProblem(root, { file: "../secret.txt" }), "path outside the project");
  assert.equal(citationProblem(root, { file: "C:/Windows/win.ini" }), "path outside the project");
  assert.equal(citationProblem(root, { file: "server.js", line: 0 }), "invalid line");
  assert.equal(citationProblem(root, { file: "routes", line: 1 }), "line on a folder");
  assert.equal(citationProblem(root, { file: "./routes/login.js" }), null);
  assert.equal(citationProblem(root, { file: "routes\\login.js", line: 2 }), null);
});
