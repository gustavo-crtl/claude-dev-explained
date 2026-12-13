// Detectors added for dev-explained: the terms the app-safety inventory does
// not cover (external APIs, auth provider, rate limit, cache, deploy, staging,
// migration, rollback, logs). Each one returns evidence with file and line and
// never reads real .env files (readSource refuses them).
import { lineFinder, lineText, matchesWithLines } from "./text.mjs";

const MAX_HITS = 12;

function basenameOf(path) {
  return path.slice(path.lastIndexOf("/") + 1);
}

/** Every line of every file in `files` that matches one of the named patterns. */
function scan(files, readSource, patterns, { maxHits = MAX_HITS } = {}) {
  const hits = [];
  for (const file of files) {
    const source = readSource(file);
    if (source === null) continue;
    const lineOf = lineFinder(source);
    const seenLines = new Set();
    for (const [label, pattern] of Object.entries(patterns)) {
      const global = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`);
      for (const { line } of matchesWithLines(source, global, lineOf)) {
        if (seenLines.has(line)) continue;
        seenLines.add(line);
        hits.push({ file, line, signal: label, text: lineText(source, line) });
      }
    }
  }
  hits.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
  return { count: hits.length, hits: hits.slice(0, maxHits) };
}

const sourceFilesOf = (classified) =>
  classified.filter((file) => !["build", "test", "database"].includes(file.side)).map((file) => file.path);

// ---------------------------------------------------------------- API

// SDKs of services called over the internet. AI and payments come from the
// inventory too; these are the other common ones in AI-built apps.
const SERVICE_IMPORTS = {
  Stripe: /from\s+["']stripe["']|require\(\s*["']stripe["']\)|^\s*import\s+stripe\b/m,
  "Mercado Pago": /from\s+["']mercadopago["']|require\(\s*["']mercadopago["']\)/,
  Resend: /from\s+["']resend["']|require\(\s*["']resend["']\)/,
  SendGrid: /@sendgrid\/mail/,
  Twilio: /from\s+["']twilio["']|require\(\s*["']twilio["']\)/,
  OpenAI: /from\s+["']openai["']|require\(\s*["']openai["']\)|^\s*(from\s+openai\s+import|import\s+openai)\b/m,
  Anthropic: /@anthropic-ai\/sdk|^\s*(from\s+anthropic\s+import|import\s+anthropic)\b/m,
  Gemini: /@google\/generative-ai|@google\/genai/,
  "Vercel AI SDK": /from\s+["']ai["']/,
  Cloudinary: /from\s+["']cloudinary["']|require\(\s*["']cloudinary["']\)/,
  "AWS SDK": /@aws-sdk\/|^\s*import\s+boto3\b/m,
};

const HTTP_CALL = /\b(fetch|axios(?:\.(?:get|post|put|patch|delete))?|ky|got|requests\.(?:get|post|put|patch|delete)|httpx\.(?:get|post|AsyncClient|Client))\s*\(\s*[`"']https?:\/\/([^/`"'$\s]+)/g;

export function collectExternalApis(classified, readSource) {
  const calls = [];
  const services = new Map();
  for (const file of sourceFilesOf(classified)) {
    const source = readSource(file);
    if (source === null) continue;
    const lineOf = lineFinder(source);
    for (const { match, line } of matchesWithLines(source, HTTP_CALL, lineOf)) {
      const host = match[2].toLowerCase();
      if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|$)/.test(host)) continue;
      calls.push({ file, line, host, text: lineText(source, line) });
    }
    for (const [name, pattern] of Object.entries(SERVICE_IMPORTS)) {
      const global = new RegExp(pattern.source, `${pattern.flags.replace("g", "")}g`);
      const first = matchesWithLines(source, global, lineOf)[0];
      if (!first) continue;
      if (!services.has(name)) services.set(name, []);
      services.get(name).push({ file, line: first.line });
    }
  }
  return {
    httpCalls: calls.slice(0, MAX_HITS),
    httpCallCount: calls.length,
    hosts: [...new Set(calls.map((call) => call.host))].sort(),
    services: [...services.entries()]
      .map(([name, places]) => ({ name, files: places.slice(0, 5) }))
      .sort((a, b) => (a.name < b.name ? -1 : 1)),
  };
}

// ---------------------------------------------------------------- auth

const AUTH_PATTERNS = {
  "Supabase Auth": /\bsupabase\.auth\.\w+|auth\.uid\(\)/,
  "Auth.js": /from\s+["']next-auth|getServerSession\s*\(|from\s+["']@auth\//,
  Clerk: /@clerk\//,
  // Import-based only: signInWithPassword() also exists in Supabase.
  "Firebase Auth": /from\s+["']firebase\/auth["']|firebase-admin\/auth|\badmin\.auth\(\)/,
  JWT: /jsonwebtoken|\bjwt\.(sign|verify|encode|decode)\(|from\s+["']jose["']|^\s*(import\s+jwt|from\s+jose\s+import)\b/m,
  Passport: /from\s+["']passport|require\(\s*["']passport/,
  "Better Auth": /from\s+["']better-auth/,
  Lucia: /from\s+["']lucia/,
  "FastAPI security": /OAuth2PasswordBearer|HTTPBearer|from\s+fastapi\.security\s+import/,
  "Password hashing": /\bbcrypt\b|\bargon2\b|passlib|scrypt\(/,
};

export function collectAuthProviders(classified, readSource) {
  const providers = new Map();
  for (const file of sourceFilesOf(classified)) {
    const source = readSource(file);
    if (source === null) continue;
    const lineOf = lineFinder(source);
    for (const [name, pattern] of Object.entries(AUTH_PATTERNS)) {
      const global = new RegExp(pattern.source, `${pattern.flags.replace("g", "")}g`);
      const first = matchesWithLines(source, global, lineOf)[0];
      if (!first) continue;
      if (!providers.has(name)) providers.set(name, []);
      providers.get(name).push({ file, line: first.line, text: lineText(source, first.line) });
    }
  }
  return [...providers.entries()]
    .map(([name, places]) => ({ name, places: places.slice(0, 5), fileCount: places.length }))
    .sort((a, b) => (a.name < b.name ? -1 : 1));
}

// ---------------------------------------------------------------- rate limit

const RATE_LIMIT_PATTERNS = {
  "express-rate-limit": /express-rate-limit|\brateLimit\s*\(/,
  "Upstash Ratelimit": /@upstash\/ratelimit|new\s+Ratelimit\s*\(|Ratelimit\.(slidingWindow|fixedWindow|tokenBucket)/,
  "rate-limiter-flexible": /rate-limiter-flexible|RateLimiter(Memory|Redis)\b/,
  slowapi: /\bslowapi\b|@limiter\.limit\(/,
  "custom limiter": /\b(limiter|rateLimiter)\.(limit|check|consume)\s*\(/,
};

export function collectRateLimit(classified, readSource) {
  return scan(sourceFilesOf(classified), readSource, RATE_LIMIT_PATTERNS);
}

// ---------------------------------------------------------------- cache

const CACHE_PATTERNS = {
  "Next.js revalidate": /export\s+const\s+revalidate\s*=|\brevalidate(Path|Tag)\s*\(|next\s*:\s*\{\s*revalidate|unstable_cache\s*\(|["']use cache["']/,
  "Cache-Control header": /Cache-Control/i,
  Redis: /from\s+["'](ioredis|redis|@upstash\/redis)["']|require\(\s*["'](ioredis|redis)["']\)|^\s*import\s+redis\b/m,
  "Python cache": /@(functools\.)?(lru_cache|cache)\b/,
  "client cache": /\bstaleTime\s*:|\bgcTime\s*:|\bcacheTime\s*:|from\s+["']swr["']/,
  "in-memory cache": /from\s+["'](lru-cache|node-cache)["']/,
};

export function collectCache(classified, readSource, rateLimit = { hits: [] }) {
  const result = scan(sourceFilesOf(classified), readSource, CACHE_PATTERNS);
  // Redis that only stores rate-limit counters is not a cache for the user.
  const limiterFiles = new Set(rateLimit.hits.map((hit) => hit.file));
  const hits = result.hits.filter((hit) => !(hit.signal === "Redis" && limiterFiles.has(hit.file)));
  return { count: result.count - (result.hits.length - hits.length), hits };
}

// ---------------------------------------------------------------- logs

const LOGGER_PATTERNS = {
  pino: /from\s+["']pino["']|require\(\s*["']pino["']\)/,
  winston: /from\s+["']winston["']|require\(\s*["']winston["']\)/,
  "Python logging": /^\s*import\s+logging\b|logging\.getLogger\(/m,
  Sentry: /@sentry\/|sentry_sdk/,
  structlog: /\bstructlog\b/,
  morgan: /from\s+["']morgan["']|require\(\s*["']morgan["']\)/,
};
const CONSOLE_PATTERN = { console: /\bconsole\.(log|error|warn|info)\s*\(|^\s*print\(/m };

export function collectLogs(classified, readSource) {
  const files = sourceFilesOf(classified);
  return {
    loggers: scan(files, readSource, LOGGER_PATTERNS),
    console: scan(files, readSource, CONSOLE_PATTERN, { maxHits: 5 }),
  };
}

// ---------------------------------------------------------------- deploy and staging

const DEPLOY_FILES = [
  { pattern: /^vercel\.json$/, host: "Vercel" },
  { pattern: /^netlify\.toml$/, host: "Netlify" },
  { pattern: /^wrangler\.(toml|json|jsonc)$/, host: "Cloudflare" },
  { pattern: /^Dockerfile$/, host: "Docker" },
  { pattern: /^(docker-)?compose\.ya?ml$|^docker-compose\.ya?ml$/, host: "Docker Compose" },
  { pattern: /^fly\.toml$/, host: "Fly.io" },
  { pattern: /^render\.ya?ml$/, host: "Render" },
  { pattern: /^railway\.(json|toml)$/, host: "Railway" },
  { pattern: /^Procfile$/, host: "Heroku" },
  { pattern: /^app\.ya?ml$/, host: "Google App Engine" },
  { pattern: /^amplify\.ya?ml$/, host: "AWS Amplify" },
];

const STAGING_ENV_FILE = /^\.env\.(staging|stage|preview|homolog\w*|hml|qa|test)$/i;
const STAGING_WORD = /\b(staging|stage|preview|homolog\w*|hml|qa)\b/i;

function firebaseHosting(readSource, file) {
  const text = readSource(file);
  return text !== null && /"hosting"\s*:/.test(text);
}

/**
 * @param {string[]} walkedFiles every walked file
 * @param {(file: string) => string|null} readSource
 * @param {object[]} packageObjects packages from detectStacks()
 */
export function collectDeploy(walkedFiles, readSource, packageObjects) {
  const configs = [];
  const workflows = [];
  const scripts = [];
  for (const file of walkedFiles) {
    const name = basenameOf(file);
    for (const { pattern, host } of DEPLOY_FILES) {
      if (pattern.test(name)) configs.push({ file, host });
    }
    if (name === "firebase.json" && firebaseHosting(readSource, file)) configs.push({ file, host: "Firebase Hosting" });
    if (/^\.github\/workflows\/[^/]+\.ya?ml$/.test(file)) {
      const text = readSource(file) || "";
      const deploys = /deploy|vercel|netlify|wrangler|firebase|fly(ctl)?\b|docker\s+push|gh-pages|pages/i.test(text);
      const environments = [...text.matchAll(/^\s*environment\s*:\s*(?:\n\s*name\s*:\s*)?["']?([\w-]+)/gm)].map((match) => match[1]);
      workflows.push({ file, deploys, environments: [...new Set(environments)] });
    }
  }
  for (const pkg of packageObjects) {
    const packageScripts = pkg.scripts || {};
    for (const [name, command] of Object.entries(packageScripts)) {
      if (/deploy|release|publish/i.test(name)) {
        scripts.push({ file: pkg.root === "." ? "package.json" : `${pkg.root}/package.json`, name, command: String(command).slice(0, 120) });
      }
    }
  }
  return { configs, workflows, scripts, hosts: [...new Set(configs.map((config) => config.host))] };
}

export function collectStaging(walkedFiles, readSource, deploy, gitInfo) {
  const signals = [];
  for (const file of walkedFiles) {
    const name = basenameOf(file);
    // Only the name of a real env file is used; its content is never read.
    if (STAGING_ENV_FILE.test(name)) signals.push({ file, signal: "env file for another environment" });
    if (name === ".firebaserc") {
      const text = readSource(file) || "";
      if (STAGING_WORD.test(text)) signals.push({ file, signal: "Firebase project alias for another environment" });
    }
    if (/^wrangler\.(toml|json|jsonc)$/.test(name)) {
      const text = readSource(file) || "";
      if (/\[env\.\w+\]|"env"\s*:/.test(text)) signals.push({ file, signal: "Cloudflare environments" });
    }
  }
  for (const workflow of deploy.workflows) {
    const named = workflow.environments.filter((env) => STAGING_WORD.test(env));
    if (named.length) signals.push({ file: workflow.file, signal: `workflow environment: ${named.join(", ")}` });
  }
  const branchNames = [...(gitInfo?.branches || []), ...(gitInfo?.remoteBranches || []).map((name) => name.replace(/^[^/]+\//, ""))];
  const stagingBranches = [...new Set(branchNames.filter((name) => /^(develop|dev|staging|stage|homolog\w*|hml|preview)$/i.test(name)))];
  for (const branch of stagingBranches) signals.push({ branch, signal: "branch used as a test environment" });
  return signals;
}

// ---------------------------------------------------------------- migrations and rollback

const MIGRATION_DIRS = [
  { pattern: /(^|\/)supabase\/migrations\/[^/]+\.sql$/, tool: "Supabase" },
  { pattern: /(^|\/)prisma\/migrations\/[^/]+\/migration\.sql$/, tool: "Prisma" },
  { pattern: /(^|\/)drizzle\/[^/]*\.sql$/, tool: "Drizzle" },
  { pattern: /(^|\/)(alembic|migrations)\/versions\/[^/]+\.py$/, tool: "Alembic" },
  { pattern: /(^|\/)migrations\/[^/]+\.(js|ts|cjs|mjs)$/, tool: "Knex or similar" },
  { pattern: /(^|\/)(db\/)?migrations?\/[^/]+\.sql$/, tool: "SQL migrations" },
];

const DOWN_PATTERNS = {
  knex: /exports\.down\s*=|export\s+(async\s+)?function\s+down\s*\(/,
  alembic: /^def\s+downgrade\s*\(/m,
};

export function collectMigrations(walkedFiles, readSource) {
  const found = new Map();
  for (const file of walkedFiles) {
    const entry = MIGRATION_DIRS.find(({ pattern }) => pattern.test(file));
    if (!entry) continue;
    if (!found.has(entry.tool)) found.set(entry.tool, []);
    found.get(entry.tool).push(file);
  }
  const tools = [...found.entries()].map(([tool, files]) => ({ tool, count: files.length, first: files[0], last: files[files.length - 1] }));
  const allFiles = [...found.values()].flat();

  const down = [];
  for (const file of allFiles) {
    if (/\.down\.sql$/.test(file)) {
      down.push({ file, signal: "down migration file" });
      continue;
    }
    const text = readSource(file) || "";
    for (const [label, pattern] of Object.entries(DOWN_PATTERNS)) {
      const match = text.match(pattern);
      if (match) {
        const line = text.slice(0, match.index).split("\n").length;
        down.push({ file, line, signal: `${label} down function` });
        break;
      }
    }
  }
  const configs = walkedFiles.filter((file) => /^(drizzle\.config\.(ts|js|mjs)|alembic\.ini|knexfile\.(js|ts))$/.test(basenameOf(file)));
  return { tools, total: allFiles.length, configs, down: down.slice(0, MAX_HITS), downCount: down.length };
}
