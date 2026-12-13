// Turns the inventory into one entry per term: a suggested status, the
// evidence (file and line) and the facts the skill needs to explain the term
// with the user's own project. The script finds; the model explains. The
// status here is a suggestion the skill may refine, never invent.
//
// Statuses:
//   found           the term is in the project, with file and line
//   partial         it is there in part (login exists, but some routes skip it)
//   missing         it makes sense in this project and is not there
//   not-applicable  it does not apply to this stack
//   outside-code    it lives in the hosting dashboard, not in the code

export const TERMS = [
  { id: "front-end", number: 1, group: "how-a-site-works", kind: "base" },
  { id: "back-end", number: 2, group: "how-a-site-works", kind: "base" },
  { id: "api", number: 3, group: "how-a-site-works", kind: "base" },
  { id: "endpoint", number: 4, group: "how-a-site-works", kind: "base" },
  { id: "database", number: 5, group: "how-a-site-works", kind: "base" },
  { id: "crud", number: 6, group: "how-a-site-works", kind: "base" },
  { id: "authentication", number: 7, group: "security", kind: "risk" },
  { id: "rls", number: 8, group: "security", kind: "risk" },
  { id: "env-vars", number: 9, group: "security", kind: "risk" },
  { id: "middleware", number: 10, group: "security", kind: "base" },
  { id: "rate-limit", number: 11, group: "security", kind: "risk" },
  { id: "cache", number: 12, group: "speed-and-integrations", kind: "improvement" },
  { id: "webhook", number: 13, group: "speed-and-integrations", kind: "risk" },
  { id: "git", number: 14, group: "going-live", kind: "base" },
  { id: "branch", number: 15, group: "going-live", kind: "improvement" },
  { id: "deploy", number: 16, group: "going-live", kind: "base" },
  { id: "staging", number: 17, group: "going-live", kind: "improvement" },
  { id: "migration", number: 18, group: "going-live", kind: "base" },
  { id: "rollback", number: 19, group: "going-live", kind: "improvement" },
  { id: "logs", number: 20, group: "going-live", kind: "base" },
];

const MAX_EVIDENCE = 8;
const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const PUBLIC_AUTH_PATH = /\/(auth|login|signin|sign-in|signup|sign-up|register|callback|logout|reset|forgot)\b/i;

const at = (file, line, text) => ({ file, ...(line ? { line } : {}), ...(text ? { text } : {}) });
const take = (items) => items.slice(0, MAX_EVIDENCE);
const term = (status, reason, evidence = [], facts = {}) => ({ status, reason, evidence: take(evidence), facts });

/** Facts every rule reads, computed once. */
function contextOf(inv) {
  const stacks = new Set(inv.summary.stacks);
  const allLibraries = (group) => [...new Set(inv.packages.flatMap((pkg) => pkg.libraries?.[group] || []))];
  const apiRoutes = inv.routes.filter((route) => route.kind === "api" || route.kind === "action");
  const webhookFiles = new Set(inv.webhooks.map((hook) => hook.file));
  const isProtected = (route) =>
    route.authSignals.length > 0 ||
    route.middleware?.coverage === "covered" ||
    (route.routerMiddlewares || []).length > 0 ||
    (route.dependencies || []).some((name) => /user|auth|admin|token|session/i.test(name));
  const backendService = stacks.has("supabase") ? "Supabase" : stacks.has("firebase") ? "Firebase" : null;
  const serverFiles = inv.files.filter((file) => file.side === "server" || file.side === "both");
  const clientFiles = inv.files.filter((file) => file.side === "client" || file.side === "both");
  const hasDatabase = inv.database.calls.length > 0 || inv.database.schema.tables.length > 0 || allLibraries("orm").length > 0 || Boolean(backendService);
  const hosts = inv.deploy.hosts;
  return { stacks, allLibraries, apiRoutes, webhookFiles, isProtected, backendService, serverFiles, clientFiles, hasDatabase, hosts };
}

// ------------------------------------------------------------ 1. how a site works

