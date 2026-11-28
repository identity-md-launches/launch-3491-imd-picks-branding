# IMD PICKS design system

A premium sports-intelligence brand: dark, calm and spacious, with emerald as the single accent and
real sports photography under dark gradients. Tokens are defined once in `src/styles.css` (`:root`)
and used everywhere; this file documents the implemented source.

## Colour tokens

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#070b0a` | Page background, hero and band base |
| `--bg-2` | `#0a110f` | Footer |
| `--surface` | `#0e1714` | Cards, panels, event rows, dialogs |
| `--surface-2` | `#13201c` | Nested rows, notes, metric tiles |
| `--surface-3` | `#192a24` | Active nav pill, badges, bar tracks |
| `--line` / `--line-strong` | `#20332c` / `#2c473d` | 1px borders; chips, inputs, ghost buttons |
| `--text` | `#ecf2ef` | Primary text |
| `--muted` | `#9db0a8` | Secondary text (at least 4.5:1 on every surface, measured by the probe) |
| `--accent` | `#34d399` | Emerald: primary buttons, Swarm share, active chip border |
| `--accent-hover` | `#4ee0a8` | Primary button hover |
| `--accent-ink` | `#03140d` | Text on emerald |
| `--accent-text` | `#6ee7b7` | Emerald text, links, headline second sentence, focus ring |
| `--accent-wash` | `rgba(52,211,153,.12)` | Active chip fill, step numerals, callouts |
| `--dev` | `#d9cfb4` | Sand: developer share |
| `--burn` | `#e3a35c` | Copper: burned share |
| `--ok` / `--warn` / `--bad` | `#6ee7b7` / `#e9c46a` / `#f28b82` | Status badges and note edges |

Dark only (`color-scheme: dark`, `theme-color #070B0A`). No neon glows, no gradient text, no shadows:
surfaces separate by tone and a 1px line.

## Typography

- Families: **Inter Tight** (display: h1 to h3, brand, big numbers) and **Inter** (text), both
  latin variable woff2 bundled in `src/fonts/` (OFL), `font-display: swap`, with system fallbacks.
- Weights: 400 (text), 600 (headings, buttons, labels), 700 (h1, brand, `b`).
- Scale, six sizes: `--t-xs` 13px (meta, fine print, badges), `--t-sm` 15px (UI, buttons, chips),
  `--t-md` 17px (body, h3), `--t-lg` 22px (h2, amounts), `--t-xl` 30px (page h1, band heading),
  `--t-hero` `clamp(36px, 5.2vw, 68px)` (home headline only).
- Line height 1.55 body, 1.15 headings, 1.02 hero. Tracking: hero −0.035em, h1 −0.02em, h2 −0.01em,
  brand +0.01em; no tracked capitals and no eyebrow labels. `text-wrap: balance` on headings,
  `pretty` on paragraphs. Amounts use tabular numerals.
- The hero headline is the brief's words in sentence case: "You select the games." in text colour,
  "The Swarm does the thinking." in `--accent-text`.

## Space, radius, motion

- Spacing scale (4px base): 4, 8, 12, 16, 24, 32, 48, 72, 112 (`--s1` to `--s9`).
- Radii: 10 (`--r-sm`), 16 (`--r`), 24 (`--r-lg`), pill.
- Content width 1200px; gutter `clamp(16px, 4vw, 32px)`.
- Easing `cubic-bezier(.22,1,.36,1)`. Hero copy rises in once (0.8s, staggered 80ms); the split bar
  segments grow once; dialogs fade and slide up 0.2 to 0.3s; rows lift 1px on hover; step photos
  zoom 4% on hover. Transitions name their properties (never `all`). The loading skeleton shimmers
  only while loading. Under `prefers-reduced-motion` every animation and transition is off and
  smooth scroll is disabled.

## Components

