// Git facts for the terms git, branch and rollback. Read-only and local:
// no fetch, no network, no command that writes to the repository.
import { spawnSync } from "node:child_process";

function git(cwd, args) {
  const result = spawnSync("git", ["-c", "core.quotepath=off", ...args], {
    cwd,
    encoding: "utf8",
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_PAGER: "cat", LC_ALL: "C" },
  });
  return result;
}

const lines = (text) => (text || "").split("\n").map((line) => line.trim()).filter(Boolean);

function isIgnored(cwd, path) {
  // 0 = ignored, 1 = not ignored, anything else = could not tell.
  const result = git(cwd, ["check-ignore", "-q", "--no-index", path]);
  if (result.status === 0) return true;
  if (result.status === 1) return false;
  return null;
}

/**
 * @param {string} root
 * @returns {{ available: boolean, isRepo?: boolean, commits?: number, currentBranch?: string|null,
 *   branches?: string[], remoteBranches?: string[], tags?: string[], envIgnored?: boolean|null, lastCommitDate?: string|null }}
 */
export function readGitInfo(root) {
  const version = git(root, ["--version"]);
  if (version.error || version.status !== 0) return { available: false };

  const inside = git(root, ["rev-parse", "--is-inside-work-tree"]);
  if (inside.status !== 0 || inside.stdout.trim() !== "true") return { available: true, isRepo: false };

  const count = git(root, ["rev-list", "--count", "HEAD"]);
  const commits = count.status === 0 ? Number(count.stdout.trim()) || 0 : 0;
  const head = git(root, ["symbolic-ref", "--quiet", "--short", "HEAD"]);
  const local = git(root, ["for-each-ref", "--format=%(refname:short)", "refs/heads"]);
  const remote = git(root, ["for-each-ref", "--format=%(refname:short)", "refs/remotes"]);
  const tags = git(root, ["tag", "--list"]);
  const last = commits ? git(root, ["log", "-1", "--format=%cs"]) : null;

  return {
    available: true,
    isRepo: true,
    commits,
    currentBranch: head.status === 0 ? head.stdout.trim() : null,
    branches: lines(local.stdout).sort(),
    remoteBranches: lines(remote.stdout).filter((name) => !name.endsWith("/HEAD")).sort(),
    tags: lines(tags.stdout).sort(),
    envIgnored: isIgnored(root, ".env"),
    lastCommitDate: last && last.status === 0 ? last.stdout.trim() : null,
  };
}
