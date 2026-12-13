import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInventory } from "../plugins/dev-explained/scripts/lib/inventory.mjs";
import { describeEnvName, findEnvReferences } from "../plugins/dev-explained/scripts/lib/env.mjs";
import { cleanup, makeProject } from "./helpers.mjs";

test("findEnvReferences covers Node, Vite, Deno, Python and destructuring, with lines", () => {
  const source = [
    "const a = process.env.API_SECRET;",
    'const b = process.env["DB_URL"];',
    "const c = import.meta.env.VITE_MAPS_KEY;",
    'const d = Deno.env.get("RESEND_API_KEY");',
    'token = os.environ["BOT_TOKEN"]; other = os.getenv("OTHER")',
    "const { STRIPE_SECRET_KEY, PORT: port = 3000 } = process.env;",
    "if (import.meta.env.DEV) {}",
  ].join("\n");
  const found = findEnvReferences(source).map((ref) => `${ref.name}:${ref.line}`).sort();
  assert.deepEqual(found, [
    "API_SECRET:1", "BOT_TOKEN:5", "DB_URL:2", "OTHER:5", "PORT:6", "RESEND_API_KEY:4", "STRIPE_SECRET_KEY:6", "VITE_MAPS_KEY:3",
  ]);
});

test("describeEnvName: public prefix plus secret name is the flaw 3 signal", () => {
  const prefixes = ["NEXT_PUBLIC_", "VITE_"];
  assert.equal(describeEnvName("NEXT_PUBLIC_OPENAI_API_KEY", prefixes).publicSecretName, true);
  assert.equal(describeEnvName("VITE_SUPABASE_SERVICE_ROLE_KEY", prefixes).publicSecretName, true);
  assert.equal(describeEnvName("OPENAI_API_KEY", prefixes).publicSecretName, false);
  const anon = describeEnvName("NEXT_PUBLIC_SUPABASE_ANON_KEY", prefixes);
  assert.equal(anon.publicSecretName, false);
  assert.ok(anon.publicByDesign);
  assert.equal(describeEnvName("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY", prefixes).secretLike, false);
  assert.equal(describeEnvName("VITE_FIREBASE_API_KEY", prefixes).publicSecretName, false);
});

test("real .env files are listed but never read; example files are parsed", () => {
  const marker = "MARKER_VALUE_THAT_MUST_NEVER_APPEAR";
  const root = makeProject({
    "package.json": { dependencies: { next: "15.0.0" } },
    ".env": `ONLY_IN_REAL_ENV=${marker}\n`,
    ".env.local": `ALSO_REAL=${marker}\n`,
    ".env.example": "# comment\nexport FROM_EXAMPLE=\nSECOND_ONE=placeholder\n",
    "app/api/route.ts": "const k = process.env.FROM_EXAMPLE;",
  });
  try {
    const inventory = buildInventory(root);
    const text = JSON.stringify(inventory);
    assert.equal(text.includes(marker), false);
    assert.equal(text.includes("ONLY_IN_REAL_ENV"), false);
    const names = inventory.env.variables.map((variable) => variable.name);
    assert.deepEqual(names, ["FROM_EXAMPLE", "SECOND_ONE"]);
    assert.deepEqual(
      inventory.env.files.map((file) => `${file.path}:${file.example}`).sort(),
      [".env.example:true", ".env.local:false", ".env:false"],
    );
  } finally {
    cleanup(root);
  }
});
