// Decides where each code file runs: server, client (the browser), both,
// database (SQL and security rules) or build tooling. Flaw 3 depends on this:
// a secret is only exposed when it reaches a file that ships to the browser.
import { packageForFile } from "./detect.mjs";

const JS_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts"];
const CODE_EXTENSIONS = new Set([...JS_EXTENSIONS, ".vue", ".svelte", ".astro", ".py", ".html", ".sql"]);
const FIREBASE_RULES = /^(firestore\.rules|storage\.rules|database\.rules\.json)$/;

export function extensionOf(path) {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot).toLowerCase() : "";
}

export function isCodeFile(path) {
  const name = path.slice(path.lastIndexOf("/") + 1);
  return CODE_EXTENSIONS.has(extensionOf(path)) || FIREBASE_RULES.test(name);
}

export function isJavaScriptLike(path) {
  return JS_EXTENSIONS.includes(extensionOf(path));
}

/** "use client" / "use server" as the first statement, after comments. */
export function readDirective(source) {
  const withoutComments = source.replace(/^(\s*(\/\/[^\n]*\n|\/\*[\s\S]*?\*\/))*\s*/, "");
  const match = withoutComments.match(/^["'](use client|use server)["']/);
  return match ? match[1] : null;
}

/** Module specifiers from import, export-from, require() and import(). */
export function readImports(source) {
  const specifiers = new Set();
  const patterns = [
    /\bimport\s+(?:type\s+)?[\s\S]*?\bfrom\s*["']([^"']+)["']/g,
    /\bimport\s*["']([^"']+)["']/g,
    /\bexport\s+(?:type\s+)?[\s\S]*?\bfrom\s*["']([^"']+)["']/g,
    /\brequire\(\s*["']([^"']+)["']\s*\)/g,
    /\bimport\(\s*["']([^"']+)["']\s*\)/g,
  ];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) specifiers.add(match[1]);
  }
  return [...specifiers];
}

function relativeToPackage(file, pkg) {
  return pkg.dir ? file.slice(pkg.dir.length + 1) : file;
}

function normalizePath(path) {
  const parts = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts.join("/");
}

/** Local names bound by each import: import a, { b, c as d } from "x" -> a, b, d. */
export function readNamedImports(source) {
  const result = [];
  const pattern = /\bimport\s+(?!type\b)([\w$]+)?\s*,?\s*(?:\{([^}]*)\})?\s*from\s*["']([^"']+)["']/g;
  for (const match of source.matchAll(pattern)) {
    const names = [];
    if (match[1]) names.push(match[1]);
    for (const part of (match[2] || "").split(",")) {
      const pieces = part.trim().split(/\s+as\s+/);
      const local = (pieces[1] || pieces[0]).trim();
      if (/^[\w$]+$/.test(local)) names.push(local);
    }
    result.push({ specifier: match[3], names });
  }
  for (const match of source.matchAll(/\b(?:const|let|var)\s+(?:([\w$]+)|\{([^}]*)\})\s*=\s*require\(\s*["']([^"']+)["']\s*\)/g)) {
    const names = match[1] ? [match[1]] : match[2].split(",").map((part) => part.split(":").pop().trim()).filter((name) => /^[\w$]+$/.test(name));
    result.push({ specifier: match[3], names });
  }
  return result;
}

export function resolveImport(specifier, fromFile, pkg, fileSet) {
  let bases;
  const fromDir = fromFile.includes("/") ? fromFile.slice(0, fromFile.lastIndexOf("/")) : "";
  if (specifier.startsWith("./") || specifier.startsWith("../")) {
    bases = [normalizePath(`${fromDir}/${specifier}`)];
  } else if (/^[@~]\//.test(specifier)) {
    // The usual tsconfig alias points to the package root or to src/.
    const rest = specifier.slice(2);
    const prefix = pkg.dir ? `${pkg.dir}/` : "";
    bases = [`${prefix}src/${rest}`, `${prefix}${rest}`];
  } else {
    return null; // a dependency from node_modules
  }
  for (const base of bases) {
    if (fileSet.has(base)) return base;
    for (const extension of JS_EXTENSIONS) {
      if (fileSet.has(base + extension)) return base + extension;
    }
    for (const extension of JS_EXTENSIONS) {
      if (fileSet.has(`${base}/index${extension}`)) return `${base}/index${extension}`;
    }
  }
  return null;
}

const isBuildConfig = (name) =>
  /^(next|vite|astro|tailwind|postcss|eslint|vitest|jest|playwright|svelte|webpack|rollup|babel|prettier|drizzle)\.config\.[cm]?[jt]s$/.test(name) ||
  /^\.?(eslintrc|prettierrc|babelrc)(\.[cm]?[jt]s|\.json)?$/.test(name);

const isTestFile = (relative) =>
  /(^|\/)(__tests__|tests?|e2e|cypress)\//.test(relative) || /\.(test|spec)\.[cm]?[jt]sx?$/.test(relative) || /(^|\/)test_[^/]+\.py$/.test(relative);

/**
 * First pass: rules that do not need the import graph.
 * `fixed` means the side cannot change when another file imports this one.
 */
