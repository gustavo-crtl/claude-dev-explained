#!/usr/bin/env node
// Builds dist/dev-explained-chat-skill.zip: the skill for the Claude chat
// (claude.ai and the Claude Desktop chat), uploaded under Plugins > Add >
// Upload plugin. The ZIP holds one folder, dev-explained/, with the chat
// SKILL.md, the plugin's references and the inventory script. Written by
// hand (deflate from node:zlib) so the repository keeps zero dependencies.
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PLUGIN = join(REPO_ROOT, "plugins", "dev-explained");
export const ZIP_PATH = join(REPO_ROOT, "dist", "dev-explained-chat-skill.zip");
const FOLDER = "dev-explained";

function filesUnder(folder) {
  return readdirSync(folder).sort().flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

/** Archive path -> absolute path on disk, in a fixed order. */
export function chatSkillFiles() {
  const entries = [[`${FOLDER}/SKILL.md`, join(REPO_ROOT, "chat-skill", "SKILL.md")], [`${FOLDER}/LICENSE`, join(REPO_ROOT, "LICENSE")]];
  for (const part of ["references", "scripts"]) {
    for (const path of filesUnder(join(PLUGIN, part))) {
      entries.push([`${FOLDER}/${part}/${relative(join(PLUGIN, part), path).replace(/\\/g, "/")}`, path]);
    }
  }
  return entries;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

// A fixed date (2026-01-01 00:00) keeps the ZIP identical between builds.
const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1;

/** Builds a ZIP (deflate, UTF-8 names) from [[name, Buffer], ...]. */
export function makeZip(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, data] of entries) {
    const nameBytes = Buffer.from(name, "utf8");
    const compressed = deflateRawSync(data);
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    locals.push(local, nameBytes, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4); // version made by
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(DOS_TIME, 12);
    central.writeUInt16LE(DOS_DATE, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBytes);
    offset += local.length + nameBytes.length + compressed.length;
  }
  const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

export function buildChatSkill() {
  // Line endings normalized to LF, so a Windows checkout builds the same ZIP.
  const entries = chatSkillFiles().map(([name, path]) => [name, Buffer.from(readFileSync(path, "utf8").replace(/\r\n/g, "\n"), "utf8")]);
  return makeZip(entries);
}

function main() {
  const zip = buildChatSkill();
  mkdirSync(dirname(ZIP_PATH), { recursive: true });
  writeFileSync(ZIP_PATH, zip);
  console.log(`wrote ${relative(REPO_ROOT, ZIP_PATH).replace(/\\/g, "/")} (${chatSkillFiles().length} files, ${Math.round(zip.length / 1024)} KB)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
