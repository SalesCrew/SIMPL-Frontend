# Changelog entries („Was ist neu“)

Every finished SIMPL to-do adds one entry to SIMPL's changelog. The finished card then shows a megaphone left of its avatar that opens exactly that entry; the megaphone in the topbar (left of the profile) opens all entries. Claude writes them with the local `simpl-changelog` skill. Every finished card gets an entry, whatever product or customer it belongs to, and every SIMPL user sees every entry. This repository is **public**, so entries may name products and customers but never contain passwords, keys, tokens, access links, e-mail addresses, phone numbers or production screenshots.

## Files

| What | Where |
| --- | --- |
| Entry | `src/features/changelog/entries/<YYYY-MM-DD>-<slug>.json` (file name = id; date = `publishedAt` date) |
| Screenshots | `public/changelog/<id>/step-<n>.jpg` (written by the script) |
| Screenshot spec | `scripts/changelog-shots/<id>.json` (kept so images can be re-shot after UI tweaks) |

`tests/changelog-entries.test.mjs` checks every entry against this document; `npm test` fails on a malformed entry or a missing/unused image.

## Entry schema

```jsonc
{
  "publishedAt": "2026-12-07T13:10:00+01:00", // ISO 8601 with offset, Europe/Vienna
  "audience": "everyone",                    // or "admin" for admin-only features
  "kind": "fix",                             // "feature" | "improvement" | "fix"
  "area": "E-Mail",                          // optional short area: Taskboard, Karten, E-Mail, Mac-App, Widget, Profil, Docs, Team …
  "title": "…",                              // ≤ 80 chars, what is different for the user
  "summary": "…",                            // ≤ 280 chars, 1–2 sentences
  "cardId": "uuid",                          // required: the finished SIMPL card (puts the megaphone on it); null if no card
  "steps": [ /* visual changes */ ],
  "sections": [ /* text */ ]
}
```

An entry needs `steps` (screenshots with an instruction, shown as a wizard) or `sections` (text), or both (sections then appear under the explanations).

- **Visible change** (UI, a flow, anything the user clicks or sees differently): `steps` with screenshots are required.
- **Invisible change** (logic, a formula, backend, e-mails): `sections` only.

```jsonc
// step — written by scripts/changelog-shot.mjs
{
  "image": "/changelog/<id>/step-1.jpg",     // markings (circle/box + number) are drawn INTO the image
  "width": 1440, "height": 900,              // CSS px of the capture; only the ratio matters
  "alt": "…", "title": "…", "text": "…",    // title + text are shown under the image ("\n\n" = new paragraph)
  "annotations": [                           // shown beside the image, in the order of the drawn numbers
    { "label": "Schnellauswahl",             // 1–3 words
      "text": "Heute, Morgen oder Ende der Woche mit einem Klick." }
  ],
  "focus": { "x": 0.31, "y": 0.42, "w": 0.18, "h": 0.06 } // area of all markings (fractions); crops the list thumbnail
}

// section
{ "title": "Was sich ändert", "items": ["…", "…"] }
{ "title": "Was los war", "text": "…" }
{ "title": "Für dich", "tone": "tip", "text": "…" }   // tone: "default" | "tip" | "note"
```

## Screenshot spec

Screenshots only come from a **local app with test data**, never production. For SIMPL that is the local demo (`npm run dev -- --port 5181` without Supabase env); the script refuses SIMPL pages without the „Lokale Demo“ status. For a card about another product, run that product's dev server locally with its seed or demo data and add `"app": "<product>"`, `"baseUrl": "http://127.0.0.1:<port>"` and `"expect": "<text on its start page>"` to the spec (`"startPath"` names another local page to check when the product's `/` needs a real login or backend); storage is then kept between shots unless `"resetStorage": true`. The script refuses every host that isn't localhost, captures 1440×900 at 2× as JPEG, **draws the markings into the image** (green circle or box, numbered badge, light spotlight) and writes `steps` into the entry. The app never draws markings itself, so always look at every generated image before committing:

```bash
node scripts/changelog-shot.mjs scripts/changelog-shots/<id>.json --write
```

```jsonc
{
  "id": "2026-11-26-urgent",
  "hide": [".card-undo-stack"],               // optional selectors hidden in every shot
  "shots": [
    {
      "title": "…", "text": "…", "alt": "…",
      "path": "/",                            // optional; each shot starts from a fresh demo …
      "continue": true,                       // … unless it continues the previous shot's page
      "actions": [                            // click | hover | fill:[sel,value] | press | waitFor | wait | scrollIntoView | upload:[sel,file]
        { "click": "role=heading[name=\"Dashboard – Mitbewerb\"] >> role=button" },
        { "waitFor": ".urgent-popover" }
      ],
      "annotations": [
        { "selector": ".urgent-quick-actions", "label": "…", "text": "…" },
        { "selector": ".urgent-tag-trigger", "shape": "circle", "pad": 6, "label": "…" },
        { "selectors": [".a", ".b"], "label": "…" },          // union of several elements
        { "rect": { "x": 100, "y": 80, "w": 300, "h": 120 }, "label": "…" }, // CSS px
        { "selector": ".summary-line", "marker": "top-right", "label": "…" } // number in another box corner (top-left default) when it would cover text
      ]
    }
  ]
}
```

`upload` sets a file on a file input; the file must be a synthetic test file in `scripts/changelog-shots/fixtures/` (never real customer data). Selectors are Playwright selectors (CSS, `role=…`, `>> nth=0`). Circles enclose the element's corners plus padding; use them only for small, roughly square controls (icons, buttons, badges) — a circle around a wide element becomes a flat ellipse that spills over its neighbours, so use a box there.

The demo's cards are fictional (ids `c1` … `c13`), so real `cardId`s never match there. To show a card megaphone in demo screenshots, link a demo card to the entry in `src/features/changelog/demo-links.ts` (demo only; the live app uses `cardId`).
