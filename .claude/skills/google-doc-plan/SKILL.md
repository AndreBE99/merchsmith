---
name: google-doc-plan
description: Turns a client feedback Google Doc (items, bug reports, screenshots, inline replies like "✅ …" and client comments like "J: …") into a phased, task-by-task implementation plan, reviewing each item and screenshot in depth (zoomed, region by region), decomposing it into sub-asks and asking the user about anything unclear, with evidence, root-cause hypotheses, files, acceptance criteria and validation steps for every item. Read-only — it never changes code. Trigger: /google-doc-plan <doc URL> [scope notes], or when the user shares a Google Doc of requirements/fixes and asks to "revisa cada punto", "genera un plan por fases", "lista de tareas del doc", "plan del Google Doc".
---

# google-doc-plan

Produce a plan that someone (usually Claude in a later turn) can execute **one task at a time** and that covers
**every** requirement and comment in the doc. This skill **only analyses and writes the plan file**: it must not edit
source code, run migrations, write to databases, change settings, commit, or deploy. Reading code, the design
reference, the database (read-only) and the running app is expected.

Reply in the user's language (usually Spanish). Keep the task list (`update_plan`) updated per step.

## Why this skill exists (lessons from real rounds)

The first pass at a feedback doc usually misses things because:
- the doc renders on a canvas, so page text extraction returns nothing — the content and **screenshots** must be pulled
  from the HTML export;
- the **screenshot is often the real requirement**: "Purchase order – Next steps needs designing" turned out to be the
  Claude design's page 3; "PO design / Supplier SKU / Via Us" all pointed at one dialog ("Check & send"); "Avatars not
  showing" was the project header, not a PDF;
- items marked "✅ done" are frequently **still broken for the client** (their environment is the deployed app, not local;
  the fix covered one UI but not its twin; data/config, not code, was the cause; a browser cache showed stale data);
- the same feature often has **two or more implementations** (a popover and a modal collaborator picker; two address
  form components; several page-title styles; a frontend print page and a backend PDF renderer) — fixing one leaves the
  client's screen untouched;
- some "bugs" are **settings or data** (a footer toggle saved off, a project with no account manager, a supplier with no
  users, two variants sharing a colour) and need a different fix than code;
- items that need a **client decision** block work and must be collected up front, not discovered mid-implementation;
- **small gaps**: a plan that covered "the main thing" of an item but not a second clause of the sentence, a word in a
  screenshot annotation, a value visible in the screenshot (a label, a column, an alignment, a colour, a count), or the
  same issue on a sibling screen. When the user later went item by item by hand, these are what they found. The skill
  must reach that hand-review quality: **slow, literal, one item at a time, and ask when anything is unclear**.

Every rule below exists to catch one of those.

## Working mode: depth over speed

- Treat each item as if the user were reviewing it with you: read every word of the thread, look at every pixel area
  of its screenshots, and do not move on until each sub-ask has an owner in the plan.
- Never summarise an item before decomposing it (Step 2b). Summaries are where gaps hide.
- Ambiguity is resolved by **asking the user** (Step 3b), not by picking a reading silently. A guess is allowed only
  for trivial, low-cost details, and must be written in the task as `Supuesto:` so the user sees it.
- Do not split this work across subagents: the screenshots and threads must be read in this context. Breadth (grepping
  for all implementations) can be delegated; interpretation cannot.

## Step 0 — Confirm inputs (ask only what you cannot infer)

Collect, from the message or the conversation:
1. Doc URL (and tab, if it has several).
2. **Scope**: which sections to include/skip (e.g. "skip Xero and everything after 'Claude Updates'"). If the user says
   "everything after X", find X's exact position in the doc text and cut there.
3. Who the comment authors are (initials like `J:` = client; `✅`/`❌` lines = our previous replies). Infer from the doc;
   ask only if ambiguous.
4. The repos in play and the design reference folder (e.g. `Merchsmith Platform Design/` = "Claude Design"). If the
   user updated the reference "only as context", **plan only what the doc asks**; reference changes that no doc item
   requests go to an "Out of scope — later" list, never into tasks.
5. Where the client sees the app (deployed dev URL) vs local, and how to log in as each role locally (ghost mode,
   dev profiles). Needed for the validation column.

**Previous plans — always end with exactly one plan.** Find every earlier plan file in the workspace root
(`*-PLAN.md`, `UPDATES-FIXES-TODO.md`, any plan this skill wrote before, for this doc or an earlier round) and read
each one fully. Build a carry-over list from them (see "Step 4b") before planning the new round.

