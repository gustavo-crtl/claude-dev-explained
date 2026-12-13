// Git facts are tested in throwaway repositories, never in this one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readGitInfo } from "../plugins/dev-explained/scripts/lib/gitinfo.mjs";
import { buildInventory } from "../plugins/dev-explained/scripts/lib/inventory.mjs";
import { cleanup, makeProject } from "./helpers.mjs";

function git(cwd, ...args) {
  execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.invalid", ...args], { cwd, stdio: "pipe" });
}

test("a folder that is not a repository", () => {
  const root = makeProject({ "index.js": "" });
  try {
    assert.deepEqual(readGitInfo(root), { available: true, isRepo: false });
    const terms = buildInventory(root).terms;
    assert.equal(terms.find((entry) => entry.id === "git").status, "missing");
    assert.equal(terms.find((entry) => entry.id === "branch").status, "missing");
  } finally {
    cleanup(root);
  }
});

test("commits, branches, tags and .env in .gitignore", () => {
  const root = makeProject({ "index.js": "console.log(1);\n", ".gitignore": ".env\n" });
  try {
    git(root, "init", "-q", "-b", "main");
    git(root, "add", "-A");
    git(root, "commit", "-q", "-m", "first");
    git(root, "tag", "v1.0.0");
    git(root, "branch", "develop");

    const info = readGitInfo(root);
    assert.equal(info.isRepo, true);
    assert.equal(info.commits, 1);
    assert.equal(info.currentBranch, "main");
    assert.deepEqual(info.branches, ["develop", "main"]);
    assert.deepEqual(info.tags, ["v1.0.0"]);
    assert.equal(info.envIgnored, true);

    const inventory = buildInventory(root);
    const status = (id) => inventory.terms.find((entry) => entry.id === id).status;
    assert.equal(status("git"), "found");
    assert.equal(status("branch"), "found");
    assert.equal(status("rollback"), "found"); // the tag is a way back
    assert.equal(status("staging"), "found"); // develop works as a test line
  } finally {
    cleanup(root);
  }
});

test("a repository with one branch and no commits yet", () => {
  const root = makeProject({ "index.js": "" });
  try {
    git(root, "init", "-q", "-b", "main");
    const info = readGitInfo(root);
    assert.equal(info.commits, 0);
    assert.equal(info.envIgnored, false);
    assert.equal(buildInventory(root).terms.find((entry) => entry.id === "branch").status, "partial");
  } finally {
    cleanup(root);
  }
});