function classifyByRules(file, pkg, stackIds, source) {
  const relative = relativeToPackage(file, pkg);
  const name = relative.slice(relative.lastIndexOf("/") + 1);
  const extension = extensionOf(file);
  const result = (side, reason, fixed = true) => ({ side, reason, fixed });
  const has = (id) => stackIds.includes(id);

  if (isBuildConfig(name)) return result("build", "build or tooling config");
  if (isTestFile(relative)) return result("test", "test file");

  if (FIREBASE_RULES.test(name)) return result("database", "Firebase security rules");
  if (extension === ".sql") {
    if (/^supabase\/migrations\//.test(relative)) return result("database", "Supabase migration");
    return result("database", "SQL file");
  }
  if (/^supabase\/functions\//.test(relative)) return result("server", "Supabase Edge Function");
  if (has("firebase") && /^functions\//.test(relative)) return result("server", "Firebase Cloud Function");

  if (isJavaScriptLike(file) && source !== null) {
    const directive = readDirective(source);
    if (directive === "use client") return result("client", '"use client" directive');
    if (directive === "use server") return result("server", '"use server" directive (Server Actions)');
    if (/\bimport\s*["']server-only["']/.test(source)) return result("server", 'imports "server-only"');
    if (/\bimport\s*["']client-only["']/.test(source)) return result("client", 'imports "client-only"');
  }

  if (has("nextjs")) {
    if (/^(src\/)?middleware\.[cm]?[jt]s$/.test(relative)) return result("server", "Next.js middleware");
    if (/^(src\/)?instrumentation\.[cm]?[jt]s$/.test(relative)) return result("server", "Next.js instrumentation");
    if (/^(src\/)?app\/(.+\/)?route\.[cm]?[jt]sx?$/.test(relative)) return result("server", "Next.js Route Handler");
    if (/^(src\/)?pages\/api\//.test(relative)) return result("server", "Next.js API route (Pages Router)");
    if (/^(src\/)?app\//.test(relative) && isJavaScriptLike(file)) {
      // Server Component by default, but becomes client code if a client file imports it.
      return result("server", "Next.js Server Component (no \"use client\")", false);
    }
    if (/^(src\/)?pages\//.test(relative) && isJavaScriptLike(file)) {
      return result("both", "Next.js Pages Router page: rendered on the server and sent to the browser");
    }
    if (/^public\//.test(relative)) return result("client", "Next.js public folder");
  }

  if (has("astro")) {
    if (/^src\/pages\/api\//.test(relative) || /^src\/pages\/.+\.[cm]?[jt]s$/.test(relative)) return result("server", "Astro endpoint");
    if (/^src\/actions\//.test(relative)) return result("server", "Astro Action");
    if (/^src\/middleware(\/index)?\.[cm]?[jt]s$/.test(relative)) return result("server", "Astro middleware");
    if (extension === ".astro") return result("both", "Astro component: frontmatter runs on the server, <script> in the browser");
    if (/^public\//.test(relative)) return result("client", "Astro public folder");
  }

  if (has("react-vite") || has("react-cra")) {
    if (/^(src|public)\//.test(relative) || relative === "index.html") return result("client", "single-page app: everything in src/ runs in the browser");
  }

  if (has("express")) {
    if (/^public\//.test(relative)) return result("client", "Express static folder");
    if (/^views\//.test(relative)) return result("client", "server-rendered template sent to the browser");
  }

  if (has("fastapi")) {
    if (extension === ".py") return result("server", "Python backend");
    if (/^(templates|static)\//.test(relative)) return result("client", "template or static file sent to the browser");
  }

  if (has("express") && isJavaScriptLike(file)) return result("server", "Node.js backend (Express)", false);
  if (extension === ".py") return result("server", "Python file");

  return null; // decided by the import graph
}

/**
 * Classifies every code file.
 * @param {string[]} files all walked files
 * @param {object[]} packages package objects from detectStacks()
 * @param {object[]} stacks stack entries from detectStacks()
 * @param {(file: string) => string | null} readSource
 */
export function classifyFiles(files, packages, stacks, readSource) {
  const codeFiles = files.filter(isCodeFile);
  const fileSet = new Set(files);
  const entries = new Map();
  const importsOf = new Map();

  for (const file of codeFiles) {
    const pkg = packageForFile(packages, file);
    const stackIds = stacks.filter((stack) => stack.root === pkg.root).map((stack) => stack.id);
    const source = isJavaScriptLike(file) ? readSource(file) : null;
    const decided = classifyByRules(file, pkg, stackIds, source);
    entries.set(file, decided ? { ...decided } : { side: "unknown", reason: "not reached from any server or browser entry point", fixed: false, pending: true });
    if (source !== null) {
      const resolved = readImports(source)
        .map((specifier) => resolveImport(specifier, file, pkg, fileSet))
        .filter(Boolean);
      importsOf.set(file, resolved);
    }
  }

  // Client code pulls everything it imports into the browser bundle.
  const propagate = (side, canOverride) => {
    const queue = codeFiles.filter((file) => entries.get(file).side === side);
    const seen = new Set(queue);
    while (queue.length) {
      const file = queue.shift();
      for (const target of importsOf.get(file) || []) {
        const entry = entries.get(target);
        if (!entry || seen.has(target)) continue;
        if (canOverride(entry)) {
          entries.set(target, { side, reason: `imported by ${side} code (${file})`, fixed: false, via: file });
          seen.add(target);
          queue.push(target);
        }
      }
    }
  };
  propagate("client", (entry) => entry.pending || (!entry.fixed && entry.side === "server"));
  propagate("both", (entry) => entry.pending);
  propagate("server", (entry) => entry.pending);

  return codeFiles.map((file) => {
    const { side, reason, via } = entries.get(file);
    return { path: file, side, reason, ...(via ? { via } : {}) };
  });
}
