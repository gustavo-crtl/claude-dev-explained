import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { EXAMPLES, SCRIPT, cleanup, makeProject } from "./helpers.mjs";

test("inventory --out writes the JSON and prints one summary line", () => {
  const outDir = makeProject({});
  try {
    const outFile = join(outDir, ".explain", "inventory.json");
    const stdout = execFileSync(process.execPath, [SCRIPT, "inventory", "--root", join(EXAMPLES, "express-going-live"), "--out", outFile, "--no-git"], { encoding: "utf8" });
    assert.equal(stdout.trim(), "Mode: full. Stack: Express. 11 code files. Terms: 5 not-applicable, 15 found.");
    assert.ok(existsSync(outFile));
    const inventory = JSON.parse(readFileSync(outFile, "utf8"));
    assert.equal(inventory.tool, "dev-explained");
    assert.equal(inventory.terms.length, 20);
  } finally {
    cleanup(outDir);
  }
});

test("inventory without --out prints JSON; a folder without code is learn mode", () => {
  const root = makeProject({ "notes.md": "# idea" });
  try {
    const stdout = execFileSync(process.execPath, [SCRIPT, "inventory", "--root", root], { encoding: "utf8" });
    const inventory = JSON.parse(stdout);
    assert.equal(inventory.summary.mode, "learn");
    assert.ok(inventory.terms.every((entry) => entry.status === "not-applicable"));
    assert.deepEqual(inventory.startHere, []);
  } finally {
    cleanup(root);
  }
});

test("code in a stack the script does not know is reduced mode", () => {
  const root = makeProject({ "app/models.php": "<?php class User {}", "index.js": "console.log(1);" });
  try {
    const inventory = JSON.parse(execFileSync(process.execPath, [SCRIPT, "inventory", "--root", root, "--no-git"], { encoding: "utf8" }));
    assert.equal(inventory.summary.mode, "reduced");
  } finally {
    cleanup(root);
  }
});

test("unknown command or option exits with code 2", () => {
  assert.equal(spawnSync(process.execPath, [SCRIPT, "attack"]).status, 2);
  assert.equal(spawnSync(process.execPath, [SCRIPT, "inventory", "--root"]).status, 2);
  assert.equal(spawnSync(process.execPath, [SCRIPT, "inventory", "--url", "x"]).status, 2);
});
