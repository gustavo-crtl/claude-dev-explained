// The chat skill is uploaded as a ZIP in Claude (Plugins > Add > Upload
// plugin). These tests keep the ZIP valid and the SKILL.md within the limits
// of the upload form (name up to 64 characters, description up to 200).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { buildChatSkill, chatSkillFiles, crc32 } from "../scripts/build-chat-skill.mjs";
import { REPO_ROOT } from "./helpers.mjs";

/** Reads the central directory: [{ name, data }]. */
function readZip(zip) {
  const end = zip.length - 22;
  assert.equal(zip.readUInt32LE(end), 0x06054b50);
  const count = zip.readUInt16LE(end + 10);
  let position = zip.readUInt32LE(end + 16);
  const entries = [];
  for (let index = 0; index < count; index += 1) {
    assert.equal(zip.readUInt32LE(position), 0x02014b50);
    const compressedSize = zip.readUInt32LE(position + 20);
    const nameLength = zip.readUInt16LE(position + 28);
    const localOffset = zip.readUInt32LE(position + 42);
    const name = zip.toString("utf8", position + 46, position + 46 + nameLength);
    const localNameLength = zip.readUInt16LE(localOffset + 26);
    const start = localOffset + 30 + localNameLength;
    const data = inflateRawSync(zip.subarray(start, start + compressedSize));
    assert.equal(crc32(data), zip.readUInt32LE(position + 16), name);
    entries.push({ name, data });
    position += 46 + nameLength;
  }
  return entries;
}

test("crc32 matches the standard check value", () => {
  assert.equal(crc32(Buffer.from("123456789")), 0xcbf43926);
});

test("the ZIP holds one dev-explained folder with the skill, references and script", () => {
  const entries = readZip(buildChatSkill());
  const names = entries.map((entry) => entry.name);
  assert.equal(names.length, chatSkillFiles().length);
  assert.ok(names.every((name) => name.startsWith("dev-explained/")));
  for (const required of ["dev-explained/SKILL.md", "dev-explained/scripts/explain.mjs", "dev-explained/references/term-index.md", "dev-explained/references/terms/20-logs.md"]) {
    assert.ok(names.includes(required), required);
  }
  assert.ok(!names.some((name) => name.includes("examples/") || name.includes(".env")));
  const skill = entries.find((entry) => entry.name === "dev-explained/SKILL.md").data.toString("utf8");
  assert.ok(!skill.includes("\r\n"));
});

test("the chat SKILL.md fits the upload form", () => {
  const text = readFileSync(join(REPO_ROOT, "chat-skill", "SKILL.md"), "utf8").replace(/\r\n/g, "\n");
  const front = text.match(/^---\n([\s\S]*?)\n---\n/)[1];
  const name = front.match(/^name: (.+)$/m)[1].trim();
  const description = front.match(/^description: (.+)$/m)[1].trim();
  assert.match(name, /^[a-z0-9-]{1,64}$/);
  assert.ok(description.length <= 200, `description has ${description.length} characters`);
  // Every reference the chat skill names must be in the ZIP.
  const names = chatSkillFiles().map(([archive]) => archive);
  for (const [, path] of text.matchAll(/`((?:references|scripts)\/[\w./-]+\.(?:md|mjs))`/g)) {
    assert.ok(names.includes(`dev-explained/${path}`), path);
  }
});

test("learn mode ends with the site-builder sentence, in the plugin and in the chat", () => {
  const read = (...parts) => readFileSync(join(REPO_ROOT, ...parts), "utf8");
  const plugin = read("plugins", "dev-explained", "skills", "explain", "SKILL.md");
  const chat = read("chat-skill", "SKILL.md");
  for (const text of [plugin, chat]) {
    assert.match(text, /## 4\. Learn mode: suggest the site-builder/);
    assert.match(text, /EN: "Haven't started yet\? The site-builder .+ what to use for each part and how much it costs/);
    assert.match(text, /PT: "Ainda não começou\? .+site-builder diz o que usar em cada parte e quanto custa/);
  }
  // Claude Code installs the plugin; the chat downloads the ZIP from the release.
  for (const command of ["/plugin marketplace add gustavo-crtl/claude-site-builder", "/plugin install site-builder@claude-site-builder", "/site-builder:site"]) {
    assert.equal(plugin.split(command).length - 1, 2, command);
  }
  assert.equal(chat.split("https://github.com/gustavo-crtl/claude-site-builder/releases/latest").length - 1, 2);
  assert.ok(!chat.includes("/plugin install"));
});

test("building twice gives the same bytes", () => {
  assert.deepEqual(buildChatSkill(), buildChatSkill());
});