## Step 1 — Read the whole doc, including screenshots

The Google Docs editor is a canvas; `get_page_text` returns almost nothing. Use the browser pane on the doc URL
(the user is signed in there) and fetch the HTML export from the page itself:

```js
// 1) Text with structure (run in the doc tab)
const h = await fetch(location.pathname.replace(/\/edit.*$/, '') + '/export?format=html').then(r => r.text());
window.__h = h;
h.replace(/<style[\s\S]*?<\/style>/g,'').replace(/<img[^>]*>/g,'[IMG]').replace(/<\/(p|li|h\d|div)>/g,'\n')
 .replace(/<li[^>]*>/g,'- ').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&')
 .replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\n\s*\n+/g,'\n')
```

Images are inline base64, often several MB — never return them through the tool. Show each one in an overlay and
screenshot it:

```js
// 2) Image viewer: __show(<char index>) shows the first <img> after that index
window.__show = (p) => { const h = window.__h; const j = h.indexOf('<img', p); const s = h.indexOf('src="', j) + 5;
  const src = h.slice(s, h.indexOf('"', s)); let d = document.getElementById('__ov');
  if (!d) { d = document.createElement('div'); d.id = '__ov';
    d.style.cssText = 'position:fixed;inset:0;z-index:999999;background:#fff;overflow:auto';
    const im = document.createElement('img'); im.id = '__im';
    im.style.cssText = 'max-width:100%;max-height:100vh;display:block;margin:auto'; d.appendChild(im);
    document.body.appendChild(d); }
  document.getElementById('__im').src = src; return j; };
// __show(__h.indexOf('<anchor text>'))  → then take a screenshot; zoom for small text
// cleanup when done: document.getElementById('__ov')?.remove(); delete window.__h;
```

**Look at every screenshot that belongs to an in-scope item, near pixel by pixel.** A single full-view screenshot is
not enough: small text, thin borders, red marks and greyed values are lost at that scale. For each image:

1. **Full view first** — screenshot the overlay to get the layout: which app/space, route (address bar if visible),
   role (header, avatar, nav), which page and state (tab, dialog, empty/filled, hover).
2. **Natural size** — get `naturalWidth`/`naturalHeight` (`document.getElementById('__im')`). If the image is larger
   than the viewport, set `max-width:none;max-height:none` and scroll, or use the `zoom` action, so every region is seen
   at ≥100%.
3. **Tile it** — zoom systematically over the image in a grid (e.g. 3×3, more for dense tables/PDFs), top-left to
   bottom-right. Read every piece of text verbatim, every number, every icon, every badge/status chip.
4. **Annotations** — find every mark the client added (red/yellow boxes, circles, arrows, strike-throughs, highlights,
   handwritten or typed notes in the image). Each annotation is its own requirement: zoom on it, transcribe it, and
   name the exact element it points to.
5. **Visual details** — note alignment, spacing, truncation/ellipsis, wrapping, colours, font weight/size differences,
   missing or duplicated elements, placeholder/"undefined"/"NaN"/empty values, wrong currency/date formats, scroll bars,
   overlapping elements, misaligned columns. Anything that looks off even if the text does not mention it goes into the
   item as `Observado en captura (no mencionado)` — it may be part of the complaint.
6. **Pairs** — when an item has a "current" (app) and a "target" (Claude design / another app / a PDF) image, compare
   them region by region and list every difference, not only the one in the text. Then open the matching reference
   page yourself and compare too.
7. **Write a screenshot record** per image: `IMG n — anchor «…» — tipo (actual|objetivo|ejemplo) — pantalla/rol —
   elementos y valores leídos — anotaciones — diferencias`. If any region stays unreadable even zoomed, say so and
   add a question for the user (Step 3b) instead of guessing.

Count `<img` occurrences in the in-scope range and check that every one has a record. Always remove the overlay
afterwards so the doc tab is left as found.

Also check for real Google Docs margin comments (in the export they appear as `[a]`, `[b]` footnotes at the end); treat
them like inline comments.

## Step 2 — Build the item inventory (nothing may be dropped)

Split the in-scope text into **atomic items**: one requirement, bug, question or comment each. Keep the thread together:
an original point + our `✅` reply + the client's `J:` follow-up form one item whose *current* ask is the latest comment.