- **Header**: brand mark (favicon, emerald P with a copper dot) plus "IMD **PICKS**" at the left,
  route nav (Games, My picks, Ledger, Record, Play safe) as pills, Connect at the right. Sticky with
  a blur at 860px and up; below that it is static, with the nav on a second, sideways-scrolling row.
- **Hero**: a dark basketball photo (`img/hero-800.webp` on phones, `hero-1600.webp` from 760px)
  at 62 to 78% width behind two dark gradients. It holds the headline, one plain line, the mobile
  mini split bar, "Choose a game" (primary, jumps to `#games`) and, on desktop, "See where IMD
  goes". On desktop a frosted **split card** sits beside it: the 50/25/25 bar, the legend and the
  live total burned.
- **Split bar**: three flex segments (emerald 2 : sand 1 : copper 1) with 3px gaps, `role="img"`
  with a full text label.
- **Games**: an h2, a sport chip row (`aria-pressed`, counts), a pill search field, then event rows
  grouped by day. Each row is one button: league and time, both competitors with logos (ellipsis on
  long names), the line, and an "Analyze · 1 IMD" pill that fills emerald on hover. Loading shows
  four skeleton rows; an empty result explains the window; an ESPN failure shows Try again.
- **How it works**: three cards, each with a photo (soccer, hockey, tennis, 3:2, desaturated) and a
  numbered heading.
- **Band**: a full-bleed stadium photo at 40% brightness with a left gradient, the heading "One
  price. A public ledger.", one line and "Open the ledger".
- **Ledger page**: a panel with the split bar and three recipients (amount, share, purpose and
  Etherscan link), three stat tiles (total burned, sink balance, analyses bought), recent
  distributions (tx link, Swarm, developer and burned amounts), and the steps to verify it yourself.
- **Buy dialog**: a bottom sheet on phones and a centred dialog from 640px. Game facts, then what
  you get, the price split, refunds, gas with a live ETH estimate and timing; an age checkbox; a
  status note; a two-step action (approve 1 IMD, then pay).
- **Connect sheet**: wallet rows (EIP-6963 names and icons, "Open in" rows on phones, Coinbase).
- **My picks**: pick cards with a status badge, the payment transaction link, the recommendation,
  metric tiles, probability bars, factors and the full reasoning in `<details>`, plus the read-only
  "Saved from the earlier site" list.
- **Track record / Play safe**: panels with metric tiles, helplines, a daily limit select and
  self-exclusion.
- **Buttons**: primary (emerald on ink), ghost (outlined), sizes 36, 44 and 52px tall, pill radius;
  `:focus-visible` is a 2px emerald-text outline offset by 3px.

## Imagery

Unsplash photos (Unsplash License) served locally from `public/img/` as WebP: `hero-800` and
`hero-1600` (basketball net, dark arena), `soccer`, `hockey`, `tennis` (how-it-works) and `stadium`
(band). All are shown with `filter: saturate(.7 to .8) brightness(.4 to .8)` under gradients, so
they read as atmosphere and never fight the text. The share card `public/og.jpg` (1200×630) was
rendered from the same hero photo, the brand and the headline.

## Responsive behaviour

- **320 to 759px**: single column. Compact hero (48px top padding, 36px headline, mini split bar
  instead of the split card, one CTA). The games list starts on the first screen at 390×844. Chips
  and nav scroll sideways, bleeding to the screen edge. Event rows stack meta, teams and the analyze
  pill. How-it-works cards stack. Dialogs are bottom sheets.
- **640px+**: dialogs centre.
- **760px+**: how-it-works and ledger recipients and stats go to three columns; distribution rows
  use four columns; the hero uses the large photo.
- **860px+**: sticky blurred header on one row; the hero is two columns (copy and split card) with
  112px top padding; chips wrap; filters sit beside the search; event rows become one line (220px
  meta, two team columns, side).
- Verified with no horizontal overflow at 320, 390 and 1440 on every route (Playwright, Chromium).
