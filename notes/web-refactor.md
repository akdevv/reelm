# apps/web — reorganisation plan

Behaviour-preserving. Nothing here changes what the app does; it changes where the code
lives, what it is called, and how much of it there is.

Companion to [notes.md](./notes.md).

---

## 1. What's actually wrong

Findings from reading every file under `apps/web/src`.

### Duplication

| # | What | Where |
|---|---|---|
| 1 | `runtime()` / `formatRuntime()` — identical bodies | `archive/item-facts.ts`, `media-grid/card.tsx` |
| 2 | `useDismiss()` / `useDismissibleDetails()` — identical | `ui/menu.tsx`, `toolbar/filters.tsx` |
| 3 | `MENU_ITEM` — near-identical class strings | `ui/menu.tsx`, `toolbar/filters.tsx` |
| 4 | `PANEL` (popover surface) — identical bar `p-1.5` | `ui/menu.tsx`, `toolbar/filters.tsx` |
| 5 | `PANEL` (card surface) — *same name, unrelated thing* | `film/film-section.tsx` |
| 6 | `initials()` | `archive/poster.tsx`, `film/film-cast.tsx` |
| 7 | Dot-separated facts row, hand-rolled 4× | `film-hero`, `quick-add`, `spotlight`, `home` |
| 8 | Mono caption (`10px / 0.11em / uppercase`), 6 spellings | `take-fields`, `seasons`, `film-facts`, `film-crew`, `filters`, `stats/hero` |
| 9 | Chip, 4 spellings | `film-take` (`Chip`), `film-overview` (keyword), `media-grid/row` (tag), `film-section` (`CHIP_BUTTON`) |
| 10 | Dialog body: wash + poster header + Status/Verdict/Score/Tags + Cancel/Save footer | `film/take-dialog.tsx`, `toolbar/quick-add.tsx` — ~70% the same file |
| 11 | Section heading (title + icon + right slot) | `film/film-section.tsx`, `stats/block.tsx` |
| 12 | `<kbd>` keycap, 3 stylings | `toolbar/index`, `toolbar/search`, `add-title-dialog`, `archive/empty-state` |
| 13 | One-off `Spinner` while `common/loader.tsx` exists | `add-title-dialog.tsx` |
| 14 | Ad-hoc bone grids that ignore `Bone` | `pages/archive`, `pages/stats`, `pages/home`, `add-title-dialog` |
| 15 | `film.tsx` ≈ `show.tsx`, ~92% identical incl. two `PageSkeleton`s | `pages/` |

### Names that lie

- `components/film/` — `FilmHero`, `FilmTake`, `FilmCast`, `FilmCrew`, `FilmFacts` all render
  shows too. `Seasons` in that folder is show-only. `FilmSection` and `skeletons` are
  app-wide — home and stats import them.
- `components/archive/` — `item-path.ts`, `item-facts.ts`, `use-item-draft.ts`, `poster.tsx`
  are used from home, stats and the title pages. Not archive code.
- `common/take-fields.tsx` — form controls + a decorative poster wash + two dialog class
  constants in one 230-line file.

### Files doing too much

| File | Lines | Doing |
|---|---|---|
| `film/seasons.tsx` | 499 | section + progress strip + season row + episode row + still + optimistic write state |
| `toolbar/filters.tsx` | 480 | status tabs + field controls + native select + mobile sheet + view switch + **import/export menu** |
| `pages/stats.tsx` | 343 | route + 180-line `Report` + 40-line skeleton |
| `toolbar/add-title-dialog.tsx` | 289 | dialog + search + result list + skeleton + spinner + create/season-marking write |

### Structural

- Deep imports and barrel imports mixed freely — `@/components/film` next to
  `@/components/film/skeletons` in the same file.
- `navbar`, `logo`, `theme-toggle` loose at `components/` root.
- Spot art (Wilson, funnel, dish, totem) inlined in the components that show it:
  `empty-state.tsx` is 123 lines of which ~100 is SVG.
