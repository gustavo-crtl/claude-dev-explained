#!/usr/bin/env node
// Runs the skill headless (claude -p) on one example and compares the map
// with the answer key. Each run uses a fresh copy of the example outside the
// repository (without expected.json and README.md), with its own Git history
// of one commit, like a beginner's project.
//
//   node tests/eval/run.mjs <example> [--round N] [--dest <folder>] [--lang pt|en] [--claude <path>]
//   node tests/eval/run.mjs <example> --term <word> [...]   (term answer: prints it, no map to compare)
//
// Uses the Claude Code login of this computer (plan limits, no API key). Not
// part of `npm test`.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { compare, passes } from "./compare.mjs";
import { EXAMPLES, REPO_ROOT } from "../helpers.mjs";

const PLUGIN_DIR = join(REPO_ROOT, "plugins", "dev-explained");
const LEFT_OUT = new Set(["expected.json", "README.md"]);

function option(args, name, fallback) {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
}

function defaultClaude() {
  const local = join(homedir(), ".local", "bin", process.platform === "win32" ? "claude.exe" : "claude");
  return existsSync(local) ? local : "claude";
}

/** Copies the example and gives it one commit, with a neutral author. */
function prepareCopy(example, copy) {
  rmSync(copy, { recursive: true, force: true });
  mkdirSync(copy, { recursive: true });
  cpSync(join(EXAMPLES, example), copy, { recursive: true, filter: (source) => !LEFT_OUT.has(source.split(/[\\/]/).pop()) });
  const git = (...args) => spawnSync("git", args, { cwd: copy, encoding: "utf8" });
  git("init", "-q", "-b", "main");
  git("add", "-A");
  git("-c", "user.name=Example", "-c", "user.email=example@example.invalid", "commit", "-q", "--allow-empty", "-m", "First version");
}

function latestMap(copy) {
  const folder = join(copy, ".explain");
  if (!existsSync(folder)) return null;
  const maps = readdirSync(folder).filter((name) => /^\d{4}-\d\d-\d\d-map(-\d+)?\.json$/.test(name)).sort();
  return maps.length ? join(folder, maps[maps.length - 1]) : null;
}

function main() {
  const args = process.argv.slice(2);
  const example = args[0];
  if (!example || !existsSync(join(EXAMPLES, example, "expected.json"))) {
    console.error("Usage: node tests/eval/run.mjs <example> [--round N] [--dest <folder>] [--lang pt|en] [--claude <path>]");
    return 2;
  }
  const round = option(args, "--round", "1");
  const dest = option(args, "--dest", join(tmpdir(), "dev-explained-eval"));
  const lang = option(args, "--lang", "");
  const term = option(args, "--term", "");
  const copy = join(dest, `${example}-${term ? `${term.replace(/[^\p{L}\p{N}-]/gu, "_")}-` : ""}${round}`);
  prepareCopy(example, copy);

  const prompt = `/dev-explained:explain${term ? ` ${term}` : ""}${lang ? ` ${lang}` : ""}`;
  const started = Date.now();
  // The prompt goes before the options: --allowedTools-style options can swallow it.
  const run = spawnSync(option(args, "--claude", defaultClaude()), ["-p", prompt, "--plugin-dir", PLUGIN_DIR, "--output-format", "json"], {
    cwd: copy,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    timeout: 15 * 60 * 1000,
  });
  const seconds = Math.round((Date.now() - started) / 1000);
  writeFileSync(`${copy}.claude.json`, run.stdout || run.stderr || String(run.error));

  let summary = {};
  try {
    const output = JSON.parse(run.stdout);
    summary = { turns: output.num_turns, isError: output.is_error, answer: output.result };
  } catch {
    summary = { isError: true, answer: (run.stderr || String(run.error)).slice(0, 500) };
  }

  console.log(`${example}${term ? ` "${term}"` : ""} round ${round}: ${seconds}s, ${summary.turns ?? "?"} turns${summary.isError ? ", ERROR" : ""}`);
  if (term) {
    console.log(summary.answer || "(empty)");
    return summary.isError ? 1 : 0;
  }
  const mapPath = latestMap(copy);
  if (!mapPath) {
    console.log("No map saved. Answer:\n" + (summary.answer || "(empty)"));
    return 1;
  }
  const inventoryPath = join(copy, ".explain", "inventory.json");
  const inventory = existsSync(inventoryPath) ? JSON.parse(readFileSync(inventoryPath, "utf8")) : null;
  const expected = JSON.parse(readFileSync(join(EXAMPLES, example, "expected.json"), "utf8"));
  const result = compare(JSON.parse(readFileSync(mapPath, "utf8")), expected, copy, inventory);
  for (const row of result.rows.filter((entry) => !entry.ok || entry.problems.length)) {
    console.log(`  FAIL ${row.id}: expected ${row.expected}, got ${row.got}${row.problems.length ? `; invented ${row.problems.join("; ")}` : ""}`);
  }
  if (!result.startHereOk) console.log(`  FAIL start: expected ${JSON.stringify(result.expectedStartHere)}`);
  if (!result.complete) console.log("  FAIL incomplete map");
  const pass = passes(result);
  console.log(`  found/missing ${Math.round(result.strictAccuracy * 100)}%, all ${Math.round(result.accuracy * 100)}%, invented ${result.invented.length} -> ${pass ? "PASS" : "BELOW TARGET"}`);
  console.log(`  map: ${mapPath}`);
  return pass ? 0 : 1;
}

process.exitCode = main();
