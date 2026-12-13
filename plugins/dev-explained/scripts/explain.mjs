#!/usr/bin/env node
// dev-explained command line. Read-only, offline, no dependencies (Node 18+).
//
//   node explain.mjs inventory [--root <folder>] [--out <file>] [--no-git]
//
// Without --out the JSON goes to stdout. With --out it is written to the file
// and a one-line summary goes to stdout.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { buildInventory } from "./lib/inventory.mjs";
import { STACKS } from "./lib/detect.mjs";

const USAGE = "Usage: node explain.mjs inventory [--root <folder>] [--out <file>] [--no-git]";

function parseArguments(argv) {
  const [command, ...rest] = argv;
  const options = { command, root: ".", out: null, git: true };
  for (let i = 0; i < rest.length; i += 1) {
    const flag = rest[i];
    const value = rest[i + 1];
    const hasValue = value !== undefined && !value.startsWith("--");
    if ((flag === "--root" || flag === "--out") && hasValue) {
      options[flag.slice(2)] = value;
      i += 1;
    } else if (flag === "--no-git") {
      options.git = false;
    } else {
      throw new Error(`Unknown or incomplete option: ${flag}`);
    }
  }
  return options;
}

function summaryLine(inventory) {
  const names = inventory.summary.stacks.map((id) => STACKS[id].name);
  const stackText = names.length ? names.join(" + ") : "no known stack";
  const counts = {};
  for (const entry of inventory.terms) counts[entry.status] = (counts[entry.status] || 0) + 1;
  const statusText = Object.entries(counts).map(([status, count]) => `${count} ${status}`).join(", ");
  return `Mode: ${inventory.summary.mode}. Stack: ${stackText}. ${inventory.summary.codeFiles} code files. Terms: ${statusText}.`;
}

function main() {
  let options;
  try {
    options = parseArguments(process.argv.slice(2));
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    return 2;
  }
  if (options.command !== "inventory") {
    console.error(USAGE);
    return 2;
  }
  const result = buildInventory(resolve(options.root), { git: options.git });
  const json = `${JSON.stringify(result, null, 2)}\n`;
  if (options.out) {
    const outPath = resolve(options.out);
    mkdirSync(dirname(outPath), { recursive: true });
    writeFileSync(outPath, json, "utf8");
    console.log(summaryLine(result));
  } else {
    process.stdout.write(json);
  }
  return 0;
}

process.exitCode = main();