- Dead: `itemFacts()` in `item-facts.ts` has no caller.

---

## 2. Target structure

```
src/
  pages/                     route entry: data + composition, no markup blocks
    home.tsx  archive.tsx  film.tsx  show.tsx  stats.tsx  not-found.tsx

  components/
    ui/                      generic, domain-free. Our shadcn.
      button  chip  dialog  input  kbd  label  menu  panel  popover
      section  select  skeleton  spinner  tabs  tag-input  tile

    layout/                  navbar  logo  theme-toggle

    common/                  app-wide but domain-aware
      poster  poster-wash  fact-row  state-shell  confirm-dialog  loader
      illustrations/         wilson  funnel  lost-signal  totem

    take/                    "what you made of it" — shared by title page + add flow
      take-form  status-tiles  verdict  score

    title/                   the film/show page (was components/film/)
      title-page  hero  synopsis  my-take  take-dialog  cast  crew  details
      skeleton
      seasons/               index  progress-strip  season-row  episode-row
                             use-watch-marks

    archive/
      toolbar/               index  search  filter-bar  filter-fields  data-menu
                             view-switch  query
      add-title/             dialog  search-results  new-take
      media-grid/            index  card  row  footer
      states/                empty  no-matches  error

    home/                    greeting  carry-on  poster-rail  scroll-rail
                             spotlight  totals-rail
    stats/                   report  scope-tabs  hero  split-bar  rail  block
                             bars  spread  rank  skeleton  format

  lib/                       no JSX lives here
    api  use-api  tmdb  paths  item  use-item-draft  use-archive-items
```

### Dependency direction

`pages → feature folders → common → ui → lib`

`ui/` imports nothing from `components/` and nothing from `lib/api`. Enforced by review,
not tooling.

### Naming rules

- Files kebab-case, named for **what the UI calls the thing**: the section headed "My take"
  is `my-take.tsx`, not `film-take.tsx`.
- `title` is the domain word for a film-or-show — it already is, in `titlePath()`,
  "Add title", `ItemDetail`. Nothing keeps a `Film` prefix unless it is film-only.
- One default export per component file, named after the file.
- Every folder gets an `index.ts`; **imports use the barrel, never a deep path**. That rule
  is the one currently broken everywhere.

---

## 3. The `ui/` layer

Each entry is justified by a duplication above, not by "a design system should have one".