function frontEnd(inv, ctx) {
  const frameworks = inv.stacks.filter((stack) => ["nextjs", "react-vite", "react-cra", "astro"].includes(stack.id)).map((stack) => stack.name);
  if (!ctx.clientFiles.length) return term("not-applicable", "no file runs in the browser: this project is back-end only", [], { frameworks });
  return term("found", "files that run in the browser", ctx.clientFiles.map((file) => at(file.path)), {
    frameworks,
    clientFiles: ctx.clientFiles.length,
  });
}

function backEnd(inv, ctx) {
  const evidence = ctx.serverFiles.map((file) => at(file.path));
  if (ctx.serverFiles.length) {
    return term("found", "files that run on the server", evidence, { serverFiles: ctx.serverFiles.length, backendService: ctx.backendService });
  }
  if (ctx.backendService) {
    const stack = inv.stacks.find((entry) => entry.name === ctx.backendService);
    return term("found", `no server code of its own: ${ctx.backendService} is the back-end`, (stack?.evidence || []).map((item) => at(item.file)), {
      serverFiles: 0,
      backendService: ctx.backendService,
    });
  }
  return term("not-applicable", "front-end only: no server code and no back-end service", [], { serverFiles: 0 });
}

function api(inv, ctx) {
  const external = inv.externalApis;
  const aiServices = inv.ai.flatMap((call) => call.providers);
  const services = [...new Set([...external.services.map((service) => service.name), ...aiServices])].sort();
  const evidence = [
    ...ctx.apiRoutes.map((route) => at(route.file, route.line, `${route.method} ${route.fullPath}`)),
    ...external.httpCalls.map((call) => at(call.file, call.line, call.text)),
    ...external.services.flatMap((service) => service.files.map((place) => at(place.file, place.line, service.name))),
  ];
  const facts = { ownApiRoutes: ctx.apiRoutes.length, externalServices: services, externalHosts: external.hosts, backendService: ctx.backendService };
  if (ctx.apiRoutes.length || services.length || external.httpCalls.length) return term("found", "the project has its own API routes or calls other APIs", evidence, facts);
  if (ctx.backendService) return term("found", `the app talks to the ${ctx.backendService} API through its SDK`, [], facts);
  return term("not-applicable", "no API of its own and no calls to other services", [], facts);
}

function endpoint(inv, ctx) {
  const routes = ctx.apiRoutes.map((route) => at(route.file, route.line, `${route.method} ${route.fullPath}`));
  const facts = { count: ctx.apiRoutes.length, pages: inv.routes.filter((route) => route.kind === "page").length };
  if (ctx.apiRoutes.length) return term("found", "API routes with method and path", routes, facts);
  if (ctx.backendService) return term("not-applicable", `no endpoints of its own: the app uses the ones ${ctx.backendService} provides`, [], facts);
  return term("not-applicable", "no API routes", [], facts);
}

function database(inv, ctx) {
  const tables = inv.database.schema.tables.filter((table) => table.schema === "public" || !table.schema);
  const libraries = [...new Set([...inv.database.calls.map((call) => call.library), ...ctx.allLibraries("orm")])].sort();
  const facts = { service: ctx.backendService, libraries, tables: tables.map((table) => table.name) };
  const evidence = [
    ...tables.map((table) => at(table.file, table.line, `table ${table.name}`)),
    ...inv.database.calls.map((call) => at(call.file, call.line, `${call.operation} ${tableOf(call)}`)),
  ];
  if (ctx.hasDatabase) return term("found", "database library, tables or calls", evidence, facts);
  return term("not-applicable", "no database in the code", [], facts);
}

const CRUD_OF = {
  insert: "create", create: "create", add: "create", set: "create", upsert: "create", createMany: "create",
  select: "read", find: "read", findMany: "read", findUnique: "read", findFirst: "read", get: "read", getDocs: "read", getDoc: "read", query: "read",
  update: "update", updateDoc: "update", updateMany: "update",
  delete: "delete", deleteDoc: "delete", remove: "delete", deleteMany: "delete",
};

function crudAction(operation) {
  if (CRUD_OF[operation]) return CRUD_OF[operation];
  if (/^(insert|create|add)/i.test(operation)) return "create";
  if (/^(delete|remove|destroy)/i.test(operation)) return "delete";
  if (/^(update|set|save)/i.test(operation)) return "update";
  if (/^(select|find|get|count|aggregate|with)/i.test(operation)) return "read";
  return null; // rpc, storage, raw SQL, unknown: not one of the four letters
}

