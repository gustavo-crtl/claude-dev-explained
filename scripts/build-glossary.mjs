#!/usr/bin/env node
// Builds docs/glossary.en.md, docs/glossario.pt.md and the skill's term index
// (plugins/dev-explained/references/term-index.md) from the term files in
// plugins/dev-explained/references/terms. The term files are the single
// source: edit them, then run `npm run glossary`. `--check` fails when an
// output is out of date (used by the tests).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const TERMS_DIR = join(REPO_ROOT, "plugins", "dev-explained", "references", "terms");
const DOCS_DIR = join(REPO_ROOT, "docs");
const INDEX_PATH = join(REPO_ROOT, "plugins", "dev-explained", "references", "term-index.md");

const APP_SAFETY_URL = "https://github.com/gustavo-crtl/claude-app-safety/blob/main/plugins/app-safety/references/checks/security";
export const APP_SAFETY = {
  S01: { file: "S01-admin-route.md", en: "Typing /admin and getting in", pt: "Digitar /admin e entrar" },
  S02: { file: "S02-idor.md", en: "Changing the ID in the URL", pt: "Trocar o ID na URL" },
  S03: { file: "S03-client-secret.md", en: "API key in the browser", pt: "Chave de API no navegador" },
  S04: { file: "S04-client-price.md", en: "Changing the price", pt: "Mudar o preço" },
  S05: { file: "S05-input-validation.md", en: "Buying -1 items", pt: "Comprar -1 item" },
  S06: { file: "S06-unverified-webhook.md", en: "Faking a paid Pix", pt: "Fingir o Pix pago" },
  S07: { file: "S07-race-condition.md", en: "Using a coupon 100 times", pt: "Cupom 100 vezes" },
  S08: { file: "S08-premium-client-check.md", en: "Premium without paying", pt: "Premium sem pagar" },
  S09: { file: "S09-mass-assignment.md", en: "Admin at sign-up", pt: "Admin no cadastro" },
  S10: { file: "S10-brute-force.md", en: "Guessing the code", pt: "Adivinhar o código" },
  S11: { file: "S11-prompt-injection.md", en: "Telling the AI to ignore its instructions", pt: "Mandar a IA ignorar" },
  S12: { file: "S12-xss.md", en: "Script in the user's content", pt: "Script no usuário" },
  S13: { file: "S13-git-secrets.md", en: "Passwords on GitHub", pt: "Senhas no GitHub" },
  S14: { file: "S14-exposed-database.md", en: "Opening your database", pt: "Abrir teu banco de dados" },
};

export const GROUPS = {
  "how-a-site-works": { en: "1. How a site works", pt: "1. Como um site funciona" },
  security: { en: "2. Security", pt: "2. Segurança" },
  "speed-and-integrations": { en: "3. Speed and integrations", pt: "3. Velocidade e integrações" },
  "going-live": { en: "4. Going live", pt: "4. Ir ao ar" },
};

// Glossary sections, in order, per language. The skill section is not here:
// it holds instructions for the model, not text for readers.
export const SECTIONS = {
  en: ["What it is", "Analogy", "Real example", "Common mistake", "Doing it well"],
  pt: ["O que é", "Analogia", "Exemplo real", "Erro comum", "Como fazer bem feito"],
};
export const SKILL_SECTIONS = ["Read in the inventory", "By status", "Next step"];

function parseValue(raw) {
  const value = raw.trim();
  if (value.startsWith("[") && value.endsWith("]")) {
    return value.slice(1, -1).split(",").map((item) => item.trim()).filter(Boolean);
  }
  return /^\d+$/.test(value) ? Number(value) : value;
}

/** Splits "## Name" (level 2) or "### Name" (level 3) blocks into a map. */
function splitSections(text, level) {
  const marker = `${"#".repeat(level)} `;
  const sections = {};
  let current = null;
  let inFence = false;
  for (const line of text.split("\n")) {
    if (line.startsWith("```")) inFence = !inFence;
    if (!inFence && line.startsWith(marker)) {
      current = line.slice(marker.length).trim();
      sections[current] = [];
    } else if (current) {
      sections[current].push(line);
    }
  }
  return Object.fromEntries(Object.entries(sections).map(([name, lines]) => [name, lines.join("\n").trim()]));
}

/** Parses one term file into { meta, skill, en, pt }. */
export function parseTermFile(text) {
  const normalized = text.replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error("missing frontmatter");
  const meta = {};
  for (const line of match[1].split("\n")) {
    const colon = line.indexOf(":");
    if (colon > 0) meta[line.slice(0, colon).trim()] = parseValue(line.slice(colon + 1));
  }
  const top = splitSections(match[2], 2);
  return {
    meta,
    skill: splitSections(top["For the skill"] || "", 3),
    en: splitSections(top.EN || "", 3),
    pt: splitSections(top.PT || "", 3),
  };
}

export function readTerms() {
  return readdirSync(TERMS_DIR)
    .filter((name) => /^\d\d-[\w-]+\.md$/.test(name))
    .sort()
    .map((name) => ({ file: name, ...parseTermFile(readFileSync(join(TERMS_DIR, name), "utf8")) }));
}

