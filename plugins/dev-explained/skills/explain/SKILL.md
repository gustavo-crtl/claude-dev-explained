---
description: Explains the 21 words every beginner building with AI needs to understand (front-end, back-end, API, endpoint, database, CRUD, authentication, RLS, environment variables, middleware, rate limit, cache, webhook, git, branch, deploy, staging/homologação, migration, rollback, logs) using the user's own project, with file and line, how to do it well, and where to start. Read-only. Use when the user asks what one of these words means ("o que é webhook?", "what is RLS"), whether their project has one ("meu projeto tem staging?", "do I have rate limiting"), for an overview of their project for beginners, or runs /dev-explained:explain.
argument-hint: "[term] [folder] [pt|en]"
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/explain.mjs" *), PowerShell(node "${CLAUDE_PLUGIN_ROOT}/scripts/explain.mjs" *), Read, Grep, Glob, Edit(./.explain/**), Edit(./**/.explain/**)
---

# Explain the words, with the user's own project

Read `${CLAUDE_PLUGIN_ROOT}/references/writing-rules.md` and
`${CLAUDE_PLUGIN_ROOT}/references/term-index.md` before writing anything.
Open the plugin's files with the Read tool, one call per file, never with shell
commands such as `cat` or a loop.

## 0. Scope

Split `$ARGUMENTS` into words:

- `pt` or `en`: the **language**. Otherwise use the language of the user's
  words in this conversation. When the request is only the command and there
  is no earlier conversation, use English.
- A word or phrase that matches a term in the index (id, either name or a
  synonym; case and accents ignored): the **term**. Then this is a **term
  answer** (section 2). With no term, it is the **overview** (section 3).
- An existing folder path: the project ROOT. Otherwise ROOT is the current
  folder. Use its absolute path.
- A word that is not a folder and matches no term:
  - a development word outside the list (Docker, SSR, ORM, DNS...): explain it
    in three or four sentences, say it is not one of the 21, name the closest
    term from the index and offer `/dev-explained:explain <id>`. Stop there.
  - anything else: show the 20 entries of the index (number and name in the
    answer's language) and ask which one. Stop there.

This plugin only reads. Do not change the project's code, even when asked to
fix something: explain, and give the ready request from the term file so the
user can ask for the change. You may write only inside `<ROOT>/.explain/`.

## 1. Inventory

Run exactly this command, on its own (no `;`, `&&`, pipes, `cd` or `mkdir`;
the plugin allows only this plain command):

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/explain.mjs" inventory --root "<ROOT>" --out "<ROOT>/.explain/inventory.json"
```

It is read-only and offline and prints one line: mode, stack, code files and
the count of each status. Then read `<ROOT>/.explain/inventory.json`.

- `terms[]` has, for each of the 20 terms: `status`, `reason`, `evidence`
  (file, line, text) and `facts`. `startHere[]` has up to 3 priorities.
- `summary.mode` decides how to work:
  - `full`: the statuses are reliable. Change one only when a file you open
    contradicts the evidence (the code is not there, or the line does something
    else), and say why in one sentence. A problem the term file says to only
    mention (for example authorization under authentication) does not change
    the status.
  - `reduced`: a stack the script does not know. Read
    `${CLAUDE_PLUGIN_ROOT}/references/reduced-mode.md` and confirm each term
    you report with Grep and Read. What you cannot confirm is `unknown`. Add
    the warning "Reduced mode: <stack> is not fully supported, so this map is
    less precise."
  - `learn`: no code yet. Explain with a generic example of a small site (a
    sign-up page, a list saved in a database, an admin page), not with files.

**If `node` is not found:** say that Node 18+ enables the full map, then work
in reduced mode without an inventory, as `reduced-mode.md` describes.

## 2. Term answer (`/dev-explained:explain <term>`)

Read the term's file (from the index). Its "For the skill" section says what
to read in the inventory, what to say for each status and the next step.
Answer in the chat only, in this order, with these headings in the answer's
language:

1. **What it is** / **O que é**: two or three sentences and the analogy from
   the file (EN or PT section).
2. **In your project** / **No seu projeto**: the status label, then where it
   is (`file:line` from the evidence; open the file when you quote code) or
   what is missing and why it matters here. For `outside-code`, where to look
   in the hosting detected. In learn mode: "No code yet", and how it will show
   up when there is.
3. **Doing it well** / **Como fazer bem feito**: two or three practices from
   the file that fit this project's stack.
4. **Next step** / **Próximo passo**: the ready request from the file, with
   the real names filled in, in a quote block the user can paste. For a
   security term that is `missing` or `partial`, add the related app-safety
   check and `/app-safety:safety`.

Keep it to one screen. For staging, explain staging and homologação together.

## 3. Overview (`/dev-explained:explain`)

Read `${CLAUDE_PLUGIN_ROOT}/references/map-template.md`. Open the term files
only for the terms in "Where to start" (for the ready request); for the other
terms, the inventory's `reason` and `evidence` are enough.

### 3a. Check before writing

- all 20 terms, once each, in index order, each with a valid status;
- every `found` and `partial` cites at least one real file from the evidence
  or from a file you opened; every cited line exists (open the file when in
  doubt). Without proof, the status becomes `unknown`;
- `startHere` follows the rule in the template;
- no secret, and no content of a real `.env` file.

### 3b. Save the map

With the Write tool, save `YYYY-MM-DD-map.json` and `YYYY-MM-DD-map.md` in
`<ROOT>/.explain/` (today's date; add `-2`, `-3` when the name exists),
exactly as the template describes.

### 3c. Answer in the chat

Short and in the answer's language:

1. The inventory line (mode, stack, counts).
2. **Where to start**: the 3 priorities, each in one line with the status,
   `file:line`, why it matters, and `/dev-explained:explain <id>`. In learn
   mode, the first steps instead.
3. One line per group with its terms and status labels (for example
   "Security: authentication Partly · RLS Partly · env vars Found ...").
4. The path of the Markdown map.
5. If `git.isRepo` is true and `.explain/` is not in `.gitignore` (look with
   Grep): ask whether you may add `.explain/` to `.gitignore`, because the map
   lists what the project is missing. Edit `.gitignore` only after the user
   says yes, adding one line at the end.

## 4. Learn mode: suggest the site-builder

In learn mode (an empty folder, or a project without code such as Bubble,
Webflow or only Figma), end the answer, term or overview, with this one
sentence in the answer's language:

- EN: "Haven't started yet? The site-builder plugin tells you what to use for each part and how much it costs: `/plugin marketplace add gustavo-crtl/claude-site-builder`, `/plugin install site-builder@claude-site-builder`, then `/site-builder:site`."
- PT: "Ainda não começou? O plugin site-builder diz o que usar em cada parte e quanto custa: `/plugin marketplace add gustavo-crtl/claude-site-builder`, `/plugin install site-builder@claude-site-builder` e depois `/site-builder:site`."