const tableOf = (call) => call.table || call.model || call.bucket || "(unknown)";

function crud(inv, ctx) {
  const matrix = {};
  for (const call of inv.database.calls) {
    const action = crudAction(call.operation);
    if (!action) continue;
    const table = tableOf(call);
    matrix[table] ||= { create: 0, read: 0, update: 0, delete: 0 };
    matrix[table][action] += 1;
  }
  const evidence = inv.database.calls.map((call) => at(call.file, call.line, `${call.operation} ${tableOf(call)}`));
  if (inv.database.calls.length) return term("found", "database calls grouped by table and operation", evidence, { matrix });
  if (ctx.hasDatabase) return term("partial", "there is a database but no call the script could read", [], { matrix });
  return term("not-applicable", "no database in the code", [], { matrix });
}

// ------------------------------------------------------------ 2. security

function authentication(inv, ctx) {
  const providers = inv.auth.map((provider) => provider.name);
  const unprotected = ctx.apiRoutes.filter(
    (route) => WRITE_METHODS.has(route.method) && !ctx.webhookFiles.has(route.file) && !PUBLIC_AUTH_PATH.test(route.fullPath) && !ctx.isProtected(route),
  );
  const protectedCount = ctx.apiRoutes.filter(ctx.isProtected).length;
  const facts = { providers, apiRoutes: ctx.apiRoutes.length, protectedRoutes: protectedCount, unprotectedWriteRoutes: unprotected.map((route) => `${route.method} ${route.fullPath}`) };
  const providerEvidence = inv.auth.flatMap((provider) => provider.places.map((place) => at(place.file, place.line, provider.name)));
  const firebaseRuleChecks = inv.database.firebaseRules.filter((rule) => rule.kind === "auth-check");
  const needsLogin = ctx.apiRoutes.some((route) => WRITE_METHODS.has(route.method)) || inv.database.calls.some((call) => call.side === "client");

  if (providers.length || firebaseRuleChecks.length) {
    if (unprotected.length) {
      return term("partial", "there is login, but some routes that change data do not check who is calling", [
        ...providerEvidence.slice(0, 3),
        ...unprotected.map((route) => at(route.file, route.line, `no auth check: ${route.method} ${route.fullPath}`)),
      ], facts);
    }
    return term("found", "login provider and checks on the routes", [...providerEvidence, ...firebaseRuleChecks.map((rule) => at(rule.file, rule.line, rule.text))], facts);
  }
  if (needsLogin) return term("missing", "the app changes data but nothing identifies the user", unprotected.map((route) => at(route.file, route.line, `${route.method} ${route.fullPath}`)), facts);
  return term("not-applicable", "no data that belongs to a user", [], facts);
}

function rls(inv, ctx) {
  if (ctx.stacks.has("firebase")) {
    const rules = inv.database.firebaseRules;
    const open = rules.filter((rule) => rule.kind === "open" || rule.kind === "test-mode-expiry");
    const facts = { engine: "Firebase security rules", rules: rules.length };
    if (!rules.length) return term("outside-code", "Firebase rules are not in the repository: they live in the Firebase console", [], facts);
    if (open.length) return term("partial", "Firebase rules exist, but some allow access without a check", open.map((rule) => at(rule.file, rule.line, rule.text)), facts);
    return term("found", "Firebase security rules play the role of RLS", rules.map((rule) => at(rule.file, rule.line, rule.text)), facts);
  }
  if (!ctx.stacks.has("supabase")) {
    return term("not-applicable", "RLS belongs to Postgres accessed straight from the browser (Supabase); here only the server talks to the database", [], { engine: null });
  }
  const tables = inv.database.schema.tables.filter((table) => table.supabase && (table.schema === "public" || !table.schema));
  const off = tables.filter((table) => !table.rls);
  const facts = { engine: "Postgres RLS (Supabase)", tables: tables.length, withoutRls: off.map((table) => table.name) };
  if (!tables.length) return term("outside-code", "no table in the repository: the tables were created in the Supabase dashboard", [], facts);
  if (!off.length) return term("found", "RLS is on in every table", tables.map((table) => at(table.rlsFile || table.file, table.rlsLine || table.line, `RLS on: ${table.name}`)), facts);
  const status = off.length === tables.length ? "missing" : "partial";
  return term(status, "tables without RLS can be read by anyone with the public key", off.map((table) => at(table.file, table.line, `RLS off: ${table.name}`)), facts);
}

