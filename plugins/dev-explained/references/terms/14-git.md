---
id: git
number: 14
group: going-live
kind: base
name_en: Git
name_pt: Git
synonyms: [github, gitlab, commit, commits, repositório, repositorio, repository, repo, versionamento, version control, histórico]
app_safety: [S13]
---

## For the skill

### Read in the inventory

- `git`: `isRepo`, `commits`, `lastCommitDate`, `envIgnored`.
- `terms[git].facts`.

### By status

- `found`: say how many commits and the date of the last one. If `envIgnored`
  is false, warn that `.env` would go into Git (app-safety S13).
- `missing`: the folder has no history. Explain what is lost (going back,
  seeing what changed) and offer the first three commands.
- `not-applicable`: Git was not read in this run (`--no-git`).

### Next step

"Turn this folder into a Git repository with a .gitignore that leaves out .env
and node_modules, and make the first commit."

## EN

### What it is

Git is the tool that records the history of your code. Each commit is a saved
snapshot with a message: what changed and why. GitHub and GitLab are websites
that keep a copy of that history online.

### Analogy

The "save game" of a video game, with a note on each save. If something breaks,
you load an earlier save.

### Real example

```bash
git init
git add .
git commit -m "Checkout page with Stripe"
```

Later, `git log` shows every save, and `git diff` shows what changed.

### Common mistake

Working for weeks without commits, or making one giant commit called "update".
Another: committing `.env` with real keys; they stay in the history even after
the file is deleted.

### Doing it well

- Small commits with a clear message, each one leaving the app working.
- `.gitignore` from day one: `.env`, `node_modules`, build folders.
- Keep a copy on GitHub (a private repository is fine).
- Before asking an AI for a big change, commit: it is your way back.

## PT

### O que é

Git é a ferramenta que guarda o histórico do seu código. Cada commit é uma foto
salva com uma mensagem: o que mudou e por quê. GitHub e GitLab são sites que
guardam uma cópia desse histórico na internet.

### Analogia

O "salvar jogo" de um videogame, com uma anotação em cada save. Se algo quebra,
você carrega um save anterior.

### Exemplo real

```bash
git init
git add .
git commit -m "Página de checkout com Stripe"
```

Depois, `git log` mostra todos os saves, e `git diff` mostra o que mudou.

### Erro comum

Trabalhar semanas sem commit, ou fazer um commit gigante chamado "update".
Outro: mandar o `.env` com chaves reais; elas ficam no histórico mesmo depois
de apagar o arquivo.

### Como fazer bem feito

- Commits pequenos, com mensagem clara, cada um deixando o app funcionando.
- `.gitignore` desde o primeiro dia: `.env`, `node_modules`, pastas de build.
- Guarde uma cópia no GitHub (repositório privado serve).
- Antes de pedir uma mudança grande para uma IA, faça um commit: é o seu
  caminho de volta.
