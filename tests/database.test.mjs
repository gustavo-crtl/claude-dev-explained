import { test } from "node:test";
import assert from "node:assert/strict";
import { buildInventory } from "../plugins/dev-explained/scripts/lib/inventory.mjs";
import { cleanup, makeProject } from "./helpers.mjs";

function inventoryOf(files) {
  const root = makeProject(files);
  try {
    return buildInventory(root, { git: false });
  } finally {
    cleanup(root);
  }
}

test("Supabase calls: table, operation, filters and service role from an imported client", () => {
  const inventory = inventoryOf({
    "package.json": { dependencies: { next: "15.0.0", "@supabase/supabase-js": "2.0.0" } },
    "lib/admin.ts": 'import { createClient } from "@supabase/supabase-js";\nexport const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);',
    "lib/client.ts": '"use client";\nimport { createClient } from "@supabase/supabase-js";\nexport const supabase = createClient("u", "k");',
    "app/api/notes/route.ts": [
      'import { db } from "@/lib/admin";',
      "export async function GET() {",
      '  const { data } = await db.from("notes").select("*").eq("id", 1);',
      '  await db.rpc("redeem_coupon", { code: "x" });',
      '  await db.storage.from("avatars").upload("a.png", file);',
      "}",
    ].join("\n"),
    "components/List.tsx": '"use client";\nimport { supabase } from "@/lib/client";\nexport async function load(user) {\n  return supabase\n    .from("notes")\n    .update({ title: "x" })\n    .match({ owner_id: user.id });\n}',
  });
  const calls = inventory.database.calls.map((call) => `${call.file}:${call.line} ${call.library} ${call.table || call.function || call.bucket} ${call.operation} ${call.side} ${JSON.stringify(call.filters || [])} ${call.serviceRole ?? "-"}`);
  assert.deepEqual(calls, [
    "app/api/notes/route.ts:3 supabase notes select server [\"id\"] true",
    "app/api/notes/route.ts:4 supabase redeem_coupon rpc server [] -",
    "app/api/notes/route.ts:5 supabase-storage avatars storage server [] -",
    "components/List.tsx:4 supabase notes update client [\"owner_id\"] false",
  ]);
});

test("Prisma body passthrough and SQL built with template literals", () => {
  const inventory = inventoryOf({
    "package.json": { dependencies: { express: "4.0.0", "@prisma/client": "5.0.0", pg: "8.0.0" } },
    "routes/users.js": [
      "router.post('/users', async (req, res) => {",
      "  await prisma.user.create({ data: req.body });",
      "  await prisma.post.findUnique({ where: { id: req.params.id } });",
      "  await pool.query(`select * from orders where id = ${req.params.id}`);",
      "  await pool.query('select * from orders where id = $1', [id]);",
      "});",
    ].join("\n"),
  });
  const [create, find, unsafeSql, safeSql] = inventory.database.calls;
  assert.equal(create.passesBody, true);
  assert.deepEqual(find.whereFields, ["id"]);
  assert.equal(find.passesBody, false);
  assert.equal(unsafeSql.interpolated, true);
  assert.equal(unsafeSql.table, "orders");
  assert.equal(safeSql.interpolated, false);
});

test("SQL schema: RLS on and off, policies, functions with semicolons, public buckets", () => {
  const inventory = inventoryOf({
    "supabase/migrations/001.sql": [
      "-- notes",
      "create table if not exists public.notes (",
      "  id uuid primary key,",
      "  owner_id uuid not null,",
      "  constraint notes_owner check (owner_id is not null)",
      ");",
      "alter table public.notes enable row level security;",
      'create policy "anyone" on public.notes for select using (true);',
      'create policy "owner writes" on notes for update to authenticated using (auth.uid() = owner_id) with check ((auth.uid() = owner_id));',
      "create function public.bump() returns void as $$ begin update notes set id = id; end; $$ language plpgsql;",
      'create table "Logs" (id int);',
      "alter table logs disable row level security;",
      "insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true);",
    ].join("\n"),
  });
  const { tables, buckets } = inventory.database.schema;
  const notes = tables.find((table) => table.name === "notes");
  assert.equal(notes.line, 2);
  assert.deepEqual(notes.columns, ["id", "owner_id"]);
  assert.equal(notes.rls, true);
  assert.equal(notes.rlsLine, 7);
  assert.deepEqual(notes.policies.map((policy) => [policy.command, policy.alwaysTrue, policy.roles.join()]), [["select", true, "public"], ["update", false, "authenticated"]]);
  assert.equal(notes.policies[1].withCheck, "(auth.uid() = owner_id)");
  const logs = tables.find((table) => table.name === "logs");
  assert.equal(logs.rls, false);
  assert.equal(logs.rlsLine, 12);
  assert.deepEqual(buckets.map((bucket) => [bucket.line, bucket.public]), [[13, true]]);
});

test("Firebase rules: open rules, test-mode expiry and auth checks", () => {
  const inventory = inventoryOf({
    "firebase.json": {},
    "firestore.rules": [
      "rules_version = '2';",
      "service cloud.firestore {",
      "  match /databases/{database}/documents {",
      "    match /public/{doc} { allow read: if true; }",
      "    match /{document=**} { allow read, write: if request.time < timestamp.date(2026, 1, 1); }",
      "    match /users/{uid} { allow read, write: if request.auth.uid == uid; }",
      "  }",
      "}",
    ].join("\n"),
  });
  assert.deepEqual(inventory.database.firebaseRules.map((rule) => `${rule.line}:${rule.kind}`), ["4:open", "5:test-mode-expiry", "6:auth-check"]);
});
