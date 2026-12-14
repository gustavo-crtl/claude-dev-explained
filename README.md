# claude-dev-explained

> Work in progress (v0.1 not released). The full README, with the install steps, comes with the release.

The 21 words every beginner needs to understand, explained with your own project.

A Claude Code plugin (`dev-explained`). A read-only Node script maps your project and finds where each term lives (file and line), what is only partly there and what is missing. The skill then explains each term with your own files and says where to start.

## What works today

The skill, from a local copy of this repository:

```bash
claude --plugin-dir plugins/dev-explained
```

Then, inside your project:

- `/dev-explained:explain`: a map of the 20 entries in 4 groups, with the status of each one in your project and the 3 places to start. Saved in `.explain/YYYY-MM-DD-map.md` (and `.json`).
- `/dev-explained:explain <term>`: what it is, where it is in your project (file and line) or what is missing, how to do it well and a ready request to paste. Synonyms work: `env`, `homologação`, `endpoints`.
- Add `pt` or `en` to choose the language.

It only reads your code. It never changes it.

The inventory script (no dependencies, offline, Node 18+):

```bash
node plugins/dev-explained/scripts/explain.mjs inventory --root <your-project> --out .explain/inventory.json
```

It prints one line (mode, stack and term counts) and writes the JSON with a `terms` section: one entry per term with a suggested status (`found`, `partial`, `missing`, `not-applicable`, `outside-code`), evidence and facts.

## Glossary

The 20 entries (21 words: staging and homologação are one entry) are in [English](docs/glossary.en.md) and [Portuguese](docs/glossario.pt.md). They are generated from the term files in `plugins/dev-explained/references/terms/`, which the skill also reads:

```bash
npm run glossary
```

## Tests

```bash
npm test
```

To measure the skill itself (runs `claude -p` on a copy of an example and compares the map with the answer key):

```bash
node tests/eval/run.mjs nextjs-supabase-shop --round 1
```

The `examples/` folder has 7 projects (5 from [claude-app-safety](https://github.com/gustavo-crtl/claude-app-safety), one ready to go live and an empty one). Each `expected.json` holds the right status of every term.

## License

MIT. Independent project, not affiliated with Anthropic.
