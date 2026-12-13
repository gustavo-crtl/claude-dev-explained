import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SCRIPT = join(REPO_ROOT, "plugins", "dev-explained", "scripts", "explain.mjs");
export const EXAMPLES = join(REPO_ROOT, "examples");

/**
 * Creates a throwaway project from { "relative/path": "content" } and returns
 * its folder. Objects are written as JSON. Call cleanup() in an after hook.
 */
export function makeProject(files) {
  const root = mkdtempSync(join(tmpdir(), "dev-explained-test-"));
  for (const [relativePath, content] of Object.entries(files)) {
    const absolutePath = join(root, ...relativePath.split("/"));
    mkdirSync(dirname(absolutePath), { recursive: true });
    writeFileSync(absolutePath, typeof content === "string" ? content : JSON.stringify(content, null, 2));
  }
  return root;
}

export function cleanup(root) {
  rmSync(root, { recursive: true, force: true });
}

export function sideOf(inventory, path) {
  return inventory.files.find((file) => file.path === path)?.side;
}