For each item record:
- **Anchor**: the exact doc line it hangs on (used later to place the reply message).
- **Thread**: original ask → our previous reply → client follow-up (quote briefly).
- **Status class** (pick one):
  - `NEW` — not addressed before.
  - `REOPENED` — we said ✅ but the client says it is not done / not found / still wrong.
  - `CLAIMED-DONE` — ✅ with no client follow-up → still verify (Step 3), do not assume.
  - `PARTIAL` — our reply said partly done / "still to come …" → the remainder is a task.
  - `DECISION` — needs a client answer ("needs discussing", "I will come back to you", "you might want me to …").
  - `QUESTION` — the client asked how something works → needs an answer, maybe no code.
  - `OUT` — excluded by scope.
- **Evidence**: what the screenshot shows (screen, role, record IDs/URLs like order or project slugs).

Count items at the end and reconcile: every in-scope paragraph maps to ≥1 item or is explicitly marked "context only".

## Step 2b — Decompose each item into sub-asks (the anti-gap step)

For every item, break the thread into **sub-asks**, one per verifiable expectation. Sources, all mandatory:
- every clause of the original text and of each client follow-up ("X should show Y **and** be editable **and** appear
  on the PDF" = 3 sub-asks); words like "also", "and", "too", "same for", "everywhere", "all", "as well" multiply scope;
- every annotation and every relevant observation from the screenshot records (Step 1);
- every difference between "current" and "target" images;
- **implied asks**: the same change on twin implementations, other roles/spaces that see the same data, the PDF/email
  version of a screen, empty/long/many-items states, and our previous ✅ reply's promise if the client says it is not
  done.

Write them as a numbered checklist inside the item (`a)`, `b)`, …), each quoting its source (doc words, IMG n, or
"implícito: <why>"). Mark each as `claro` or `dudoso`. Every sub-ask later needs its own acceptance criterion; a task is
incomplete if any sub-ask has none.

## Step 3 — Analyse each item (read-only)

For every item that is not `OUT`, answer these, in this order. Do the cheap checks first; spend effort where the
evidence is unclear.

1. **Exact screen**: which route/component the client is looking at (from the screenshot and URL). If the doc names a
   feature generically ("Find address", "PO design"), identify *where* — if you cannot, it becomes a `DECISION`
   question ("which screen is this from?").
2. **All implementations**: grep for every component/route/renderer that implements this feature (e.g. both the
   popover and the modal picker; every address form; frontend print page *and* backend PDF; every page title). The
   task must list all of them.
3. **Current behaviour in code**: read the relevant code. Is it already implemented? Behind a permission/flag/role?
   Only on one side (backend vs frontend)? Only for new data (e.g. a rename that applies when linking, not to existing
   rows)?
4. **Data and config**: when the client's example has IDs (order, project, product), check the real records read-only
   (DB via the project's read-only path, or the API from the logged-in browser). Typical causes found this way: missing
   relation/default (no account manager), duplicate variants, a setting saved off, a supplier with no users, a stale
   persisted query cache in the browser. Note whether the fix is **code**, **data**, **setting** or **deploy**.
5. **Reference**: open the matching design reference page/module and note the exact target (fields, order, copy,
   styles — quote CSS values when visual). Only what the item asks.
6. **Root cause / approach**: the most likely cause (with the evidence) and the intended change, including fallbacks and
   edge cases (empty data, other roles, other countries, print vs screen).
7. **Risks**: shared components affected, persisted/print/PDF engines, permissions, migrations or new columns (flag
   them — they need the user), external services or keys (need the user's OK), cost.
8. **Acceptance criteria**: observable, checkable statements ("Check & send for order X shows SKU 269140-001").
9. **Validation**: where and as whom (local ghost of the client's account, specific record), what to look at, and that
   it must be re-checked on the deployed environment the client uses.
10. **Reply draft** (first person singular, "I" not "we"; see "Doc replies" below for the output format): one short `✅ …` line in the doc's language to post under the anchor once done (plain user-facing
    wording, where to find it in the app; no internal names).

If an item turns out to be already working, it still gets a task: "verify on <env> with <record>" plus the reply text
explaining where to find it.

## Step 3b — Clarify with the user before writing the plan

Collect every doubt found in Steps 1–3: sub-asks marked `dudoso`, unreadable screenshot regions, a screen you could not
identify, two plausible readings, a conflict between the text and the screenshot, between the doc and the reference, or
between the client's ask and current product rules, and anything where the scope ("only here or everywhere?") is not
explicit. **Any doubt, however small, is asked** — the user prefers a quick question over a gap.

- Separate them: questions **for the user** (internal: interpretation, scope, which approach) are asked now; questions
  only **the client** can answer go to Phase 0. When unsure which, ask the user.
- Ask with `AskUserQuestion`, up to 4 questions per call, batched by item, as many rounds as needed. Each question
  stands alone: name the item (doc anchor quoted), what you saw (e.g. "IMG 3 marks the Total column in red but the text
  only mentions VAT"), and offer the concrete readings as options with your recommended one first.
- Record the answers in the item (`Aclarado con el usuario: …`) and update its sub-asks. Do not write the plan file
  while a user question is unanswered; if the user does not answer, mark the item `[?]` with the open question.

## Step 3c — Gap review (adversarial pass)

Before writing, re-read each item from scratch as if you were the client checking the result, and ask:
1. If every acceptance criterion passed, would the client's text **and** screenshot be fully satisfied? Re-read the
   quoted words one by one.
2. Is there a sub-ask, annotation or screenshot difference with no acceptance criterion?
3. Is every implementation in "Dónde" covered by the change, and every role/space that sees it in "Validación"?
4. Does the reply draft promise anything the task does not deliver?
Fix what you find, and add a `Cobertura` line per task: `sub-asks a–f → criterios 1–6`. Any doubt that appears here
goes back to Step 3b.

## Step 4 — Group into phases and order the work

- **Phase 0 — Decisions & questions for the client**: every `DECISION`/`QUESTION`, phrased so the client can answer in
  one line, with our proposal. List which tasks each answer unblocks.
- Then group remaining tasks by area so related work lands together (e.g. Product & catalogue → Project → Orders &
  supplier data → PDFs/documents → Finance → Organisation/footer/store → Navigation & UI consistency → Supplier portal).
  Put data/back-end prerequisites before the screens and documents that consume them (e.g. order data fixes before the
  PO PDF redesign).
- Within a phase, order by dependency, then by client visibility.
- Mark tasks that need the user before execution: migrations, new schema columns, new API keys/accounts, saving
  settings on a live tenant, anything touching production.

## Step 4b — Compact what is left from previous plans

From every earlier plan, keep **everything that is not 100% resolved**; drop only what is verifiably finished.
- Keep: `[ ]` pending, `[~]` partial (only the remaining part), `[?]` to verify, `[D]` decisions without an answer,
  open questions, "needs the user" items (migrations, deploys, settings, keys), "verify on deployed env" steps not yet
  ticked, reply texts not yet pasted in the doc, notes/comments marked pending, and the "Fuera de alcance" list.
- Drop: `[x]` items whose verification is written down. A `[x]` with no verification note, or one the client re-opened
  in the doc, is kept as `[?]`.
- Merge: if a carried item matches a new doc item, fold it into that item (one task, thread kept, status = the more
  open one). Otherwise place it in the matching phase of the new plan, marked `(arrastre: <old plan file> <old id>)`,
  with its evidence, files, acceptance and reply draft carried over compactly (no history of finished sub-steps).
- Decisions already taken in old plans are carried as facts (in the header or the task), not re-asked.
- When unsure whether something was finished, keep it as `[?]` with what to check — never discard it silently.

## Step 5 — Write the plan file (the only one)

Write **one Markdown file** in the root of the workspace (e.g. `<DOC-SLUG>-PLAN.md`). It contains the new round
plus every carry-over item from Step 4b. Then **delete the previous plan files** (`rm`, they are in git history if
tracked), after checking that each old open item appears in the new plan (list old IDs → new IDs in a "Arrastre"
section). If the new file name equals an old one, overwrite it. After this step exactly one plan file must exist.
This deletion of old plan files is the only file removal the skill does. Structure:

```markdown
# <Doc title> — plan por fases (<round/date>)
Fuente: <doc URL> (tab), leído <date>. Alcance: <included> · Fuera: <excluded>.
Referencia de diseño: <folder> (solo para los puntos del doc).
Leyenda: [ ] pendiente · [x] hecho · [~] parcial · [?] dicen que no funciona → verificar · [D] decisión del cliente
Inventario: N puntos (NEW a · REOPENED b · CLAIMED-DONE c · PARTIAL d · DECISION e · QUESTION f · OUT g)

## Fase 0 — Decisiones y preguntas para <cliente>
- [D] 0.1 <question> — Propuesta: <…> — Desbloquea: 2.4, 7.4

## Fase 1 — <área>
- [ ] 1.1 **<short title>** (<status class>)
  - Doc: «<anchor line>» · J: «<client comment>»
  - Evidencia: <screenshot records (IMG n) and data/records checked>
  - Sub-requisitos: a) <…> (fuente: «…» | IMG n | implícito) · b) <…> · …
  - Aclarado con el usuario / Supuesto: <…>
  - Dónde: <route / component(s) / backend files — all implementations>
  - Causa probable: <…> (código | dato | ajuste | despliegue)
  - Referencia: <page/module + target values>
  - Cambio: <approach, fallbacks, edge cases>
  - Riesgos / requiere OK: <…>
  - Aceptación: 1) <checkable statement> 2) <…>
  - Cobertura: a→1, b→2, …
  - Validación: <env, role, record, what to look at>
  - Respuesta para el doc: ✅ <one line>

## Arrastre de planes anteriores
- <old file> <old id> → <new id> (o "fusionado en X" / "descartado: verificado [x] el <fecha>")
## Orden recomendado
## Fuera de alcance (para más adelante)
```

Use the user's language for the plan body; keep quotes from the doc verbatim.

## Step 6 — Report

Send a short message: where the plan file is, which old plan files were deleted and how many open items were carried over, item counts by status, the Phase 0 questions (they are what the user
needs to act on first), anything you could not verify and why (no access, missing login, unreadable screenshot), and
the recommended first task. Offer to start executing **one task at a time** — but do not start without the user's go.

## Doc replies ("checks") — always this format

Whenever the user asks for the check/reply messages to paste in the doc (during planning or after execution), output
them like this, every time:

1. **Order = the doc's order, never the plan's.** The plan is grouped by area, so re-read the doc's HTML export
   (Step 1) for the in-scope range just before writing the replies. If the doc can't be read (e.g. Google asks to
   sign in), say so and ask the user to sign in; never reconstruct the order from the plan.
2. **Skip what is already pasted.** If a reply already sits under a comment in the doc, leave it out, and say in one
   line which ones are already there.
3. **One numbered item per comment, in this shape** (intro and notes in the user's language; the reply text in the
   doc's language, usually English):

   ```
   N. «<the comment's first words, verbatim from the doc>…» (<where it goes, only when not obvious: e.g. "debajo de la captura «Undesigned»", "debajo de las cuatro preguntas">)
   ✅ <reply: what changed, where to find it, in plain user-facing words; no internal names, file names or task numbers>
   ```

   - Quote the comment's real opening words between «», ending in "…" when cut; never paraphrase or describe it.
   - The reply goes on the next line, with no label like "Respuesta:". Start with ✅ only when it is done and verified.
     A question, proposal or pending item has no ✅ and ends with the question for the client.
   - Several separate answers to one comment become a short bullet list under it.
   - "Covered in <section>" when another reply already answers it.
4. **Intro line**: one sentence saying where each reply goes (normally right below that comment's screenshot) and,
   when some are already pasted, from which point the list starts.
5. **Notes at the end, only if needed**: which items are not "done" (questions, pending decisions) and why; anything
   in the reply text the user must make true before pasting (e.g. an external setting only they can change); any
   reply already pasted in the doc that needs fixing (e.g. missing ✅).
6. **First person singular**: the replies speak as one person — "I", "I've", "my", "me" — never "we", "we've",
   "our", "us" (e.g. "I've checked Backpack…", "My suggestion: …", "I'll let you know when it's live").
   Product wording such as "Merchsmith" or "your account" is fine.
7. Don't promise what isn't done, and don't ask the client something the doc already answers (e.g. the rounding
   rule it states).

## Rules

- Read-only: apart from writing the plan and deleting the superseded plan files, no edits to source, no migrations, no DB writes, no settings saved, no commits/deploys. Temporary scripts
  for read-only queries go in the scratchpad and are deleted after use; never print secrets.
- Never mark something done because the code "should" work — say what was verified and how.
- Do not plan reference/design changes the doc does not request.
- Leave every page as you found it (remove overlays, close dialogs without saving, don't exit ghost/verification
  sessions the user is using).
- Ask the user whenever anything is unclear (Step 3b). Only trivial details may be assumed, and every assumption is
  written as `Supuesto:` in the task.
## When the plan is later executed (guidance to put at the top of the plan)

- One task at a time: implement → typecheck/tests → validate in the browser against the client's record → tick the box
  with what was verified → next task.
- Re-check `REOPENED` items in the deployed environment after deploy; clear persisted client caches when comparing.
- When an item touches shared UI, check every implementation listed in "Dónde".
- Batch the things that need the user (restarts, migrations, keys, settings) and ask once.
- Before ticking a task, put the client's screenshot next to a screenshot of the fixed screen and re-check every
  sub-ask; a task is `[x]` only when its `Cobertura` line is fully met. Ask the user if anything is still unclear.
