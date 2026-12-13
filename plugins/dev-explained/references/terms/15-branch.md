---
id: branch
number: 15
group: going-live
kind: improvement
name_en: Branch
name_pt: Branch
synonyms: [branches, ramo, ramificação, main, master, develop, feature branch, pull request, pr, merge]
app_safety: []
---

## For the skill

### Read in the inventory

- `git.currentBranch`, `git.branches`, `git.remoteBranches`.
- `terms[branch].facts`.

### By status

- `found`: list the branches and say which one is current. If there is a
  `develop` or `staging` branch, connect it to staging.
- `partial`: only one branch, so every test happens on the version that goes
  live. Suggest one branch per change, merged back when it works.
- `missing`: no Git yet; start with the git term.
- `not-applicable`: Git was not read in this run.

### Next step

"Create a branch for <change>, make the change there, and tell me how to merge
it into main when it works."

## EN

### What it is

A branch is a parallel line of work in Git. You copy the current state, change
it on the side, and merge it back only when it works. `main` is usually the
branch that goes live.

### Analogy

A draft copy of a document. You write on the draft; the clean copy stays
untouched until you decide the draft is ready.

### Real example

```bash
git switch -c new-checkout
# ... changes and commits ...
git switch main
git merge new-checkout
```

On GitHub, the merge is usually done through a pull request, which shows the
changes for review.

### Common mistake

Doing everything on `main` while the site deploys from it. A half-finished
change goes live by accident.

### Doing it well

- `main` always works and is what goes live.
- One short-lived branch per change, with a name that says what it is.
- Merge often; long branches drift away and become hard to merge.
- Connect branches to environments: preview deploys per branch, `develop` to
  staging.

## PT

### O que é

Branch é uma linha de trabalho paralela no Git. Você copia o estado atual, muda
ao lado e junta de volta só quando funciona. A `main` costuma ser a branch que
vai ao ar.

### Analogia

O rascunho de um documento. Você escreve no rascunho; a versão final fica
intacta até você decidir que o rascunho está pronto.

### Exemplo real

```bash
git switch -c novo-checkout
# ... mudanças e commits ...
git switch main
git merge novo-checkout
```

No GitHub, a junção costuma ser feita por um pull request, que mostra as
mudanças para revisão.

### Erro comum

Fazer tudo na `main` enquanto o site faz deploy a partir dela. Uma mudança pela
metade vai ao ar sem querer.

### Como fazer bem feito

- A `main` sempre funciona e é o que vai ao ar.
- Uma branch curta por mudança, com um nome que diz o que ela é.
- Junte com frequência; branches longas se afastam e ficam difíceis de juntar.
- Ligue branches a ambientes: deploy de prévia por branch, `develop` para
  homologação.
