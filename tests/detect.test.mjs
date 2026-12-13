import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInventory } from "../plugins/dev-explained/scripts/lib/inventory.mjs";
import { parsePythonDependencies } from "../plugins/dev-explained/scripts/lib/detect.mjs";
import { cleanup, makeProject } from "./helpers.mjs";

function stacksOf(files) {
  const root = makeProject(files);
  try {
    return buildInventory(root);
  } finally {
    cleanup(root);
  }
}

const ids = (inventory) => inventory.summary.stacks;

test("Next.js from the dependency, with version and router", () => {
  const inventory = stacksOf({
    "package.json": { dependencies: { next: "^15.1.0", react: "^19.0.0" } },
    "app/page.tsx": "export default function Page() { return null; }",
    "pages/api/hello.ts": "export default function handler() {}",
  });
  assert.deepEqual(ids(inventory), ["nextjs"]);
  const next = inventory.stacks[0];
  assert.equal(next.version, "15.1.0");
  assert.deepEqual(next.routers, ["app", "pages"]);
});

test("Next.js from the config file alone (dependency missing)", () => {
  const inventory = stacksOf({ "next.config.ts": "export default {};" });
  assert.deepEqual(ids(inventory), ["nextjs"]);
});

test("React with Vite, and Next.js projects are not also React/Vite", () => {
  const vite = stacksOf({ "package.json": { dependencies: { react: "^18.3.1" }, devDependencies: { vite: "^5.4.0" } } });
  assert.deepEqual(ids(vite), ["react-vite"]);
  const next = stacksOf({ "package.json": { dependencies: { next: "15.0.0", react: "19.0.0" }, devDependencies: { vite: "5.0.0" } } });
  assert.deepEqual(ids(next), ["nextjs"]);
});

test("Create React App uses the REACT_APP_ prefix", () => {
  const inventory = stacksOf({ "package.json": { dependencies: { react: "18.2.0", "react-scripts": "5.0.1" } } });
  assert.deepEqual(ids(inventory), ["react-cra"]);
  assert.ok(inventory.publicEnvPrefixes.includes("REACT_APP_"));
});

test("Express with Mercado Pago, OpenAI and pg libraries", () => {
  const inventory = stacksOf({
    "package.json": { dependencies: { express: "^4.21.0", mercadopago: "^2.0.0", openai: "^4.0.0", pg: "^8.0.0", "express-rate-limit": "^7.0.0" } },
  });
  assert.deepEqual(ids(inventory), ["express"]);
  const libraries = inventory.packages[0].libraries;
  assert.deepEqual(libraries.payments, ["Mercado Pago"]);
  assert.deepEqual(libraries.ai, ["OpenAI"]);
  assert.deepEqual(libraries.orm, ["pg"]);
  assert.deepEqual(libraries.rateLimit, ["express-rate-limit"]);
});

test("Astro from astro.config.mjs", () => {
  const inventory = stacksOf({ "package.json": { dependencies: { astro: "^5.0.0" } }, "astro.config.mjs": "export default {};" });
  assert.deepEqual(ids(inventory), ["astro"]);
  assert.equal(inventory.stacks[0].evidence.length, 2);
});

test("FastAPI from requirements.txt and from a one-line pyproject list", () => {
  const fromRequirements = stacksOf({ "requirements.txt": "# api\nfastapi[standard]>=0.110\nsqlalchemy==2.0.30\nslowapi\n" });
  assert.deepEqual(ids(fromRequirements), ["fastapi"]);
  assert.deepEqual(fromRequirements.packages[0].libraries.orm, ["SQLAlchemy"]);
  assert.deepEqual(fromRequirements.packages[0].libraries.rateLimit, ["slowapi"]);

  const fromPyproject = stacksOf({ "pyproject.toml": '[project]\nname = "api"\ndependencies = ["fastapi>=0.110", "pydantic"]\n' });
  assert.deepEqual(ids(fromPyproject), ["fastapi"]);
});

test("a description that mentions fastapi is not a dependency", () => {
  const names = parsePythonDependencies('[project]\nname = "demo"\ndescription = "A fastapi demo"\n');
  assert.equal(names.has("fastapi"), false);
});

test("Supabase from the folder only (no SDK) counts migrations", () => {
  const inventory = stacksOf({
    "supabase/config.toml": "project_id = 'demo'",
    "supabase/migrations/001_init.sql": "create table t (id int);",
    "supabase/migrations/002_more.sql": "create table u (id int);",
  });
  assert.deepEqual(ids(inventory), ["supabase"]);
  assert.equal(inventory.stacks[0].migrations, 2);
});

test("Firebase from firebase.json and firestore.rules", () => {
  const inventory = stacksOf({ "firebase.json": {}, "firestore.rules": "rules_version = '2';" });
  assert.deepEqual(ids(inventory), ["firebase"]);
  assert.equal(inventory.stacks[0].evidence.length, 2);
});

test("monorepo: one stack per package", () => {
  const inventory = stacksOf({
    "package.json": { name: "monorepo", private: true, workspaces: ["apps/*"] },
    "apps/web/package.json": { name: "web", dependencies: { next: "15.0.0", "@supabase/supabase-js": "2.0.0" } },
    "apps/api/package.json": { name: "api", dependencies: { express: "4.21.0" } },
  });
  const byRoot = inventory.stacks.map((stack) => `${stack.root}:${stack.id}`).sort();
  assert.deepEqual(byRoot, ["apps/api:express", "apps/web:nextjs", "apps/web:supabase"]);
  assert.equal(inventory.packages.length, 3);
});

test("no manifest at all: generic mode", () => {
  const inventory = stacksOf({ "index.js": "console.log('hi');" });
  assert.deepEqual(ids(inventory), []);
  assert.equal(inventory.summary.generic, true);
});

test("a broken package.json does not stop the inventory", () => {
  const inventory = stacksOf({ "package.json": "{ not json", "server.js": "" });
  assert.equal(inventory.summary.generic, true);
  assert.equal(inventory.packages[0].invalidManifest, "package.json");
});
