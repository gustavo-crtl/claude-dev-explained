// Detects the stacks of a project from manifests and config files only.
// Works per package, so a monorepo with apps/web (Next.js) and apps/api
// (Express) gets one entry for each.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const STACKS = {
  nextjs: { name: "Next.js", publicEnvPrefixes: ["NEXT_PUBLIC_"] },
  "react-vite": { name: "React (Vite)", publicEnvPrefixes: ["VITE_"] },
  "react-cra": { name: "React (Create React App)", publicEnvPrefixes: ["REACT_APP_"] },
  express: { name: "Express", publicEnvPrefixes: [] },
  supabase: { name: "Supabase", publicEnvPrefixes: [] },
  firebase: { name: "Firebase", publicEnvPrefixes: [] },
  astro: { name: "Astro", publicEnvPrefixes: ["PUBLIC_"] },
  fastapi: { name: "Python (FastAPI)", publicEnvPrefixes: [] },
};

// Libraries that change how a flaw is judged (who verifies webhooks, who
// rate-limits logins, which ORM builds the queries).
const LIBRARY_GROUPS = {
  payments: {
    stripe: "Stripe", mercadopago: "Mercado Pago", asaas: "Asaas",
    "sdk-node-apis-efi": "Efí", "gn-api-sdk-node": "Efí", "sdk-typescript-apis-efi": "Efí",
    pagarme: "Pagar.me", "@pagarme/pagarme-nodejs-sdk": "Pagar.me",
    pagseguro: "PagSeguro", "pagseguro-nodejs": "PagSeguro",
    hotmart: "Hotmart", kiwify: "Kiwify",
    "efipay": "Efí",
  },
  ai: {
    openai: "OpenAI", "@anthropic-ai/sdk": "Anthropic", "@google/generative-ai": "Gemini",
    "@google/genai": "Gemini", ai: "Vercel AI SDK", "@ai-sdk/openai": "Vercel AI SDK",
    "@ai-sdk/anthropic": "Vercel AI SDK", langchain: "LangChain", "@langchain/core": "LangChain",
    anthropic: "Anthropic", "google-generativeai": "Gemini", "google-genai": "Gemini",
  },
  orm: {
    prisma: "Prisma", "@prisma/client": "Prisma", "drizzle-orm": "Drizzle", mongoose: "Mongoose",
    pg: "pg", postgres: "postgres.js", sqlalchemy: "SQLAlchemy", sqlmodel: "SQLModel",
  },
  auth: {
    "@supabase/ssr": "Supabase Auth", "@supabase/auth-helpers-nextjs": "Supabase Auth",
    "next-auth": "Auth.js", "@auth/core": "Auth.js", "@clerk/nextjs": "Clerk",
    "@clerk/clerk-react": "Clerk", "firebase-admin": "Firebase Admin", passport: "Passport",
    "better-auth": "Better Auth", "lucia": "Lucia",
  },
  validation: {
    zod: "Zod", joi: "Joi", yup: "Yup", "express-validator": "express-validator",
    valibot: "Valibot", pydantic: "Pydantic",
  },
  rateLimit: {
    "express-rate-limit": "express-rate-limit", "@upstash/ratelimit": "Upstash Ratelimit",
    "rate-limiter-flexible": "rate-limiter-flexible", slowapi: "slowapi",
  },
  sanitizer: {
    dompurify: "DOMPurify", "isomorphic-dompurify": "DOMPurify", "sanitize-html": "sanitize-html",
    bleach: "bleach", nh3: "nh3",
  },
};

const PYTHON_MANIFESTS = /^(requirements[\w.-]*\.txt|pyproject\.toml|Pipfile)$/;

function dirnameOf(path) {
  const slash = path.lastIndexOf("/");
  return slash === -1 ? "" : path.slice(0, slash);
}

function basenameOf(path) {
  return path.slice(path.lastIndexOf("/") + 1);
}

function joinRelative(dir, name) {
  return dir ? `${dir}/${name}` : name;
}

function readText(root, relativePath) {
  try {
    return readFileSync(join(root, relativePath), "utf8");
  } catch {
    return null;
  }
}

function cleanVersion(range) {
  const match = typeof range === "string" ? range.match(/\d+(\.\d+){0,2}/) : null;
  return match ? match[0] : null;
}

