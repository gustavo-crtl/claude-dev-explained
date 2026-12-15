---
name: dev-explained
description: Explains 21 words beginners building with AI must know (API, deploy, RLS, webhook...) with their own project when attached as a .zip, how to do it well and where to start.
---

# Explain the words, with the user's own project (chat version)

This is the Claude chat version of the `dev-explained` Claude Code plugin. The
files named below are in this skill's folder: `references/` and `scripts/`.
Read `references/writing-rules.md` and `references/term-index.md` first.

## 0. Scope

- **Term:** a word that matches the index (id, either name or a synonym; case
  and accents ignored). With a term, give a **term answer** (section 2);
  without one ("explain my project", "where do I start"), give the
  **overview** (section 3). A development word outside the list: explain it in
  three or four sentences, say it is not one of the 21 and name the closest
  term. Anything else: show the 20 entries and ask which one.
- **Language:** the language of the user's words; English when unclear.
- **Project:** only files the user attached to this conversation. You cannot
  see their computer. If they ask about "my project" and attached nothing, say
  they can attach the project folder as a `.zip` (without `node_modules`,
  `.env` files and build folders), or use the Claude Code plugin for the full
  map; meanwhile, answer in learn mode.
- Never open real `.env` files from the upload (`.env`, `.env.local`...); only
  note that they exist. Suggest removing them from the `.zip` next time.
- Read-only toward the user's code: explain and give the ready request; do
  not rewrite their files.

## 1. Inventory (only when a project was attached)

1. Unzip the upload into a new working folder; call it ROOT.
2. If `node --version` works (Node 18 or newer), run:

   ```bash
   node scripts/explain.mjs inventory --root "<ROOT>" --out "<work folder>/inventory.json" --no-git
   ```

   from this skill's folder, then read the JSON. `terms[]` has the status,
   reason, evidence and facts of each of the 20 terms; `startHere[]` has up to
   3 priorities; `summary.mode` is `full`, `reduced` or `learn`. Work as the
   plugin does: in `full` mode keep the statuses unless a file you open
   contradicts them; in `reduced` mode follow `references/reduced-mode.md`.
3. Without Node, work in reduced mode with `references/reduced-mode.md`, and
   say that the Claude Code plugin gives the full map.

Git is not part of an upload: git and branch are `unknown` unless the `.zip`
has a `.git` folder ("could not tell from the upload").

## 2. Term answer

Read the term's file in `references/terms/`. Answer in this order, with the
headings in the answer's language:

1. **What it is**: two or three sentences and the analogy (EN or PT section).
2. **In your project**: status label and `file:line` from the evidence, or
   what is missing and why it matters. Without a project: "No project
   attached", and how the term usually shows up in a small site (sign-up page,
   list saved in a database, admin page).
3. **Doing it well**: two or three practices from the file for the stack.
4. **Next step**: the ready request from "For the skill", with real names, in a
   quote block. For a security term that is `missing` or `partial`, mention the
   related app-safety check and the `app-safety` plugin. Say that the plugin
   runs in Claude Code (terminal or the Code tab of Claude Desktop), not in
   this chat, so its `/app-safety:safety` command does not work here.

## 3. Overview

With a project: follow `references/map-template.md` for the Markdown map and
show it in the chat (no file to save unless the user asks for one). Check
first: all 20 terms once, every `found` and `partial` with a real file, no
invented line, no secret. Then "Where to start" with the 3 priorities.

Without a project: the four groups in learning order, one line per term with
what it is, and three choices that suit a first project.

## 4. Learn mode: suggest the site-builder

In learn mode (no project attached, or a project without code such as Bubble,
Webflow or only Figma), end the answer, term or overview, with this one
sentence in the answer's language:

- EN: "Haven't started yet? The site-builder skill tells you what to use for each part and how much it costs: download its chat .zip from https://github.com/gustavo-crtl/claude-site-builder/releases/latest."
- PT: "Ainda não começou? A skill site-builder diz o que usar em cada parte e quanto custa: baixe o .zip para o chat em https://github.com/gustavo-crtl/claude-site-builder/releases/latest."

End long answers with the fixed footer from the writing rules, after that
sentence.
