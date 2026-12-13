# claude-dev-explained

> Work in progress (v0.1 not released). The full README, with the install steps, comes with the release.

The 21 words every beginner needs to understand, explained with your own project.

A Claude Code plugin (`dev-explained`). A read-only Node script maps your project and finds where each term lives (file and line), what is only partly there and what is missing. The skill then explains each term with your own files and says where to start.

## What works today

The inventory script (no dependencies, offline, Node 18+):

```bash
node plugins/dev-explained/scripts/explain.mjs inventory --root <your-project> --out .explain/inventory.json
```

It prints one line (mode, stack and term counts) and writes the JSON with a `terms` section: one entry per term with a suggested status (`found`, `partial`, `missing`, `not-applicable`, `outside-code`), evidence and facts.

## Tests

```bash
npm test
```

The `examples/` folder has 7 projects (5 from [claude-app-safety](https://github.com/gustavo-crtl/claude-app-safety), one ready to go live and an empty one). Each `expected.json` holds the right status of every term.

## License

MIT. Independent project, not affiliated with Anthropic.
