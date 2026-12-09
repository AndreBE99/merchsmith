---
name: reference-parity-audit
description: Element-by-element comparison of one section of the real app against the design reference ("Merchsmith Platform Design/"), covering computed styles, behaviour and every status, producing a numbered diff list before any code changes. Trigger - /reference-parity-audit <section> [reference page], e.g. "/reference-parity-audit tab Proof", or when the user asks to "matchea / iguala / corrige a detalle" a section to the reference.
---

Goal: catch every visible and behavioural difference on the first pass, so the user never has to point out a missed detail. Reply in the user's language.

## 1. Set up both tabs
- Reference: if no tab is on `localhost:8642`, run the `open-reference-in-browser` skill for the page (default `Merchsmith Project - Autumn Giveaways.html`).
- Real app: the user's `localhost:3000` tab (usually `seed`). Do not navigate it away from the page the user is on unless needed. The project page is slow, so poll up to 30s for the section to appear.
- Find the same section in both. Prefer the element the user selected (`<launch-selected-element>`); otherwise use reference class names from `product-modal.js` / `product-modal.css` and text matches in the real app.

## 2. Cover every status
Before calling anything "not in the reference", open a reference example in each status the section supports. In the Project page, list the states with:
```js
window.ordered.map(p => [p.name, p.design.visual?.st, p.design.proof?.st])
```
Then click that product's row chip (e.g. "Visual · Submit"). Read the render logic in `product-modal.js` (grep the class names) to learn which elements appear only in certain states or roles (`role==='cust'`), and list them.

## 3. Dump styles in both tabs
Run the same script in each tab with `javascript_tool`, rooted at the section element (`ROOT`):
```js
const root = ROOT, o = root.getBoundingClientRect();
const P = ['backgroundColor','border','borderRadius','padding','fontSize','fontWeight','lineHeight','color',
  'letterSpacing','textTransform','textDecorationLine','boxShadow','resize','cursor','gap','justifyContent','alignItems','flexDirection'];
[root, ...root.querySelectorAll('*')]
  .filter(e => e.getBoundingClientRect().width > 0 && !['path','use','circle','rect','line'].includes(e.tagName))
  .map(e => { const c = getComputedStyle(e), r = e.getBoundingClientRect();
    const own = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(' ').slice(0, 30);
    return [e.tagName, (typeof e.className === 'string' ? e.className.replace(/MuiBox-root|css-\w+|Mui\w+-root|-Mui\w+-root/g,'').trim() : ''),
      `${Math.round(r.width)}x${Math.round(r.height)}@${Math.round(r.left-o.left)},${Math.round(r.top-o.top)}`,
      ...P.map(k => c[k]), own].join(' | '); }).join('\n')
```
If the output is too large, split it by sub-block.

## 4. Diff
Match elements by text or role and position, then compare:
- **Geometry:** size, offsets relative to the section, gaps between siblings (often a hidden margin or line-height), alignment (left or right, above or below).
- **Type:** font size, weight, line-height, colour, uppercase, letter-spacing, underline.
- **Boxes:** background, border (width, style: dashed/solid, colour), radius, padding, shadow.
- **Behaviour:** `resize` (MUI multiline with `minRows` autosizes and cannot be resized; use `rows`), cursor, hover and focus styles, transitions, open/closed state (details, chevrons rotate), sticky and scroll behaviour.
- **Content:** icons (present? which side of the text?), wording, empty states, element order, which buttons show in which status, and where actions live (tab row vs footer).

Theme colours differ on purpose: the reference accent is pink, the real app uses `primary.*`. Map them rather than hard-coding.

## 5. Report, then fix
- Give a numbered list of differences, grouped by sub-block, each with ref → real values. Mark the ones that are data or business rules (missing data, role or status rules) and leave those unless the user asks.
- Fix all the design differences in one pass. Preserve `data-testid`s and behaviour. Update tests whose wording changed.
- Run `pnpm typecheck` and the related Vitest folder, then re-run step 3 on the real app and confirm the numbers match. Take a screenshot as proof.
- Leave the browser where the user had it, and do not commit.
