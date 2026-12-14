// The 20 term files are the source of the skill's explanations and of the
// glossary. These tests keep them complete and in step with the script.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { APP_SAFETY, GROUPS, SECTIONS, SKILL_SECTIONS, buildOutputs, readTerms } from "../scripts/build-glossary.mjs";
import { TERMS } from "../plugins/dev-explained/scripts/lib/terms.mjs";
import { REPO_ROOT } from "./helpers.mjs";

const terms = readTerms();

test("one term file per term, in the script's order, with matching metadata", () => {
  assert.deepEqual(terms.map((term) => term.meta.id), TERMS.map((entry) => entry.id));
  for (const [index, term] of terms.entries()) {
    const expected = TERMS[index];
    assert.equal(term.file, `${String(expected.number).padStart(2, "0")}-${expected.id}.md`);
    assert.equal(term.meta.number, expected.number, term.file);
    assert.equal(term.meta.group, expected.group, term.file);
    assert.equal(term.meta.kind, expected.kind, term.file);
    assert.ok(GROUPS[term.meta.group], term.file);
    assert.ok(term.meta.name_en && term.meta.name_pt, term.file);
  }
});

test("every term has the skill sections and the five glossary sections in both languages", () => {
  for (const term of terms) {
    for (const section of SKILL_SECTIONS) assert.ok(term.skill[section], `${term.file}: skill / ${section}`);
    for (const lang of ["en", "pt"]) {
      assert.deepEqual(Object.keys(term[lang]), SECTIONS[lang], `${term.file}: ${lang}`);
      for (const section of SECTIONS[lang]) assert.ok(term[lang][section].length > 20, `${term.file}: ${lang} / ${section}`);
    }
  }
});

test("every status the script can give is covered in the skill section", () => {
  // The skill must know what to say for each status this term can get.
  const source = readFileSync(join(REPO_ROOT, "plugins", "dev-explained", "scripts", "lib", "terms.mjs"), "utf8");
  for (const term of terms) {
    const byStatus = term.skill["By status"];
    for (const status of ["found", "partial", "missing", "outside-code"]) {
      const ruleName = { "env-vars": "envVars", "rate-limit": "rateLimit", git: "gitTerm", "front-end": "frontEnd", "back-end": "backEnd" }[term.meta.id] || term.meta.id;
      const body = source.match(new RegExp(`function ${ruleName}\\([^)]*\\) \\{([\\s\\S]*?)\\n\\}`))?.[1] || "";
      if (body.includes(`"${status}"`)) assert.match(byStatus, new RegExp(`\`${status}\``), `${term.file}: ${status}`);
    }
  }
});

test("synonyms are unique across terms and app-safety links exist", () => {
  const seen = new Map();
  for (const term of terms) {
    for (const synonym of term.meta.synonyms || []) {
      const key = synonym.toLowerCase();
      assert.ok(!seen.has(key), `"${synonym}" is in ${seen.get(key)} and ${term.file}`);
      seen.set(key, term.file);
    }
    for (const id of term.meta.app_safety || []) assert.ok(APP_SAFETY[id], `${term.file}: ${id}`);
  }
});

test("the glossaries and the term index are up to date with the term files", () => {
  const outputs = buildOutputs();
  assert.equal(Object.keys(outputs).length, 3);
  for (const [path, content] of Object.entries(outputs)) {
    const current = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
    assert.equal(current, content, `${path} is out of date: run npm run glossary`);
  }
});
