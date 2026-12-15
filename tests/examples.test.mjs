// Every example's inventory must match its expected.json: a few inventory
// facts and the suggested status of each of the 20 terms. The skill
// evaluation reads the same file.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildInventory } from "../plugins/dev-explained/scripts/lib/inventory.mjs";
import { TERMS } from "../plugins/dev-explained/scripts/lib/terms.mjs";
import { EXAMPLES, sideOf } from "./helpers.mjs";

const routeKey = (route) => `${route.method} ${route.fullPath}`;

const CHECKS = {
  mode: (inv, value) => assert.equal(inv.summary.mode, value),
  stacks: (inv, value) => assert.deepEqual(inv.summary.stacks, value),
  generic: (inv, value) => assert.equal(inv.summary.generic, value),
  codeFiles: (inv, value) => assert.equal(inv.summary.codeFiles, value),
  routeCount: (inv, value) => assert.equal(inv.routes.length, value),
  nextRouters: (inv, value) => assert.deepEqual(inv.stacks.find((s) => s.id === "nextjs").routers, value),
  supabaseMigrations: (inv, value) => assert.equal(inv.stacks.find((s) => s.id === "supabase").migrations, value),
  libraries: (inv, value) => {
    for (const [group, names] of Object.entries(value)) assert.deepEqual(inv.packages[0].libraries[group], names, group);
  },
  sides: (inv, value) => {
    for (const [path, side] of Object.entries(value)) assert.equal(sideOf(inv, path), side, path);
  },
  publicSecretNames: (inv, value) => assert.deepEqual(inv.env.variables.filter((v) => v.publicSecretName).map((v) => v.name), value),
  publicByDesign: (inv, value) => {
    for (const name of value) assert.ok(inv.env.variables.find((v) => v.name === name)?.publicByDesign, name);
  },
  serverOnlySecrets: (inv, value) => {
    for (const name of value) {
      const variable = inv.env.variables.find((v) => v.name === name);
      assert.equal(variable?.secretLike, true, name);
      assert.equal(variable.readInClientCode, false, name);
    }
  },
  middlewareCoverage: (inv, value) => {
    for (const [route, coverage] of Object.entries(value)) {
      assert.equal(inv.routes.find((entry) => routeKey(entry) === route)?.middleware?.coverage, coverage, route);
    }
  },
  routesWithoutAuthSignals: (inv, value) => {
    const found = inv.routes.filter((route) => route.kind === "api" && route.authSignals.length === 0).map(routeKey);
    assert.deepEqual(found, value);
  },
  routerMiddlewares: (inv, value) => {
    for (const [route, names] of Object.entries(value)) {
      assert.deepEqual(inv.routes.find((entry) => routeKey(entry) === route)?.routerMiddlewares, names, route);
    }
  },
  dependencies: (inv, value) => {
    for (const [route, names] of Object.entries(value)) {
      assert.deepEqual(inv.routes.find((entry) => routeKey(entry) === route)?.dependencies, names, route);
    }
  },
  webhooks: (inv, value) => assert.deepEqual(inv.webhooks.map((hook) => ({
    file: hook.file,
    gateways: hook.gateways,
    signatureSignals: hook.signals.signature.length,
    paymentLookupSignals: hook.signals.paymentLookup.length,
  })), value),
  tablesWithoutRls: (inv, value) => assert.deepEqual(
    inv.database.schema.tables.filter((table) => table.supabase && table.schema === "public" && !table.rls).map((table) => table.name),
    value,
  ),
  lookupsByIdOnly: (inv, value) => assert.deepEqual(
    inv.database.calls
      .filter((call) => call.operation === "select" && call.serviceRole && call.filters?.length === 1 && call.filters[0] === "id")
      .map((call) => `${call.file}:${call.line}`),
    value,
  ),
  aiCalls: (inv, value) => assert.deepEqual(inv.ai.map(({ file, side, providers, hasTools }) => ({ file, side, providers, hasTools })), value),
  firebaseRules: (inv, value) => assert.deepEqual(inv.database.firebaseRules.map((rule) => `${rule.file}:${rule.line}:${rule.kind}`), value),
};

const examples = readdirSync(EXAMPLES).filter((name) => existsSync(join(EXAMPLES, name, "expected.json")));
const readExpected = (name) => JSON.parse(readFileSync(join(EXAMPLES, name, "expected.json"), "utf8"));

test("there are 8 examples and each one has a status for all 20 terms", () => {
  assert.equal(examples.length, 8);
  for (const name of examples) {
    assert.deepEqual(Object.keys(readExpected(name).terms), TERMS.map((entry) => entry.id), name);
  }
});

test("reduced-mode examples list the statuses accepted from the skill for all 20 terms", () => {
  const statuses = new Set(["found", "partial", "missing", "not-applicable", "outside-code", "unknown"]);
  const reduced = examples.filter((name) => readExpected(name).inventory.mode === "reduced");
  assert.deepEqual(reduced, ["django-recipes"]);
  for (const name of reduced) {
    const accepted = readExpected(name).skill?.accepted;
    assert.ok(accepted, `${name}: skill.accepted`);
    assert.deepEqual(Object.keys(accepted), TERMS.map((entry) => entry.id), name);
    for (const [id, list] of Object.entries(accepted)) {
      assert.ok(Array.isArray(list) && list.length > 0 && list.every((status) => statuses.has(status)), `${name}: ${id}`);
    }
  }
});

for (const name of examples) {
  const expected = readExpected(name);
  test(`${name}: inventory and terms match expected.json`, () => {
    const inventory = buildInventory(join(EXAMPLES, name), { git: false });
    for (const [key, value] of Object.entries(expected.inventory)) {
      assert.ok(CHECKS[key], `unknown key ${key} in ${name}/expected.json`);
      CHECKS[key](inventory, value);
    }
    for (const entry of inventory.terms) assert.equal(entry.status, expected.terms[entry.id], `${name}: ${entry.id}`);
    assert.deepEqual(inventory.startHere.map((entry) => entry.id), expected.startHere);
    // Evidence must point at files that exist in the example (no invented paths).
    const files = new Set(inventory.files.map((file) => file.path));
    for (const entry of inventory.terms) {
      for (const item of entry.evidence) {
        if (item.file.startsWith("tag ") || item.file.startsWith("branch ")) continue;
        assert.ok(files.has(item.file) || existsSync(join(EXAMPLES, name, item.file)), `${name}: ${entry.id} -> ${item.file}`);
      }
    }
  });
}