function envVars(inv, ctx) {
  const variables = inv.env.variables;
  const publicSecrets = variables.filter((variable) => variable.publicSecretName);
  const facts = {
    count: variables.length,
    public: variables.filter((variable) => variable.public).map((variable) => variable.name),
    secret: variables.filter((variable) => variable.secretLike && !variable.public).map((variable) => variable.name),
    publicSecrets: publicSecrets.map((variable) => variable.name),
    exampleFile: inv.env.files.find((file) => file.example)?.path || null,
    envIgnored: inv.git.envIgnored ?? null,
  };
  const evidence = variables.flatMap((variable) => (variable.references || []).slice(0, 1).map((ref) => at(ref.file, ref.line, variable.name)));
  if (!variables.length) {
    const usesServices = inv.externalApis.services.length || inv.ai.length || ctx.hasDatabase;
    return usesServices
      ? term("missing", "the app uses services with keys, but reads no environment variable", [], facts)
      : term("not-applicable", "no keys or settings to keep out of the code", [], facts);
  }
  if (publicSecrets.length || inv.git.envIgnored === false) {
    return term("partial", publicSecrets.length ? "a secret key has a public prefix and goes to the browser" : ".env is not in .gitignore", [
      ...publicSecrets.flatMap((variable) => (variable.references || []).slice(0, 1).map((ref) => at(ref.file, ref.line, `public: ${variable.name}`))),
      ...evidence,
    ], facts);
  }
  return term("found", "keys and settings read from the environment", evidence, facts);
}

function middleware(inv, ctx) {
  const next = inv.middleware.map((entry) => at(entry.file, entry.line, `matcher: ${(entry.matchers || []).join(", ") || "all routes"}`));
  const expressGlobal = (inv.express?.globalMiddlewares || []).map((entry) => at(entry.file, entry.line, entry.name));
  const routerLevel = ctx.apiRoutes.filter((route) => (route.routerMiddlewares || []).length || (route.dependencies || []).length);
  const evidence = [...next, ...expressGlobal, ...routerLevel.map((route) => at(route.file, route.line, `${route.method} ${route.fullPath}: ${[...(route.routerMiddlewares || []), ...(route.dependencies || [])].join(", ")}`))];
  const facts = {
    nextMiddleware: inv.middleware.map((entry) => ({ file: entry.file, matchers: entry.matchers })),
    expressGlobal: (inv.express?.globalMiddlewares || []).map((entry) => entry.name),
    routesWithMiddleware: routerLevel.length,
    notCovered: inv.routes.filter((route) => route.middleware?.coverage === "not-covered" && route.kind !== "page").map((route) => `${route.method} ${route.fullPath}`),
  };
  if (evidence.length) return term("found", "code that runs before the routes", evidence, facts);
  if (ctx.apiRoutes.length > 1 && inv.auth.length) return term("missing", "each route repeats its own login check; a middleware would do it in one place", [], facts);
  return term("not-applicable", "few or no routes to protect in one place", [], facts);
}

function rateLimit(inv, ctx) {
  const found = inv.rateLimit;
  const libraries = ctx.allLibraries("rateLimit");
  const exposed = [
    ...ctx.apiRoutes.filter((route) => PUBLIC_AUTH_PATH.test(route.fullPath) && WRITE_METHODS.has(route.method)).map((route) => at(route.file, route.line, `login route: ${route.method} ${route.fullPath}`)),
    ...inv.ai.flatMap((call) => call.calls.slice(0, 1).map((hit) => at(call.file, hit.line, `paid AI call (${call.providers.join(", ")})`))),
  ];
  const facts = { libraries, sensitiveRoutes: exposed.length };
  if (found.count) {
    const limitedFiles = new Set(found.hits.map((hit) => hit.file));
    return term("found", "requests are limited per user or IP", found.hits.map((hit) => at(hit.file, hit.line, hit.text)), { ...facts, limitedFiles: [...limitedFiles] });
  }
  if (exposed.length) return term("missing", "login or paid AI calls without a limit: anyone can repeat them thousands of times", exposed, facts);
  if (ctx.backendService && !ctx.serverFiles.length) return term("outside-code", `${ctx.backendService} applies its own limits in the dashboard`, [], facts);
  return term("not-applicable", "nothing that costs money or guesses passwords", [], facts);
}