// Package names from requirements.txt, pyproject.toml or Pipfile, lowercased.
export function parsePythonDependencies(text) {
  const names = new Set();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*/, "").trim();
    if (!line || line.startsWith("-") || line.startsWith("[")) continue;
    // `fastapi>=0.110`, `"fastapi[standard]>=0.110",`, `fastapi = "*"`
    const match = line.match(/^["']?([A-Za-z0-9][A-Za-z0-9._-]*)/);
    if (!match) continue;
    const name = match[1].toLowerCase();
    const looksLikeRequirement = /^["']?[A-Za-z0-9._-]+(\[[^\]]*\])?\s*(["',]|[<>=!~;]|=\s*["'{]|$)/.test(line);
    if (looksLikeRequirement) names.add(name);
  }
  // PEP 621 lists can sit on one line: dependencies = ["fastapi>=0.110", "pydantic"]
  for (const match of text.matchAll(/["']([A-Za-z0-9][A-Za-z0-9._-]*)\s*(\[[^\]"']*\])?\s*([<>=!~;][^"']*)?["']/g)) {
    names.add(match[1].toLowerCase());
  }
  return names;
}

function readPackageJson(root, path) {
  const text = readText(root, path);
  if (text === null) return null;
  try {
    const data = JSON.parse(text);
    return {
      name: typeof data.name === "string" ? data.name : null,
      dependencies: { ...(data.devDependencies || {}), ...(data.dependencies || {}) },
      // dev-explained: deploy and migration scripts are evidence for "deploy".
      scripts: data.scripts && typeof data.scripts === "object" ? data.scripts : {},
    };
  } catch {
    return { name: null, dependencies: {}, scripts: {}, invalid: true };
  }
}

/**
 * Every folder with a manifest is a package. Files belong to the deepest
 * package that contains them.
 */
export function findPackages(root, files) {
  const packages = new Map();
  const ensure = (dir) => {
    if (!packages.has(dir)) {
      packages.set(dir, { root: dir || ".", dir, name: null, manifests: [], dependencies: {}, scripts: {}, pythonDependencies: new Set() });
    }
    return packages.get(dir);
  };

  for (const file of files) {
    const name = basenameOf(file);
    const dir = dirnameOf(file);
    if (name === "package.json") {
      const pkg = ensure(dir);
      const data = readPackageJson(root, file);
      pkg.manifests.push(file);
      if (data) {
        pkg.name = pkg.name || data.name;
        Object.assign(pkg.dependencies, data.dependencies);
        Object.assign(pkg.scripts, data.scripts);
        if (data.invalid) pkg.invalidManifest = file;
      }
    } else if (PYTHON_MANIFESTS.test(name)) {
      const pkg = ensure(dir);
      pkg.manifests.push(file);
      const text = readText(root, file);
      if (text) for (const dep of parsePythonDependencies(text)) pkg.pythonDependencies.add(dep);
    }
  }

  // A project with no manifest at all still gets a root package, so the
  // generic mode has somewhere to attach files.
  if (!packages.has("")) ensure("");
  return [...packages.values()].sort((a, b) => a.dir.length - b.dir.length || (a.dir < b.dir ? -1 : 1));
}

export function packageForFile(packages, file) {
  let best = null;
  for (const pkg of packages) {
    if (pkg.dir === "" || file.startsWith(`${pkg.dir}/`)) {
      if (!best || pkg.dir.length > best.dir.length) best = pkg;
    }
  }
  return best;
}

function filesDirectlyIn(files, dir) {
  return files.filter((file) => dirnameOf(file) === dir);
}

function hasFileMatching(files, dir, pattern) {
  return filesDirectlyIn(files, dir).find((file) => pattern.test(basenameOf(file))) || null;
}

function filesUnder(files, dir) {
  return dir ? files.filter((file) => file.startsWith(`${dir}/`)) : files;
}

// Which Next.js router the package uses; affects how files are classified.
function nextRouters(files, dir) {
  const routers = [];
  const inside = filesUnder(files, dir).map((file) => (dir ? file.slice(dir.length + 1) : file));
  if (inside.some((file) => /^(src\/)?app\//.test(file))) routers.push("app");
  if (inside.some((file) => /^(src\/)?pages\//.test(file))) routers.push("pages");
  return routers;
}

function detectInPackage(pkg, files) {
  const deps = pkg.dependencies;
  const has = (name) => Object.prototype.hasOwnProperty.call(deps, name);
  const evidenceFromDep = (name) => ({ file: pkg.manifests.find((m) => m.endsWith("package.json")), signal: `dependency "${name}"` });
  const found = [];
  const add = (id, evidence, extra = {}) => {
    if (evidence.length === 0) return;
    found.push({ id, name: STACKS[id].name, root: pkg.root, ...extra, evidence });
  };

  // Next.js
  {
    const evidence = [];
    if (has("next")) evidence.push(evidenceFromDep("next"));
    const config = hasFileMatching(files, pkg.dir, /^next\.config\.(js|mjs|cjs|ts|mts)$/);
    if (config) evidence.push({ file: config, signal: "Next.js config" });
    add("nextjs", evidence, { version: cleanVersion(deps.next), routers: nextRouters(files, pkg.dir) });
  }

  // React with Vite or Create React App (only when Next.js is not the framework)
  const isNext = found.some((stack) => stack.id === "nextjs");
  if (!isNext && (has("react") || has("react-dom"))) {
    const viteConfig = hasFileMatching(files, pkg.dir, /^vite\.config\.(js|mjs|cjs|ts|mts)$/);
    if (has("vite") || viteConfig) {
      const evidence = [evidenceFromDep(has("react") ? "react" : "react-dom")];
      if (has("vite")) evidence.push(evidenceFromDep("vite"));
      if (viteConfig) evidence.push({ file: viteConfig, signal: "Vite config" });
      add("react-vite", evidence, { version: cleanVersion(deps.react) });
    } else if (has("react-scripts")) {
      add("react-cra", [evidenceFromDep("react-scripts")], { version: cleanVersion(deps.react) });
    }
  }

  // Express
  if (has("express")) add("express", [evidenceFromDep("express")], { version: cleanVersion(deps.express) });

  // Supabase: SDK in package.json or a supabase/ folder with config or migrations
  {
    const evidence = [];
    for (const name of ["@supabase/supabase-js", "@supabase/ssr", "@supabase/auth-helpers-nextjs"]) {
      if (has(name)) evidence.push(evidenceFromDep(name));
    }
    const supabaseDir = joinRelative(pkg.dir, "supabase");
    const supabaseFiles = filesUnder(files, supabaseDir);
    const config = supabaseFiles.find((file) => file === `${supabaseDir}/config.toml`);
    const migrations = supabaseFiles.filter((file) => file.startsWith(`${supabaseDir}/migrations/`) && file.endsWith(".sql"));
    if (config) evidence.push({ file: config, signal: "Supabase CLI config" });
    if (migrations.length) evidence.push({ file: `${supabaseDir}/migrations/`, signal: `${migrations.length} SQL migration(s)` });
    if (pkg.pythonDependencies.has("supabase")) evidence.push({ file: pkg.manifests[0], signal: 'Python package "supabase"' });
    add("supabase", evidence, { migrations: migrations.length });
  }

  // Firebase
  {
    const evidence = [];
    for (const name of ["firebase", "firebase-admin", "firebase-functions"]) {
      if (has(name)) evidence.push(evidenceFromDep(name));
    }
    for (const name of ["firebase.json", "firestore.rules", "storage.rules", "database.rules.json"]) {
      const file = hasFileMatching(files, pkg.dir, new RegExp(`^${name.replace(/\./g, "\\.")}$`));
      if (file) evidence.push({ file, signal: "Firebase config or rules" });
    }
    if (pkg.pythonDependencies.has("firebase-admin")) evidence.push({ file: pkg.manifests[0], signal: 'Python package "firebase-admin"' });
    add("firebase", evidence);
  }

  // Astro
  {
    const evidence = [];
    if (has("astro")) evidence.push(evidenceFromDep("astro"));
    const config = hasFileMatching(files, pkg.dir, /^astro\.config\.(js|mjs|cjs|ts|mts)$/);
    if (config) evidence.push({ file: config, signal: "Astro config" });
    add("astro", evidence, { version: cleanVersion(deps.astro) });
  }

  // FastAPI
  if (pkg.pythonDependencies.has("fastapi")) {
    const manifest = pkg.manifests.find((m) => PYTHON_MANIFESTS.test(basenameOf(m)));
    add("fastapi", [{ file: manifest, signal: 'Python package "fastapi"' }]);
  }

  return found;
}

function librariesOf(pkg) {
  const names = new Set([...Object.keys(pkg.dependencies), ...pkg.pythonDependencies]);
  const result = {};
  for (const [group, catalog] of Object.entries(LIBRARY_GROUPS)) {
    const labels = new Set();
    for (const [dependency, label] of Object.entries(catalog)) {
      if (names.has(dependency)) labels.add(label);
    }
    result[group] = [...labels].sort();
  }
  return result;
}

/**
 * Detects stacks for every package in the project.
 * @returns {{ packages: object[], stacks: object[], generic: boolean }}
 */
export function detectStacks(root, files) {
  const packages = findPackages(root, files);
  const stacks = [];
  const packageSummaries = [];
  for (const pkg of packages) {
    const found = detectInPackage(pkg, files);
    stacks.push(...found);
    const hasManifest = pkg.manifests.length > 0;
    if (!hasManifest && found.length === 0) continue;
    packageSummaries.push({
      root: pkg.root,
      name: pkg.name,
      manifests: pkg.manifests,
      stacks: found.map((stack) => stack.id),
      libraries: librariesOf(pkg),
      ...(pkg.invalidManifest ? { invalidManifest: pkg.invalidManifest } : {}),
    });
  }
  return { packages: packageSummaries, packageObjects: packages, stacks, generic: stacks.length === 0 };
}

export function publicEnvPrefixesFor(stackIds) {
  const prefixes = new Set();
  for (const id of stackIds) for (const prefix of STACKS[id]?.publicEnvPrefixes || []) prefixes.add(prefix);
  // Expo is common in AI-built apps even though it is not a v0.1 stack.
  prefixes.add("EXPO_PUBLIC_");
  return [...prefixes];
}
