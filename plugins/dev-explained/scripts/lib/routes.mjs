// Lists every route, page, Server Action and cloud function, with the signals
// a reviewer needs for flaws 1, 2, 8 and 10: whether a middleware covers the
// path, and which auth or role checks appear in the handler file. It never
// decides that a route is protected; the skill does, with the evidence.
import { packageForFile } from "./detect.mjs";
import { readDirective, readNamedImports, resolveImport } from "./classify.mjs";
import { lineFinder, lineText, matchesWithLines } from "./text.mjs";

const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];

const TAGS = {
  admin: /(^|\/)(admin|dashboard|internal|manage|management|backoffice|back-office|staff|moderat\w*)(\/|$)/i,
  webhook: /(webhooks?|callback|notifications?|notify|ipn|hooks?)(\/|$|[-_])/i,
  auth: /(login|signin|sign-in|signup|sign-up|register|otp|verify|verification|reset|forgot|password|2fa|mfa|magic-link|token)/i,
  money: /(checkout|payments?|pay|orders?|cart|coupons?|vouchers?|subscribe|subscriptions?|billing|credits?|wallet|refunds?|plans?|premium|pix)/i,
  ai: /(^|\/)(chat|ai|gpt|llm|completions?|assistant|prompt|generate)(\/|$|[-_])/i,
  idInPath: /\[[^\]]+\]|\/:[\w]+|\{[\w]+\}/,
};

