# claude-dev-explained

> **Independent project, not affiliated with or endorsed by Anthropic.** It only reads the code in your folder; settings in your hosting dashboard are not checked.

The 21 words every beginner needs to understand, explained with your own project.

`dev-explained` is a Claude Code plugin for people who build with AI and keep hearing words like API, deploy, RLS and webhook. Ask about a word and it explains it **using your own files**: where it is in your project (file and line), or what is missing and why it matters, how to do it well in your stack, and a ready request to paste into Claude. Ask with no word and you get a map of your project and the three places to start.

![dev-explained mapping a Next.js + Supabase shop in Claude Code](docs/demo.gif)

**Blog post:** [21 words every beginner building with AI must know](https://gustavojuvencio.com/en/blog/dev-explained-21-coding-words-for-beginners/) ([em português](https://gustavojuvencio.com/blog/dev-explained-21-palavras-de-programacao-para-iniciantes/)). More projects at [gustavojuvencio.com](https://gustavojuvencio.com).

**Status: v0.1.1.** The skill, the inventory script, the 20 term files and the glossary work. Every example passes its answer key in headless runs (table below).

## The 21 words

| Group | Words |
|-------|-------|
| How a site works | front-end, back-end, API, endpoint, database, CRUD |
| Security | authentication, RLS, environment variables, middleware, rate limit |
| Speed and integrations | cache, webhook |
| Going live | git, branch, deploy, staging and homologação (one entry), migration, rollback, logs |

Read them without the plugin in the glossary: [English](docs/glossary.en.md) · [Português](docs/glossario.pt.md).

## Install

### Claude Code (terminal, VS Code, or the Code tab of Claude Desktop)

```text
/plugin marketplace add gustavo-crtl/claude-dev-explained
/plugin install dev-explained@claude-dev-explained
```

In the Claude Desktop app, open the **Code** tab, choose your project folder and type the two lines above in the prompt box. Installed plugins then show up under **+ > Plugins**.

### Claude chat (claude.ai or the Chat tab of Claude Desktop)

1. Download `dev-explained-chat-skill.zip` from the [latest release](https://github.com/gustavo-crtl/claude-dev-explained/releases/latest).
2. Turn on code execution: **Settings > Capabilities > Code execution and file creation**.
3. Upload the ZIP: **Plugins > Add > Upload plugin** (on some accounts, **Customize > Skills > + > Upload a skill**).

The chat cannot see your computer. Attach your project as a `.zip` (without `node_modules`, `.env` files and build folders) to get it explained; with nothing attached, the skill explains each word with a generic example site. The full map, with Git and branches, needs Claude Code.

## Use

```text
/dev-explained:explain                 map of the project and where to start
/dev-explained:explain rate-limit      one word, with your own files
/dev-explained:explain homologação pt  synonyms work; pt or en picks the language
```

You can also just ask: "what is a webhook?", "does my project have staging?".

- **One word:** answered in the chat, in four parts: what it is (with an analogy), in your project, doing it well, next step.
- **The map:** saved to `.explain/YYYY-MM-DD-map.md` (and `.json`), with each word's status: Found, Partly, Missing, Not needed here, In the hosting (logs, rollback and staging often live in the hosting dashboard, not in the code) or Could not tell. "Where to start" lists up to three, risks first.
- **Read-only:** it never changes your code. When something is missing, it gives you the request to paste when you want the change. Security gaps point to [claude-app-safety](https://github.com/gustavo-crtl/claude-app-safety), a separate plugin.
- **Three modes:** full for Next.js, React (Vite), Express, Supabase, Firebase, Astro and FastAPI; reduced for other stacks (Django, Laravel, Rails, PHP...), where it searches by hand and says when it could not tell; learn for an empty folder.

Plugin skills are namespaced: typing `/explain` alone does not load this skill. Requires Node 18 or newer for the full mode.

## How it works

A Node script (no dependencies, read-only, offline) maps the project and writes the evidence for each word; the skill reads that evidence and explains it. The script finds; the model explains.

```bash
node plugins/dev-explained/scripts/explain.mjs inventory --root path/to/your/app --out path/to/your/app/.explain/inventory.json
```

- **What it reads:** the stack, where each file runs (browser, server, database), routes and middleware, database calls grouped into create, read, update and delete, RLS and Firebase rules, environment variable names, outside APIs, the login provider, rate limits, cache, logs, deploy and staging files, migrations, and Git (commits, branches, tags).
- **What it never does:** open real `.env` files (it lists them by name), use the network, install anything or run your app. Git is only read.

## Results

The skill runs headless (`claude -p`) on a copy of each example, with its own Git history, and the map is compared with the example's `expected.json`. A run passes when all 20 words are there, every Found and Missing is right, "Where to start" matches, and no cited file or line is invented. In reduced mode the answer key lists the statuses accepted for each word, and "Where to start" must follow the rule on the map's own statuses.

| Example | Stack | Mode | What it shows | Runs passed |
|---------|-------|------|---------------|-------------|
| `nextjs-supabase-shop` | Next.js + Supabase + Stripe | full | admin route without login, table without RLS, key in the browser | 4 of 4 |
| `express-api` | Express + Postgres | full | no rate limit, unsigned webhook, no migrations | 5 of 6 |
| `vite-firebase` | React (Vite) + Firebase | full | open Firestore rule, AI call from the browser | 4 of 4 |
| `fastapi-app` | FastAPI + SQLAlchemy | full | no rate limit, no migrations, no logs | 4 of 6 |
| `clean-app` | Next.js + Supabase, 44 code files | full | almost everything in place | 4 of 4 |
| `express-going-live` | Express + Postgres + Docker + Fly.io | full | deploy, staging, migrations with rollback, cache, logs | 4 of 4 |
| `empty-folder` | none | learn | no code yet | 4 of 4 |
| `django-recipes` | Django (not known by the script) | reduced | the skill confirms each word with Grep and Read; no rate limit on the login, only `print()` as logs | 3 of 3 |

The three failed runs came before one rule was made explicit: a permission problem (reading another user's order) is mentioned under authentication but does not lower its status. After that change, every run passed. Each run took 46 to 83 seconds.

## Development

```bash
npm test                                     # node:test, no dependencies
npm run glossary                             # rebuild docs/ and the term index from the term files
npm run chat-skill                           # build dist/dev-explained-chat-skill.zip
node tests/eval/run.mjs <example> --round 1  # one headless run of the skill, compared with the answer key
```

The term files in `plugins/dev-explained/references/terms/` are the single source of the skill's explanations and of the glossary. `examples/` holds small apps with gaps **on purpose**; never deploy them.

## Part of a series

Three Claude Code plugins for people building with AI, one for each moment:

| Moment | Plugin | Question |
|---|---|---|
| Before you start | [claude-site-builder](https://github.com/gustavo-crtl/claude-site-builder) | What should I use for each part, and what does it cost? |
| While you build | claude-dev-explained (this one) | What is this thing the AI created in my project? |
| Before you launch | [claude-app-safety](https://github.com/gustavo-crtl/claude-app-safety) | Is there a gap that will get me in trouble? |

You can install all three from a single list: the commands are on the [series page](https://gustavojuvencio.com/en/series/) and in the [claude-plugins](https://github.com/gustavo-crtl/claude-plugins) repository.

## Português

As 21 palavras que todo iniciante precisa entender, explicadas com o seu próprio projeto.

Plugin do Claude Code para quem desenvolve com IA. Você pergunta por uma palavra (API, deploy, RLS, webhook...) e ele explica com os **seus arquivos**: onde ela aparece no projeto (arquivo e linha) ou o que falta, como fazer bem feito na sua stack e um pedido pronto para colar no Claude. Sem palavra, ele monta o mapa do projeto e diz por onde começar.

- **Instalar no Claude Code** (terminal, VS Code ou aba Code do Claude Desktop): `/plugin marketplace add gustavo-crtl/claude-dev-explained` e depois `/plugin install dev-explained@claude-dev-explained`.
- **No chat do Claude:** baixe o `dev-explained-chat-skill.zip` na página de releases, ligue a execução de código nas configurações (Capacidades) e envie o arquivo em Plugins (Adicionar, Enviar plugin). Anexe o projeto em `.zip` para ele ser explicado.
- **Usar:** `/dev-explained:explain` (mapa e por onde começar), `/dev-explained:explain rate-limit` (uma palavra) ou `/dev-explained:explain homologação pt` (sinônimos funcionam; `pt` ou `en` escolhe o idioma). Também dá para perguntar "o que é webhook?".
- **Glossário sem o plugin:** [glossário em português](docs/glossario.pt.md).

Só lê o código; nunca muda nada. Projeto independente, sem vínculo com a Anthropic. Lê só o código da sua pasta; as configurações no painel da hospedagem não são conferidas.

**Post no blog:** [21 palavras que todo iniciante com IA precisa entender](https://gustavojuvencio.com/blog/dev-explained-21-palavras-de-programacao-para-iniciantes/). Outros projetos em [gustavojuvencio.com](https://gustavojuvencio.com).

### Parte de uma série

Três plugins do Claude Code para quem cria com IA, um para cada momento:

| Momento | Plugin | Pergunta |
|---|---|---|
| Antes de começar | [claude-site-builder](https://github.com/gustavo-crtl/claude-site-builder) | O que usar em cada parte e quanto custa? |
| Durante | claude-dev-explained (este) | O que é isso que a IA criou no meu projeto? |
| Antes de lançar | [claude-app-safety](https://github.com/gustavo-crtl/claude-app-safety) | Tem alguma brecha que vai me dar problema? |

Dá para instalar os três de uma lista só: veja os comandos na [página da série](https://gustavojuvencio.com/serie/) ou no repositório [claude-plugins](https://github.com/gustavo-crtl/claude-plugins).

## Versions

- **0.1.1 (2026-12-14):** in learn mode (no code yet), the answer ends by suggesting the [site-builder](https://github.com/gustavo-crtl/claude-site-builder), which tells you what to use for each part and how much it costs. Claude Code gets the install commands; the chat gets the link to its chat `.zip`.
- **0.1.0 (2026-12-14):** first version.

## License

MIT