| Module | Exports | Replaces |
|---|---|---|
| `button` | `Button` | — (unchanged) |
| `dialog` | `Dialog`, `DialogHeader`, `DialogFooter`, `DialogClose` | close-chip constants + hand-built header/footer rows in 3 dialogs |
| `tabs` | `Tabs`, `Tab` | — (unchanged) |
| `popover` | `Popover`, `usePopover` | `useDismiss` + `useDismissibleDetails` + both `PANEL`s (#2, #4) |
| `menu` | `Menu`, `MenuItem`, `MenuLabel`, `MenuRule` | both `MENU_ITEM`/`MENU_DANGER`/`MENU_LABEL` sets (#3) |
| `chip` | `Chip` (`tone: accent \| muted`), `ChipButton` | the 4 chip spellings (#9) |
| `tile` | `Tile` | `TILE`/`TILE_ON`/`TILE_OFF` inside `take-fields` |
| `label` | `FieldLabel` | the 6 mono captions (#8) |
| `section` | `Section`, `SectionHeading` | `FilmSection` + `stats/Block` heading (#11) |
| `panel` | `PANEL` card surface, renamed | resolves the `PANEL` name collision (#5) |
| `skeleton` | `Skeleton` (was `Bone`), `SkeletonText` | ad-hoc bone grids (#14) |
| `spinner` | `Spinner` | the one-off in `add-title-dialog` (#13) |
| `kbd` | `Kbd` | 3 keycap stylings (#12) |
| `select` | `Select` | private `Select` inside `filters.tsx` |
| `input` | `Input` | search field styling |
| `tag-input` | `TagInput` | move only — it is generic, and lives under `film/` today |

Feature-specific skeletons (`CastSkeleton`, `FactsSkeleton`, …) are **not** promoted; they
move into the feature they draw and are built from `ui/skeleton`.

---

## 4. Page-by-page

| Page | Now | After | What moves out |
|---|---|---|---|
| `home.tsx` | 240 | ~85 | `greeting.tsx` (header + bare-archive branch), `totals-rail.tsx` (rail + its skeleton), `SECTION_LINK` → `ui/section` |
| `archive.tsx` | 120 | ~75 | grid skeleton → `media-grid/skeleton` |
| `film.tsx` | 192 | ~12 | everything → `title/title-page.tsx` |
| `show.tsx` | 203 | ~12 | ditto — one `TitlePage` with `kind`, one `PageSkeleton` |
| `stats.tsx` | 343 | ~60 | `stats/report.tsx`, `stats/scope-tabs.tsx`, `stats/skeleton.tsx` |
| `not-found.tsx` | 137 | ~30 | `common/illustrations/totem.tsx` |

A page keeps: route params, data hooks, local UI state, and the branch between
loading / error / empty / content. It keeps no layout blocks longer than a wrapper.

---

## 5. Steps — all done

Each verified with `pnpm build && pnpm test` before the next.

1. **Dead code** — five unreachable `archive/*` files, `ScoreSlider`, dead barrel re-exports.
2. **Moves** — `lib/` took `paths`, `item`, `use-item-draft`, `use-archive-items`, `initials`;
   `layout/` took navbar/logo/theme-toggle; `common/` took `poster`. Deleted `itemFacts()`.
3. **`ui/`** — built per §3, each duplicate deleted as its replacement landed.
4. **`take/`** — `TakeForm` extracted; both dialogs dropped to composition.
5. **`title/`** — renamed from `film/`, prefixes dropped, `seasons/` split five ways,
   `film.tsx` + `show.tsx` collapsed into `TitlePage`.
6. **`archive/`** — `filters.tsx` split four ways, `add-title/` split three, states and their
   art separated.
7. **`home/` + `stats/`** — pages slimmed, `hero.tsx` split three ways, barrels written,
   `runtime()` and `initials()` deduped.

## 6. Where this deviated from the plan

Three entries in §3 did not survive contact.

- **`ui/input.tsx` — not built.** The three things called inputs share almost nothing: the
  toolbar's search is a bordered standalone field, the add dialog's is bare inside a header
  rule, and the tag field is a box that happens to contain an input. One shared component
  would have been a prop bag, so `Input` was skipped. If a fourth field appears, revisit.
- **`Kbd` unified 2 of 4 keycaps.** `search` and `add-title/dialog` use it. The toolbar's
  ⌘K lives inside a filled accent button in `font-ui` at 12px, and the empty state's is
  bare inline text with no cap at all — neither is the same object.
- **`Chip` unified 2 of 4.** `my-take` and `synopsis` use it. The archive row's tag sits on
  `bg-canvas` because its row hover is `bg-surface`, and the tag input's chip has a delete
  button inside it. Different grounds, different affordances; left alone.

One thing the plan missed and the work found: `lib/tmdb.ts` exported `TmdbFilm` **and**
`TmdbShow` as two names for one interface. Now `TmdbTitle`, once.

## 7. Result

| | before | after |
|---|---|---|
| lines under `src/` | 8,645 | 7,983 |
| `film.tsx` + `show.tsx` | 395 | 10 |
| `stats.tsx` | 343 | 89 |
| `home.tsx` | 240 | 158 |
| `archive.tsx` | 120 | 103 |
| `not-found.tsx` | 137 | 34 |
| largest file | 499 | 269 |
| CSS bundle | 108.3 kB | 101.4 kB |

Lint is back to its two pre-existing `set-state-in-effect` errors — no new ones. 6 tests pass.