// ------------------------------------------------------------ 3. speed and integrations

function cache(inv, ctx) {
  const found = inv.cache;
  const facts = { signals: [...new Set(found.hits.map((hit) => hit.signal))] };
  if (found.count) return term("found", "answers saved for reuse", found.hits.map((hit) => at(hit.file, hit.line, hit.text)), facts);
  const reads = inv.database.calls.filter((call) => crudAction(call.operation) === "read").length;
  if (reads || inv.externalApis.httpCallCount) return term("missing", "every visit asks the database or the API again", [], { ...facts, databaseReads: reads });
  if (ctx.hosts.length) return term("outside-code", "static files are cached by the hosting", [], facts);
  return term("not-applicable", "nothing slow to save", [], facts);
}

function webhook(inv) {
  const facts = { count: inv.webhooks.length, gateways: [...new Set(inv.webhooks.flatMap((hook) => hook.gateways))] };
  if (!inv.webhooks.length) return term("not-applicable", "no route receives notices from other services", [], facts);
  const unsigned = inv.webhooks.filter((hook) => hook.signals.signature.length === 0);
  const evidence = inv.webhooks.map((hook) => at(hook.file, hook.line, `${hook.gateways.join(", ") || "webhook"} → ${hook.path || ""}`.trim()));
  if (unsigned.length) return term("partial", "the webhook exists, but does not check the signature: anyone can fake a payment", evidence, { ...facts, unsigned: unsigned.map((hook) => hook.file) });
  return term("found", "routes that receive notices from other services, with signature check", evidence, facts);
}

// ------------------------------------------------------------ 4. going live

function gitTerm(inv) {
  const git = inv.git;
  if (git.skipped) return term("not-applicable", "Git was not read (--no-git)", [], {});
  if (!git.available) return term("missing", "Git is not installed on this computer", [], {});
  if (!git.isRepo) return term("missing", "the project has no history: every change overwrites the last one", [], {});
  return term("found", "the project has a Git history", [at(".git")], { commits: git.commits, lastCommitDate: git.lastCommitDate, envIgnored: git.envIgnored });
}

function branch(inv) {
  const git = inv.git;
  if (git.skipped) return term("not-applicable", "Git was not read (--no-git)", [], {});
  if (!git.isRepo) return term("missing", "without Git there are no branches", [], {});
  const facts = { current: git.currentBranch, branches: git.branches, remoteBranches: git.remoteBranches };
  if (git.branches.length > 1 || git.remoteBranches.length > 1) return term("found", "more than one line of work", [], facts);
  return term("partial", "only one branch: every test happens on the version that goes live", [], facts);
}

function deploy(inv) {
  const { configs, workflows, scripts, hosts } = inv.deploy;
  const evidence = [
    ...configs.map((config) => at(config.file, null, config.host)),
    ...workflows.filter((workflow) => workflow.deploys).map((workflow) => at(workflow.file, null, "GitHub Actions workflow")),
    ...scripts.map((script) => at(script.file, null, `script "${script.name}": ${script.command}`)),
  ];
  const facts = { hosts, workflows: workflows.filter((workflow) => workflow.deploys).length };
  if (evidence.length) return term("found", "deploy settings in the repository", evidence, facts);
  return term("outside-code", "no deploy file: the deploy is set up in the hosting dashboard (or not done yet)", [], facts);
}

function staging(inv) {
  const signals = inv.staging;
  const facts = { hosts: inv.deploy.hosts };
  if (signals.length) return term("found", "a test environment separate from production", signals.map((signal) => (signal.file ? at(signal.file, null, signal.signal) : at(`branch ${signal.branch}`, null, signal.signal))), facts);
  return term("outside-code", "no sign of a test environment in the code; preview deploys are set up in the hosting", [], facts);
}

