// Lists the project files the inventory may read. Read-only: never follows
// symlinks, never opens files bigger than MAX_FILE_BYTES.
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

export const MAX_FILE_BYTES = 1024 * 1024;

// Dependencies, virtualenvs, caches and our own report folder.
const IGNORED_DIRS = new Set([
  "node_modules", ".git", ".hg", ".svn", ".venv", "venv", "env", "__pycache__",
  ".pytest_cache", ".mypy_cache", ".turbo", ".vercel", ".netlify", ".cache",
  "coverage", ".explain", ".safety", ".idea", ".vscode",
]);

// Build output is skipped here but reported, because a secret that reaches the
// bundle is the strongest proof for flaw 3 (scanned in a later step).
const BUILD_DIRS = new Set([".next", "dist", "build", "out", ".output", ".svelte-kit", ".astro"]);

const LOCK_FILES = new Set([
  "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lockb", "bun.lock",
  "poetry.lock", "Pipfile.lock", "uv.lock",
]);

const BINARY_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".ico", ".bmp", ".svgz",
  ".woff", ".woff2", ".ttf", ".otf", ".eot", ".mp3", ".mp4", ".webm", ".mov",
  ".wav", ".ogg", ".pdf", ".zip", ".gz", ".tgz", ".rar", ".7z", ".exe", ".dll",
  ".so", ".dylib", ".wasm", ".node", ".pyc", ".db", ".sqlite", ".jar",
]);

function extensionOf(name) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot).toLowerCase() : "";
}

/**
 * Walks `root` and returns paths relative to it, always with forward slashes.
 * @returns {{ files: string[], largeFiles: string[], buildOutputs: string[] }}
 */
export function walkProject(root) {
  const files = [];
  const largeFiles = [];
  const buildOutputs = [];

  const visit = (absoluteDir, relativeDir) => {
    let entries;
    try {
      entries = readdirSync(absoluteDir, { withFileTypes: true });
    } catch {
      return; // unreadable folder: skip instead of failing the whole inventory
    }
    entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const relativePath = relativeDir ? `${relativeDir}/${entry.name}` : entry.name;
      const absolutePath = join(absoluteDir, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        if (IGNORED_DIRS.has(entry.name)) continue;
        if (BUILD_DIRS.has(entry.name)) {
          buildOutputs.push(relativePath);
          continue;
        }
        visit(absolutePath, relativePath);
      } else if (entry.isFile()) {
        if (LOCK_FILES.has(entry.name)) continue;
        if (BINARY_EXTENSIONS.has(extensionOf(entry.name))) continue;
        let size = 0;
        try {
          size = statSync(absolutePath).size;
        } catch {
          continue;
        }
        if (size > MAX_FILE_BYTES) {
          largeFiles.push(relativePath);
          continue;
        }
        files.push(relativePath);
      }
    }
  };

  visit(root, "");
  return { files, largeFiles, buildOutputs };
}
