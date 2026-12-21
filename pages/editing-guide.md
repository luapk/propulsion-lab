# Editing guide

## Where things live

- Every article is a Markdown file in `pages/`. The file name is the page address: `pages/gorlin.md` is `#/gorlin`.
- Images go in `img/`, linked from pages as `../img/name.jpg`.
- The sidebar is `pages/_sidebar.md`. Add a new page there to list it.
- `index.html` renders the pages Wikipedia-style. GitHub also shows the Markdown directly, so links work in both places.

## Sources

Every fact carries a source tag, linked to [Sources](sources.md):

- **A** = Anwot, the creator. Canon.
- **P** = Paul. Canon where he is shaping the story with Anwot.
- **G** = the PROPULSION LAB build. The game's interpretation, not canon until adopted.

Write a tag as `<sup>[A9](sources.md#a9)</sup>`. Add new sources to the bottom of their list.

## House rules

1. **Record, don't invent.** If something is not stated, it goes in [Open questions](open-questions.md), not in an article. Mark proposals as proposals.
2. Paraphrase messages; quote only a short line when the wording matters.
3. When canon and the game disagree, say so on the page and add it to Open questions.
4. UK English. No em dashes.
5. Name pages after the subject in lower case with hyphens: `gothic-rob.md`.

## Infoboxes

Put `<!-- infobox -->` on the line above a two-column table and the wiki floats it to the right as an infobox.
