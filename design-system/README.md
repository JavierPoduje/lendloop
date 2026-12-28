# LendLoop design system

LendLoop is a tool library for one street: neighbours lend the drill they use twice a year and borrow the ladder they need once. The interface should feel like a well-kept shed: warm, quiet, everything in its place. It shows the tool, the person, the dates and what to do next, and nothing else.

This folder is the design system's source of truth. Components come later and build on these tokens.

## What's here

| File | What it is |
| --- | --- |
| `tokens.json` | Every token, with a usage note: colour, type, spacing, corners, shadows, sizes. Edit this one. |
| `tokens.css` | A Tailwind 4 `@theme`, generated from `tokens.json`. Never edit it by hand. |
| `build-tokens.ts` | The generator. Run `npm run tokens` after changing `tokens.json`. |
| `tokens.test.ts` | Checks that `tokens.css` is in sync, every token has a usage note, spacing matches Tailwind's scale, and every text and ground pair passes WCAG contrast. Runs with `npm test`. |

## Using the tokens

Import the theme after Tailwind in `app/globals.css`:

```css
@import "tailwindcss";
@import "../design-system/tokens.css";
```

Then use the token names as Tailwind classes:

| Token family | Classes |
| --- | --- |
| Colour | `bg-canvas`, `bg-surface`, `text-ink`, `text-ink-muted`, `border-line`, `border-line-control`, `bg-moss`, `text-on-moss`, `bg-honey-tint`, `text-honey-ink`, `ring-focus`, … |
| Type styles | `text-display`, `text-title`, `text-heading` (with `font-display`); `text-lead`, `text-item`, `text-body`, `text-control`, `text-meta` (with `font-text`). Each sets size, line height, weight and tracking. |
| Corners | `rounded-sm` (8px), `rounded-md` (12px), `rounded-lg` (18px), `rounded-pill` |
| Depth | `shadow-rest`, `shadow-lift` |
| Sizes | `max-w-page` (960px), `h-control` (40px), `size-avatar` (32px) |
| Spacing | Tailwind's own scale: `space-4` is `p-4`, `gap-4`, `mt-4` (16px). The tokens match it exactly, and a test keeps it that way. |

Things to know when wiring it in:

- Importing the theme replaces Tailwind's `rounded-sm`, `rounded-md` and `rounded-lg` sizes. Existing screens get softer corners. That's intended.
- Load the fonts with `next/font/google` (Bricolage Grotesque and Figtree) in place of Geist. Point `--font-display` and `--font-text` at the variables `next/font` creates, so the self-hosted files are used.

## Brand book

### Principles

1. **One thing to do per row.** Every card or row leads to at most one primary action (Approve, Mark returned, Send request). Everything else is secondary, quiet or danger.
2. **People before records.** Show a first name and an avatar wherever a loan involves someone. Write "Bruno wants to borrow it", not "requested by Bruno".
3. **Words carry meaning, colour repeats it.** Every status is a word in a badge. Colour only echoes the word, so the page reads in greyscale and for colour-blind neighbours.
4. **Warm, not sweet.** Oat paper, moss ink, a dot of honey. No gradients, no emoji, no exclamation marks, no illustrations.

### Voice

- Speak as a friendly neighbour: plain, short, second person. "What your neighbours are happy to lend."
- Sentence case everywhere: buttons, headings, labels. The one exception is **Trusted Lender**, which is a feature name.
- Buttons start with a verb: "Ask to borrow", "Send request", "Mark returned", "Add a tool".
- Errors say what happened in the user's terms. Convex rule errors are already written for people (`errorMessage` in `lib/ui.ts`). Anything else is "Something went wrong. Try again."
- An empty state says what will appear and gives the one next step: "No requests yet. When a neighbour asks to borrow one of your tools, it shows up here."

### Dates

- Write dates as `Mon 4 Jan`. Add the year only when the date is more than six months from today.
- Write a range as `Mon 4 Jan → Fri 8 Jan · 5 days`. The arrow is the `arrow` icon, with a visually hidden "to" for screen readers. Count the days inclusively.
- In a badge, drop the weekday: `On loan until 8 Jan`, `Overdue since 26 Dec`.
- Write activity times relatively: `35 min ago`, `2 h ago`, `9 days ago`.
- Never show ISO dates (`2027-01-04`) to people. They stay in data and in `<time dateTime>`.

### Colour

- The page is `canvas`. Cards and sheets are `surface` with a `line` border and `shadow-rest`.
- Text is `ink`. Meta, labels and helper text are `ink-muted`. Both pass 4.5:1 on `canvas`, `surface` and `surface-sunken`.
- `moss` is the only action colour: primary buttons, the focus ring and the switch when it is on. Use one primary button per row, card or form.
- `honey` is a fill-only accent: the wordmark's dot, the cover. Never use it for text, and never as the only signal of a state.
- Statuses: Requested and On loan are honey tints (waiting). Approved and Available are moss tints (good to go). Overdue is brick (needs attention). Returned is dusk (settled). Declined and Cancelled are stone (closed). Text on each tint uses its `-ink` token.
- Destructive actions (Delete, Remove) are `brick` text buttons that fill `brick-tint` on hover. They are never solid red.

### Type

- Headings use **Bricolage Grotesque** (`display`, `title`, `heading`). Its slightly hand-made shapes give the warmth. Use it for headings, the wordmark and avatar initials only.
- Everything else uses **Figtree** (`lead`, `item`, `body`, `control`, `meta`), set in tabular figures so dates line up.
- Each page gets one `title`. Only the signed-out home page uses `display`.
- Load both from Google Fonts. In the app, use `next/font/google` and replace Geist.

### Space, shape, depth

- Use the 4px steps: `space-1` to `space-12`. Rows and cards use `space-5` padding, grids `space-4` gaps, and sections `space-8` between them.
- The content column is at most `page-width` (960px), nav included.
- Corners: `radius-lg` for cards and sheets, `radius-md` for buttons, `radius-sm` for inputs and small buttons. `radius-pill` is for status only: badges, avatars, nav pills, switches. A pill never means "click me".
- Depth: `shadow-rest` on every card and sheet, and `shadow-lift` only on a hovered tool card or an open form. Nothing floats higher.
- Lists of loans, listings and members are one `sheet` with hairline rows, never a stack of separate cards. Only the tool grid uses cards.

### States

- **Focus:** a solid 2px `focus` ring with a 2px offset (1px on inputs), on every interactive element. It is at least 6.8:1 on `canvas` and `surface`.
- **Pending:** the button that started a request is disabled at 55% opacity, along with its siblings in the same row. Don't use spinners.
- **Loading:** `Skeleton` blocks in the shape of what is coming, `aria-busy` on the list.
- **Errors:** an inline `Notice` (`role="status"`) under the control that failed, in the row it belongs to. Don't use toasts.
- **Confirming:** Delete and Remove keep the native `window.confirm`.

### Motion

- Use colour and shadow transitions of 120–160ms, `ease`. The skeleton breathes on a 1.6s cycle.
- Under `prefers-reduced-motion: reduce`, nothing moves.

### Iconography

There are six inline SVG glyphs on a 16px grid with a 1.75 stroke, drawn in `currentColor`: `arrow` (date ranges), `seal` (Trusted Lender), `alert` (errors), `check` (success), `plus` (Add a tool) and `chevron` (disclosures). There is no icon library. Add a glyph only when a word alone is unclear.