// Auth and role checks a reviewer should look at. Presence is a hint only.
const AUTH_SIGNALS = [
  /\bauth\.getUser\(|\bauth\.getSession\(|\bauth\.getClaims\(/,
  /\bgetServerSession\(|\bcurrentUser\(|\bauth\(\)|\bauth\.protect\(|\bgetAuth\(/,
  /\breq\.user\b|\breq\.session\b|\brequest\.auth\b|\breq\.auth\b/,
  /\bverifyIdToken\(|\bjwt\.verify\(|\bjwtVerify\(|\bpassport\.authenticate\(/,
  /\bDepends\(\s*(get_current_\w+|current_\w+|require_\w+|verify_\w+|auth\w*)/,
  /\b(requireAuth|isAuthenticated|ensureAuth\w*|authenticate\w*|withAuth|protect\w*|requireUser|checkAuth)\b/,
];
const ROLE_SIGNALS = [
  /\brole\b[^\n]{0,40}(===|!==|==|!=)\s*["'](admin|owner|staff|moderator)["']/i,
  /["'](admin|owner|staff)["']\s*(===|!==|==|!=)[^\n]{0,40}\brole\b/i,
  /\b(is_admin|isAdmin|is_staff|isStaff)\b/,
  /\b(requireAdmin|isAdmin|ensureAdmin|adminOnly|checkRole|hasRole|requireRole)\b/,
];

function tagsFor(path) {
  return Object.entries(TAGS).filter(([, pattern]) => pattern.test(path)).map(([tag]) => tag);
}

function signalsIn(source, patterns, limit = 8) {
  const lines = source.split(/\r?\n/);
  const found = [];
  lines.forEach((text, index) => {
    if (patterns.some((pattern) => pattern.test(text))) found.push({ line: index + 1, text: lineText(source, index + 1, 120) });
  });
  return found.slice(0, limit);
}

function relativeToPackage(file, pkg) {
  return pkg.dir ? file.slice(pkg.dir.length + 1) : file;
}

// app/(shop)/orders/[id]/route.ts -> /orders/[id]
function nextPathFromSegments(segments) {
  const kept = segments.filter((segment) => !/^\(.*\)$/.test(segment) && !segment.startsWith("@"));
  return `/${kept.join("/")}`.replace(/\/+$/, "") || "/";
}

function nextExportedMethods(source, lineOf) {
  const methods = [];
  const methodGroup = HTTP_METHODS.join("|");
  const patterns = [
    new RegExp(`export\\s+(?:async\\s+)?function\\s+(${methodGroup})\\b`, "g"),
    new RegExp(`export\\s+(?:const|let|var)\\s+(${methodGroup})\\b`, "g"),
  ];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) methods.push({ method: match[1], line: lineOf(match.index) });
  }
  for (const match of source.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const part of match[1].split(",")) {
      const alias = part.split(/\s+as\s+/)[1]?.trim();
      if (HTTP_METHODS.includes(alias)) methods.push({ method: alias, line: lineOf(match.index) });
    }
  }
  return methods.sort((a, b) => a.line - b.line);
}

// --- Next.js middleware -----------------------------------------------------

/** Turns a Next.js matcher (path-to-regexp syntax) into a RegExp, or null. */
export function matcherToRegExp(matcher) {
  try {
    let pattern = matcher
      .replace(/\/:(\w+)\*/g, "(?:/.*)?")
      .replace(/\/:(\w+)\+/g, "/.+")
      .replace(/\/:(\w+)\?/g, "(?:/[^/]+)?")
      .replace(/:(\w+)(?![\w(])/g, "[^/]+");
    if (!pattern.includes("(")) pattern = pattern.replace(/\./g, "\\.");
    return new RegExp(`^${pattern}$`);
  } catch {
    return null;
  }
}

function readNextMiddleware(file, source) {
  const lineOf = lineFinder(source);
  const configMatch = source.match(/\bmatcher\s*:\s*(\[[\s\S]*?\]|["'`][^"'`]*["'`])/);
  const matchers = [];
  if (configMatch) {
    for (const match of configMatch[1].matchAll(/(?:source\s*:\s*)?["'`]([^"'`]+)["'`]/g)) {
      if (match[1].startsWith("/")) matchers.push(match[1]);
    }
  }
  const pathChecks = matchesWithLines(source, /\b(?:pathname|nextUrl\.pathname|url\.pathname)\s*\.\s*startsWith\(\s*["'`]([^"'`]+)["'`]/g, lineOf)
    .map(({ match, line }) => ({ prefix: match[1], line }));
  return {
    file,
    line: lineOf(Math.max(0, source.search(/export\s+(?:async\s+)?function\s+middleware|export\s+default/))),
    matchers,
    matcherLine: configMatch ? lineOf(configMatch.index) : null,
    coversEverything: matchers.length === 0,
    pathChecks,
    authSignals: signalsIn(source, AUTH_SIGNALS),
    roleSignals: signalsIn(source, ROLE_SIGNALS),
  };
}

/** "covered" | "not-covered" | "unknown" for a route path under a middleware. */
export function middlewareCoverage(middleware, routePath) {
  if (!middleware) return "none";
  if (middleware.coversEverything) return "covered";
  const concrete = routePath.replace(/\[\.\.\.[^\]]+\]|\[\[\.\.\.[^\]]+\]\]/g, "x/y").replace(/\[[^\]]+\]/g, "x");
  let unknown = false;
  for (const matcher of middleware.matchers) {
    const regex = matcherToRegExp(matcher);
    if (!regex) {
      unknown = true;
      continue;
    }
    if (regex.test(concrete)) return "covered";
  }
  return unknown ? "unknown" : "not-covered";
}

// --- per-stack readers --------------------------------------------------------

function nextRoutes(file, relative, source) {
  const lineOf = lineFinder(source);
  const routes = [];
  let match = relative.match(/^(?:src\/)?app\/(.*?)\/?route\.[cm]?[jt]sx?$/);
  if (match) {
    const path = nextPathFromSegments(match[1] ? match[1].split("/") : []);
    const methods = nextExportedMethods(source, lineOf);
    for (const { method, line } of methods.length ? methods : [{ method: "ANY", line: 1 }]) {
      routes.push({ kind: "api", method, path, file, line });
    }
    return routes;
  }
  match = relative.match(/^(?:src\/)?app\/(.*?)\/?page\.[cm]?[jt]sx?$/);
  if (match) {
    routes.push({ kind: "page", method: "GET", path: nextPathFromSegments(match[1] ? match[1].split("/") : []), file, line: 1 });
    return routes;
  }
  match = relative.match(/^(?:src\/)?pages\/(.+)\.[cm]?[jt]sx?$/);
  if (match) {
    const segments = match[1].split("/");
    if (segments[segments.length - 1] === "index") segments.pop();
    const path = `/${segments.join("/")}`.replace(/\/+$/, "") || "/";
    if (/^\/_(app|document|error)$/.test(path)) return routes;
    const isApi = path === "/api" || path.startsWith("/api/");
    const methods = isApi ? [...new Set([...source.matchAll(/\bmethod\s*(?:===|==|!==|!=)\s*["'](\w+)["']/g)].map((m) => m[1].toUpperCase()))] : [];
    const exportLine = lineOf(Math.max(0, source.search(/export\s+default/)));
    routes.push({ kind: isApi ? "api" : "page", method: isApi ? (methods.join(",") || "ANY") : "GET", path, file, line: exportLine });
  }
  return routes;
}

function serverActions(file, source) {
  if (readDirective(source) !== "use server") return [];
  const lineOf = lineFinder(source);
  return matchesWithLines(source, /export\s+(?:async\s+function\s+([\w$]+)|const\s+([\w$]+)\s*=\s*async)/g, lineOf)
    .map(({ match, line }) => ({ kind: "action", method: "POST", path: `action:${match[1] || match[2]}`, file, line }));
}

function astroRoutes(file, relative, source) {
  const match = relative.match(/^src\/pages\/(.+)\.(astro|md|mdx|[cm]?[jt]s)$/);
  if (!match) return [];
  const segments = match[1].split("/");
  if (segments[segments.length - 1] === "index") segments.pop();
  const path = `/${segments.join("/")}`.replace(/\/+$/, "") || "/";
  if (match[2] === "astro" || match[2] === "md" || match[2] === "mdx") return [{ kind: "page", method: "GET", path, file, line: 1 }];
  const lineOf = lineFinder(source);
  const methods = nextExportedMethods(source, lineOf);
  const allMatch = source.match(/export\s+(?:const|async\s+function)\s+ALL\b/);
  if (allMatch) methods.push({ method: "ANY", line: lineOf(allMatch.index) });
  return (methods.length ? methods : [{ method: "ANY", line: 1 }]).map(({ method, line }) => ({ kind: "api", method, path, file, line }));
}

const EXPRESS_RECEIVER = /^(app|router|server|api|routes?|[\w$]*Router|[\w$]*router)$/;

function middlewareNamesFrom(argumentText) {
  const names = [];
  for (const part of argumentText.split(",")) {
    const trimmed = part.trim();
    if (!trimmed || /=>|function\b/.test(trimmed)) break;
    const match = trimmed.match(/^([\w$.]+)(\(.*)?$/);
    if (match) names.push(match[1]);
  }
  return names;
}

function expressRoutes(file, source) {
  const lineOf = lineFinder(source);
  const routes = [];
  const pattern = /\b([\w$]+)\.(get|post|put|patch|delete|all)\(\s*(["'`])(\/[^"'`]*|\*)\3\s*,([^]{0,300}?)(=>|function\b|\)\s*;)/g;
  for (const match of source.matchAll(pattern)) {
    if (!EXPRESS_RECEIVER.test(match[1])) continue;
    const names = middlewareNamesFrom(match[5]);
    // app.get("/x", auth, handler): the last plain name is the handler itself.
    if (match[6].startsWith(")")) names.pop();
    routes.push({
      kind: "api",
      method: match[2] === "all" ? "ANY" : match[2].toUpperCase(),
      path: match[4],
      file,
      line: lineOf(match.index),
      routeMiddlewares: names,
    });
  }
  return routes;
}

function expressAppLevel(file, source) {
  const lineOf = lineFinder(source);
  const globalMiddlewares = [];
  const routerMiddlewares = [];
  const mounts = [];
  for (const { match, line } of matchesWithLines(source, /\b([\w$]+)\.use\(\s*([^;]{0,200}?)\)\s*;?\s*$/gm, lineOf)) {
    if (!EXPRESS_RECEIVER.test(match[1])) continue;
    const args = match[2];
    const prefix = args.match(/^\s*["'`](\/[^"'`]*)["'`]\s*,\s*([^]*)$/);
    if (prefix) {
      const names = middlewareNamesFrom(prefix[2]);
      const required = prefix[2].match(/require\(\s*["'`]([^"'`]+)["'`]/);
      mounts.push({ prefix: prefix[1], names, line, ...(required ? { specifier: required[1] } : {}) });
    } else {
      // app.use(fn) guards the whole app; router.use(fn) only the routes of this router.
      const target = /^(app|server)$/.test(match[1]) ? globalMiddlewares : routerMiddlewares;
      for (const name of middlewareNamesFrom(args)) target.push({ name, line, file });
    }
  }
  return { globalMiddlewares, routerMiddlewares, mounts };
}

function fastapiRoutes(file, source) {
  const lineOf = lineFinder(source);
  const lines = source.split(/\r?\n/);
  const prefixes = new Map();
  for (const match of source.matchAll(/([\w]+)\s*=\s*APIRouter\(([^)]*)\)/g)) {
    const prefix = match[2].match(/prefix\s*=\s*["']([^"']*)["']/);
    prefixes.set(match[1], {
      prefix: prefix ? prefix[1] : "",
      dependencies: [...match[2].matchAll(/Depends\(\s*([\w.]+)/g)].map((m) => m[1]),
      line: lineOf(match.index),
    });
  }
  const routes = [];
  for (const { match, line } of matchesWithLines(source, /^[ 	]*@([\w]+)\.(get|post|put|patch|delete|api_route)\(\s*["']([^"']*)["']([^\n]*)/gm, lineOf)) {
    const router = prefixes.get(match[1]) || { prefix: "", dependencies: [] };
    // The function signature follows the decorator; Depends() there is the guard.
    let signature = "";
    const signalLines = [line];
    if (router.line) signalLines.push(router.line);
    for (let i = line; i < Math.min(lines.length, line + 15); i += 1) {
      signature += `${lines[i]}\n`;
      signalLines.push(i + 1);
      if (/\)\s*(->[^:]*)?:\s*$/.test(lines[i])) break;
    }
    const dependencies = [
      ...router.dependencies,
      ...[...match[4].matchAll(/Depends\(\s*([\w.]+)/g)].map((m) => m[1]),
      ...[...signature.matchAll(/Depends\(\s*([\w.]+)/g)].map((m) => m[1]),
    ];
    routes.push({
      kind: "api",
      method: match[2] === "api_route" ? "ANY" : match[2].toUpperCase(),
      path: `${router.prefix}${match[3]}` || "/",
      file,
      line,
      dependencies,
      signalLines,
    });
  }
  return routes;
}

function cloudFunctions(file, relative, source, stackIds) {
  const routes = [];
  const supabase = relative.match(/^supabase\/functions\/([^/]+)\/index\.[cm]?[jt]s$/);
  if (supabase) routes.push({ kind: "function", method: "ANY", path: `/functions/v1/${supabase[1]}`, file, line: 1 });
  if (stackIds.includes("firebase")) {
    const lineOf = lineFinder(source);
    const patterns = [
      /export\s+const\s+([\w$]+)\s*=\s*(?:functions\.(?:region\([^)]*\)\.)?https\.)?(onRequest|onCall)\(/g,
      /exports\.([\w$]+)\s*=\s*functions\.(?:region\([^)]*\)\.)?https\.(onRequest|onCall)\(/g,
    ];
    for (const pattern of patterns) {
      for (const { match, line } of matchesWithLines(source, pattern, lineOf)) {
        routes.push({ kind: "function", method: match[2] === "onCall" ? "CALL" : "ANY", path: `function:${match[1]}`, file, line });
      }
    }
  }
  return routes;
}

/**
 * @param {{path: string, side: string}[]} classified
 * @param {object[]} packages package objects from detectStacks()
 * @param {object[]} stacks
 * @param {(file: string) => string | null} readSource
 */
export function collectRoutes(classified, packages, stacks, readSource) {
  const fileSet = new Set(classified.map((file) => file.path));
  const routes = [];
  const middlewares = [];
  const expressGlobal = [];
  const expressMounts = [];

  for (const { path: file, side } of classified) {
    if (["database", "build", "test"].includes(side)) continue;
    const source = readSource(file);
    if (source === null) continue;
    const pkg = packageForFile(packages, file);
    const relative = relativeToPackage(file, pkg);
    const stackIds = stacks.filter((stack) => stack.root === pkg.root).map((stack) => stack.id);
    const found = [];

    if (stackIds.includes("nextjs")) {
      if (/^(src\/)?middleware\.[cm]?[jt]s$/.test(relative)) middlewares.push({ root: pkg.root, ...readNextMiddleware(file, source) });
      found.push(...nextRoutes(file, relative, source));
    }
    if (stackIds.includes("astro")) found.push(...astroRoutes(file, relative, source));
    if (stackIds.includes("express")) {
      const appLevel = expressAppLevel(file, source);
      for (const route of expressRoutes(file, source)) {
        route.routerMiddlewares = appLevel.routerMiddlewares.filter((entry) => entry.line < route.line).map((entry) => entry.name);
        found.push(route);
      }
      expressGlobal.push(...appLevel.globalMiddlewares);
      // app.use("/orders", ordersRouter): find the file the router came from.
      const imports = readNamedImports(source);
      for (const mount of appLevel.mounts) {
        if (mount.specifier) {
          const target = resolveImport(mount.specifier, file, pkg, fileSet);
          expressMounts.push({ file, line: mount.line, prefix: mount.prefix, router: mount.specifier, ...(target ? { routerFile: target } : {}) });
          continue;
        }
        for (const name of mount.names) {
          const origin = imports.find((entry) => entry.names.includes(name));
          const target = origin ? resolveImport(origin.specifier, file, pkg, fileSet) : null;
          expressMounts.push({ file, line: mount.line, prefix: mount.prefix, router: name, ...(target ? { routerFile: target } : {}) });
        }
      }
    }
    if (stackIds.includes("fastapi") && file.endsWith(".py")) found.push(...fastapiRoutes(file, source));
    found.push(...cloudFunctions(file, relative, source, stackIds));
    if (side === "server" || side === "both") found.push(...serverActions(file, source));

    if (found.length) {
      const authSignals = signalsIn(source, AUTH_SIGNALS, Infinity);
      const roleSignals = signalsIn(source, ROLE_SIGNALS, Infinity);
      for (const { signalLines, ...route } of found) {
        // FastAPI guards sit on the router, the decorator or the signature: a Depends() in
        // another function of the same file says nothing about this route.
        const own = (signals) => (signalLines ? signals.filter((signal) => signalLines.includes(signal.line)) : signals).slice(0, 8);
        routes.push({ ...route, root: pkg.root, authSignals: own(authSignals), roleSignals: own(roleSignals) });
      }
    }
  }

  for (const route of routes) {
    const mount = expressMounts.find((entry) => entry.routerFile === route.file);
    if (mount) route.mountedAt = mount.prefix;
    const fullPath = mount ? `${mount.prefix.replace(/\/$/, "")}${route.path === "/" ? "" : route.path}` || "/" : route.path;
    route.fullPath = fullPath;
    route.tags = tagsFor(fullPath);
    const middleware = middlewares.find((entry) => entry.root === route.root);
    if (route.kind === "page" || route.kind === "api") {
      if (middleware) route.middleware = { file: middleware.file, coverage: middlewareCoverage(middleware, fullPath) };
    }
    delete route.root;
  }

  routes.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
  return { routes, middlewares, express: { globalMiddlewares: expressGlobal, mounts: expressMounts } };
}