function migration(inv, ctx) {
  const migrations = inv.migrations;
  const facts = { tools: migrations.tools.map((entry) => entry.tool), total: migrations.total };
  if (migrations.total) return term("found", "database changes saved as numbered files", migrations.tools.map((entry) => at(entry.first, null, `${entry.tool}: ${entry.count} migration(s)`)), facts);
  if (ctx.stacks.has("firebase") && !ctx.stacks.has("supabase")) return term("not-applicable", "Firestore has no fixed tables, so there is nothing to migrate", [], facts);
  const schemaFiles = [...new Set(inv.database.schema.tables.map((table) => table.file))];
  if (schemaFiles.length || ctx.allLibraries("orm").length) {
    return term("missing", "the database structure changes by hand, with no history of each change", schemaFiles.map((file) => at(file, null, "schema without migrations")), facts);
  }
  if (ctx.backendService) return term("outside-code", `the tables were made in the ${ctx.backendService} dashboard, with no history in the code`, [], facts);
  return term("not-applicable", "no database in the code", [], facts);
}

function rollback(inv) {
  const down = inv.migrations.down;
  const tags = inv.git.tags || [];
  const facts = { downMigrations: inv.migrations.downCount, tags: tags.slice(-5), hosts: inv.deploy.hosts };
  const evidence = [...down.map((entry) => at(entry.file, entry.line, entry.signal)), ...tags.slice(-3).map((tag) => at(`tag ${tag}`, null, "Git tag"))];
  if (evidence.length) return term("found", "a way back to an earlier version", evidence, facts);
  return term("outside-code", "going back to an earlier version is done in the hosting (or with Git), not in the code", [], facts);
}

function logs(inv, ctx) {
  const { loggers, console: consoleCalls } = inv.logs;
  const facts = { loggers: [...new Set(loggers.hits.map((hit) => hit.signal))], consoleCalls: consoleCalls.count, hosts: inv.deploy.hosts };
  if (loggers.count) return term("found", "a logger or error tracker records what happens", loggers.hits.map((hit) => at(hit.file, hit.line, hit.text)), facts);
  if (consoleCalls.count && ctx.serverFiles.length) return term("partial", "only console.log/print: it shows up in the hosting logs, without levels or alerts", consoleCalls.hits.map((hit) => at(hit.file, hit.line, hit.text)), facts);
  if (ctx.serverFiles.length) return term("missing", "the server records nothing: when something breaks, there is no trace", [], facts);
  return term("outside-code", "without a server of its own, the logs live in the hosting and the back-end service dashboards", [], facts);
}

const RULES = {
  "front-end": frontEnd, "back-end": backEnd, api, endpoint, database, crud,
  authentication, rls, "env-vars": envVars, middleware, "rate-limit": rateLimit,
  cache, webhook, git: gitTerm, branch, deploy, staging, migration, rollback, logs,
};

/** @returns {object[]} one entry per term, in learning order */
export function buildTerms(inv) {
  // No code yet: every term is taught with a generic example, so no status
  // would mean anything.
  if (inv.summary.mode === "learn") {
    return TERMS.map((meta) => ({ ...meta, ...term("not-applicable", "no code yet: learn mode") }));
  }
  const ctx = contextOf(inv);
  return TERMS.map((meta) => ({ ...meta, ...RULES[meta.id](inv, ctx) }));
}

/**
 * Three priorities for "where to start": risk first, then base, then
 * improvement; inside each kind, missing before partial, in learning order.
 */
export function startHere(terms) {
  const kindOrder = { risk: 0, base: 1, improvement: 2 };
  const statusOrder = { missing: 0, partial: 1 };
  return terms
    .filter((entry) => entry.status in statusOrder)
    .sort((a, b) => kindOrder[a.kind] - kindOrder[b.kind] || statusOrder[a.status] - statusOrder[b.status] || a.number - b.number)
    .slice(0, 3)
    .map((entry) => ({ id: entry.id, kind: entry.kind, status: entry.status, reason: entry.reason }));
}
