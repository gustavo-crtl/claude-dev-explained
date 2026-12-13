// Builds the inventory JSON that the explain skill reads. Deterministic and
// offline: same folder, same output (except `generatedAt` and Git). Most of
// the collectors come from claude-app-safety; signals.mjs and terms.mjs are
// specific to dev-explained.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { walkProject } from "./walk.mjs";
import { detectStacks, publicEnvPrefixesFor } from "./detect.mjs";
import { classifyFiles } from "./classify.mjs";
import { collectEnv, isEnvFile, isExampleEnvFile } from "./env.mjs";
import { collectRoutes } from "./routes.mjs";
import { collectDatabaseCalls, parseFirebaseRules, parseSqlSchema } from "./database.mjs";
import { collectWebhooks } from "./webhooks.mjs";
import { collectAiCalls } from "./ai.mjs";
import { readGitInfo } from "./gitinfo.mjs";
import {
  collectAuthProviders, collectCache, collectDeploy, collectExternalApis, collectLogs,
  collectMigrations, collectRateLimit, collectStaging,
} from "./signals.mjs";
import { buildTerms, startHere } from "./terms.mjs";

export const INVENTORY_VERSION = 1;
export const TOOL_VERSION = "0.1.0";

function makeSourceReader(root) {
  const cache = new Map();
  return (file) => {
    // Defensive: real env files must never be read, whoever asks.
    if (isEnvFile(file) && !isExampleEnvFile(file)) return null;
    if (!cache.has(file)) {
      let text = null;
      try {
        text = readFileSync(join(root, file), "utf8");
      } catch {
        text = null;
      }
      cache.set(file, text);
    }
    return cache.get(file);
  };
}

function countBy(items, key) {
  const counts = {};
  for (const item of items) counts[item[key]] = (counts[item[key]] || 0) + 1;
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => (a < b ? -1 : 1)));
}

/**
 * full: a known stack, the script answers with file and line.
 * reduced: code in another stack; the skill searches by hand and says so.
 * learn: no code at all (empty folder, Bubble, Webflow, only designs).
 */
function modeOf(stackIds, codeFiles) {
  if (codeFiles === 0) return "learn";
  return stackIds.length ? "full" : "reduced";
}

/**
 * @param {string} root absolute or relative path of the project to read
 * @param {{ now?: Date, git?: boolean }} [options]
 */
export function buildInventory(root, options = {}) {
  const now = options.now || new Date();
  const walked = walkProject(root);
  const readSource = makeSourceReader(root);

  const detection = detectStacks(root, walked.files);
  const stackIds = [...new Set(detection.stacks.map((stack) => stack.id))];
  const files = classifyFiles(walked.files, detection.packageObjects, detection.stacks, readSource);
  const sideOf = new Map(files.map((file) => [file.path, file]));
  const publicPrefixes = publicEnvPrefixesFor(stackIds);
  const env = collectEnv(walked.files, sideOf, readSource, publicPrefixes);

  const librariesByRoot = new Map(detection.packages.map((pkg) => [pkg.root, pkg.libraries]));
  const routeData = collectRoutes(files, detection.packageObjects, detection.stacks, readSource);
  const sqlFiles = files.filter((file) => file.path.endsWith(".sql")).map((file) => file.path);
  const rulesFiles = files.filter((file) => file.reason === "Firebase security rules").map((file) => file.path);
  const sourceFiles = files.filter((file) => !["build", "test", "database"].includes(file.side));
  const git = options.git === false ? { skipped: true } : readGitInfo(root);
  const deploy = collectDeploy(walked.files, readSource, detection.packageObjects);
  const rateLimit = collectRateLimit(files, readSource);

  const inventory = {
    tool: "dev-explained",
    toolVersion: TOOL_VERSION,
    inventoryVersion: INVENTORY_VERSION,
    generatedAt: now.toISOString(),
    summary: {
      mode: modeOf(stackIds, sourceFiles.length),
      stacks: stackIds,
      generic: detection.generic,
      filesWalked: walked.files.length,
      codeFiles: sourceFiles.length,
      bySide: countBy(files, "side"),
      routes: routeData.routes.length,
    },
    stacks: detection.stacks,
    packages: detection.packages,
    publicEnvPrefixes: publicPrefixes,
    files,
    env,
    routes: routeData.routes,
    middleware: routeData.middlewares,
    express: routeData.express,
    database: {
      calls: collectDatabaseCalls(files, detection.packageObjects, librariesByRoot, readSource, new Set(detection.stacks.filter((stack) => stack.id === "supabase").map((stack) => stack.root))),
      schema: parseSqlSchema(sqlFiles, readSource),
      firebaseRules: parseFirebaseRules(rulesFiles, readSource),
    },
    // app-safety also lists auth callbacks as webhook candidates; here only
    // routes that talk to a gateway or say "webhook" count.
    webhooks: collectWebhooks(routeData.routes, readSource).filter((hook) => hook.gateways.length || /webhook/i.test(hook.path || hook.file)),
    ai: collectAiCalls(files, readSource, detection.packageObjects),
    externalApis: collectExternalApis(files, readSource),
    auth: collectAuthProviders(files, readSource),
    rateLimit,
    cache: collectCache(files, readSource, rateLimit),
    logs: collectLogs(files, readSource),
    deploy,
    staging: collectStaging(walked.files, readSource, deploy, git.isRepo ? git : null),
    migrations: collectMigrations(walked.files, readSource),
    git,
    skipped: {
      largeFiles: walked.largeFiles,
      buildOutputs: walked.buildOutputs,
    },
  };
  inventory.terms = buildTerms(inventory);
  inventory.startHere = startHere(inventory.terms);
  return inventory;
}
