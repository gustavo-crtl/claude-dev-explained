import { test } from "node:test";
import assert from "node:assert/strict";
import { walkProject, MAX_FILE_BYTES } from "../plugins/dev-explained/scripts/lib/walk.mjs";
import { cleanup, makeProject } from "./helpers.mjs";

test("skips dependencies, lock files, binaries and our own report folder", () => {
  const root = makeProject({
    "src/index.ts": "",
    "node_modules/pkg/index.js": "",
    ".git/config": "",
    ".venv/lib/x.py": "",
    ".explain/2026-12-13-mapa.md": "",
    "package-lock.json": "{}",
    "public/logo.png": "png",
    "README.md": "",
  });
  try {
    assert.deepEqual(walkProject(root).files, ["README.md", "src/index.ts"]);
  } finally {
    cleanup(root);
  }
});

test("build output is skipped but reported, and files above 1 MB are listed apart", () => {
  const root = makeProject({
    ".next/static/chunk.js": "",
    "dist/assets/index.js": "",
    "data/huge.json": "x".repeat(MAX_FILE_BYTES + 1),
    "data/small.json": "{}",
  });
  try {
    const result = walkProject(root);
    assert.deepEqual(result.buildOutputs, [".next", "dist"]);
    assert.deepEqual(result.largeFiles, ["data/huge.json"]);
    assert.deepEqual(result.files, ["data/small.json"]);
  } finally {
    cleanup(root);
  }
});

test("an empty folder gives an empty list", () => {
  const root = makeProject({});
  try {
    assert.deepEqual(walkProject(root), { files: [], largeFiles: [], buildOutputs: [] });
  } finally {
    cleanup(root);
  }
});