// Same rule as GitHub headings: lowercase, keep letters (accents included),
// digits, spaces and hyphens, then each space becomes a hyphen.
const anchorOf = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s/g, "-");

function renderGlossary(terms, lang) {
  const en = lang === "en";
  const nameOf = (term) => (en ? term.meta.name_en : term.meta.name_pt);
  const out = [];
  out.push(en ? "# The 21 words every beginner needs to understand" : "# As 21 palavras que todo iniciante precisa entender");
  out.push("");
  out.push(en
    ? "Glossary of [dev-explained](../README.md). Each term has what it is, an analogy, a real example, the common mistake and how to do it well. The plugin explains the same terms with the files of your own project."
    : "Glossário do [dev-explained](../README.md). Cada termo traz o que é, uma analogia, um exemplo real, o erro comum e como fazer bem feito. O plugin explica os mesmos termos com os arquivos do seu próprio projeto.");
  out.push("");
  out.push(en
    ? "Staging and its Brazilian name, homologação, are explained together: 20 entries for 21 words."
    : "Staging e homologação são explicados juntos: 20 verbetes para 21 palavras.");
  out.push("");
  out.push(en ? "> Generated from `plugins/dev-explained/references/terms/`. Do not edit by hand." : "> Gerado a partir de `plugins/dev-explained/references/terms/`. Não edite à mão.");
  out.push("");

  out.push(en ? "## Contents" : "## Sumário");
  out.push("");
  for (const [group, labels] of Object.entries(GROUPS)) {
    const inGroup = terms.filter((term) => term.meta.group === group);
    const links = inGroup.map((term) => `[${nameOf(term)}](#${anchorOf(`${term.meta.number}. ${nameOf(term)}`)})`);
    out.push(`- **${labels[lang]}:** ${links.join(", ")}`);
  }
  out.push("");

  for (const [group, labels] of Object.entries(GROUPS)) {
    out.push(`## ${labels[lang]}`);
    out.push("");
    for (const term of terms.filter((entry) => entry.meta.group === group)) {
      out.push(`### ${term.meta.number}. ${nameOf(term)}`);
      out.push("");
      for (const section of SECTIONS[lang]) {
        out.push(`**${section}**`);
        out.push("");
        out.push(term[lang][section]);
        out.push("");
      }
      const checks = term.meta.app_safety || [];
      if (checks.length) {
        const links = checks.map((id) => `[${id} ${APP_SAFETY[id][lang]}](${APP_SAFETY_URL}/${APP_SAFETY[id].file})`);
        out.push(`${en ? "**Related app-safety checks:**" : "**Falhas ligadas no app-safety:**"} ${links.join(", ")}.`);
        out.push("");
      }
    }
  }
  out.push("---");
  out.push("");
  out.push(en
    ? "Independent project, not affiliated with or endorsed by Anthropic."
    : "Projeto independente, sem vínculo com a Anthropic.");
  return `${out.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
}

/** The index the skill reads first: names, synonyms and file of each term. */
function renderIndex(terms) {
  const out = [
    "# Term index",
    "",
    "Generated from `terms/` by `npm run glossary`. Do not edit by hand.",
    "",
    "Match the user's word against `id`, both names and the synonyms (case and",
    "accents ignored), then open only the matching file in `terms/`.",
    "",
    "| # | id | group | kind | name_en | name_pt | synonyms | file |",
    "|---|----|-------|------|---------|---------|----------|------|",
  ];
  for (const term of terms) {
    const { number, id, group, kind, name_en: nameEn, name_pt: namePt, synonyms = [] } = term.meta;
    out.push(`| ${number} | ${id} | ${group} | ${kind} | ${nameEn} | ${namePt} | ${synonyms.join(", ")} | terms/${term.file} |`);
  }
  return `${out.join("\n")}\n`;
}

export function buildGlossaries() {
  const terms = readTerms();
  return {
    "glossary.en.md": renderGlossary(terms, "en"),
    "glossario.pt.md": renderGlossary(terms, "pt"),
  };
}

/** Every generated file: absolute path -> content. */
export function buildOutputs() {
  const outputs = Object.fromEntries(Object.entries(buildGlossaries()).map(([name, content]) => [join(DOCS_DIR, name), content]));
  outputs[INDEX_PATH] = renderIndex(readTerms());
  return outputs;
}

function main() {
  const check = process.argv.includes("--check");
  let stale = 0;
  for (const [path, content] of Object.entries(buildOutputs())) {
    const name = relative(REPO_ROOT, path).replace(/\\/g, "/");
    let current = null;
    try {
      current = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
    } catch {
      current = null;
    }
    if (current === content) continue;
    if (check) {
      console.error(`${name} is out of date: run npm run glossary`);
      stale += 1;
    } else {
      writeFileSync(path, content, "utf8");
      console.log(`wrote ${name}`);
    }
  }
  return stale ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main();
