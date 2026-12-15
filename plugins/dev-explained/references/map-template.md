# Map template

The overview (`/dev-explained:explain` with no term) saves two files in
`<ROOT>/.explain/`, named with today's date: `YYYY-MM-DD-map.json` and
`YYYY-MM-DD-map.md` (add `-2`, `-3` when the name exists). Both describe the
same result.

## JSON (exactly this shape)

```json
{
  "tool": "dev-explained",
  "toolVersion": "<inventory.toolVersion>",
  "date": "YYYY-MM-DD",
  "language": "en",
  "mode": "full",
  "stacks": ["nextjs", "supabase"],
  "terms": [
    {
      "id": "rate-limit",
      "status": "missing",
      "summary": "One sentence in the map's language about this project.",
      "evidence": [{ "file": "app/api/login/route.ts", "line": 8 }]
    }
  ],
  "startHere": ["rate-limit", "authentication", "rls"],
  "warnings": []
}
```

- `terms`: all 20 terms, in the index order (1 to 20), each once.
- `status`: one of `found`, `partial`, `missing`, `not-applicable`,
  `outside-code`, `unknown`.
- `evidence`: the places the summary relies on, at most 3. Paths relative to
  ROOT with forward slashes; `line` only when known (omit it otherwise). Empty
  for `not-applicable`, `outside-code` and `unknown`.
- `startHere`: the inventory's `startHere` ids, unless you changed a status;
  then apply the same rule (risk, then base, then improvement; `missing` before
  `partial`; at most 3; only `missing` and `partial` terms).
- `warnings`: short strings (reduced mode, no Git, no Node, large files skipped).

## Markdown

Write it in the map's language, in this order. Headings in Portuguese in
brackets.

```markdown
# Project map: <folder name>            [# Mapa do projeto: <pasta>]

<date> · Mode: <full | reduced | learn> · Stack: <stacks or "not recognized">

## Where to start                         [## Por onde começar]

1. **<term name>** (<status label>): why it matters here, with `file:line`.
   - Learn more: `/dev-explained:explain <id>`
   - Ready request: "<request with real names>"
2. ...
3. ...

(No priorities: say that nothing is missing in the code and suggest one term
worth reading, usually `staging` or `rollback`.)

## 1. How a site works                     [## 1. Como um site funciona]

| Term | Status | In your project |
|------|--------|-----------------|
| Front-end | Found | Pages in `app/`, made with Next.js (`app/page.tsx`). |
| ... | | |

## 2. Security / 3. Speed and integrations / 4. Going live
(same table; group names from the term index groups)

## Warnings                               [## Avisos]
(only when there are any)

---
<fixed footer>
```

- Mode names: `full` = Full / Completo, `reduced` = Reduced / Reduzido,
  `learn` = Learn / Aprender. Same in the chat answer.
- One row per term, one sentence in "In your project", with `file:line` when
  there is evidence. Use the status labels from the writing rules.
- Learn mode: no "Where to start" priorities from the project. Instead,
  "First steps" / "Primeiros passos": the four groups in learning order and
  three choices that suit a first project. The tables say "No code yet" /
  "Ainda sem código" in the third column. End "First steps" with the
  site-builder sentence from section 4 of the SKILL.md.
