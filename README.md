# IMD PICKS

**You select the games. The Swarm does the thinking.**

IMD PICKS sells Swarm-researched sports analysis for the original IMD token on Ethereum mainnet.
Browse upcoming UFC, NHL, NFL, NBA, MLB, soccer (Premier League, LaLiga, Champions League, MLS) and
ATP/WTA tennis games for free. Pay exactly **1 IMD** and the real IMD Swarm researches that game and
returns a pick, win probabilities, expected value, reasoning and a risk rating. Domain:
`imd-picks.imd.site`.

This release upgrades the existing site rather than rebuilding it. It renames the brand from IMD EDGE
to IMD PICKS, introduces the new 50 / 25 / 25 payment split with a verified burn, adds a public
ledger, and gives the site a new premium visual design. Every earlier feature is kept: multi-sport
game selection, Swarm research jobs, predictions, wallet connections, customer reports, the track
record and the responsible-play tools.

## Payment distribution (fixed in the contract)

| Share | Amount | Goes to |
| --- | --- | --- |
| 50% | 0.50 IMD | IMD Intake v2 `0xa43e6F75ee006411F79Ac1C84120606C2330DE82`, which buys a real `job.open@job-1` Swarm execution |
| 25% | 0.25 IMD | Developer wallet `0x83027AD9d0D5374335086c539dADD1db983441B0` |
| 25% | 0.25 IMD | Burned: sent to `IMDBurnSink`, a contract that can never move it |

All three transfers happen inside the buyer's single `buy` transaction. Nobody distributes anything by
hand. Token: the original IMD, `0xD34a99Bc0f67aE1bbd63C660e6d0b0dd03E263B7` (`name()` "Identity.md",
`symbol()` IMD, 18 decimals). No new token is created.

**Why a burn sink, and how to verify it.** The IMD token is a LayerZero OFT. It has no public
`burn(uint256)` or `burnFrom` (its bytecode was checked for both selectors), and it reverts on a
transfer to address(0). An `eth_call` of `transfer(0x0, 1)` returns `ERC20InvalidReceiver`
(`0xec442f05`). So the contract burns by sending 0.25 IMD to `IMDBurnSink`. The IMD PICKS
constructor deploys that sink, and its source is `contract IMDBurnSink {}`: no functions, no
fallback, no owner. No code path can ever move a token out of it. Anyone can verify the burns
three ways:

- `totalBurned()` on IMD PICKS
- `sinkBalance()`, or IMD `balanceOf(burnSink)` on the token
- the `Burned(requestId, amount, totalBurned)` and `Distributed(requestId, swarm, developer, burned)`
  events, one of each per purchase

The site's **Ledger** page (`#/ledger`) reads all three live from Ethereum. It shows the total IMD
burned, links each recipient on Etherscan, and lists recent distributions with their transaction
links. Each pick in **My picks** links to the transaction that paid for it. Before the contract is
live, the page says so: it shows no sample rows and no estimated numbers.

## Status: what works and what is blocked

| Part | State |
| --- | --- |
| Website (static export in `dist/`) | Built and committed. Events load live from ESPN. |
| Contract `contracts/src/IMDPicks.sol` (50/25/25 + burn sink) | Written, 12 unit tests pass, mainnet-fork test passes against the real IMD token and Intake. **Not deployed.** |
| Swarm funding | Real: 0.5 IMD per purchase pays the IMD Intake v2 `job.open@job-1` (Intake price 0.5 IMD) |
| Payments on the live site | **Closed until the contract is deployed** and its address is written to `dist/deployment.json` |

**Blocker 1: mainnet deployment.** Deploying needs a funded Ethereum account. This build had none,
and it does not borrow one. The contract is deploy-ready but not deployed, so payments, the burn
counter and the ledger rows switch on once it is. The purchase panel says this instead of faking a
payment. To go live:

```sh
cd contracts
forge script script/Deploy.s.sol --rpc-url https://ethereum-rpc.publicnode.com --account <your-keystore> --broadcast
# then fund the refund reserve: approve the contract for N IMD and call fundReserve(N * 1e18)
```

Then write `{"chainId":1,"address":"0x…","deployBlock":<block>}` into `dist/deployment.json` (and
`public/deployment.json` for future builds). The site reads this file at runtime, so no rebuild is
needed.

**Blocker 2: the live host.** `imd-picks.imd.site` currently serves an older IMD EDGE build, not this
repository's earlier IMD Picks source. Publishing is done by the IMD plane from this commit's `dist/`;
this build does not publish.

**Existing customer data is preserved.** The old IMD EDGE build stored paid predictions in the
visitor's browser under `imd-edge:predictions:v1`. Because the new site is served from the same origin, it
reads that key (`src/lib/legacy.ts`) and lists those predictions in **My picks** under "Saved from
the earlier site", with their transaction and analysis links. It never rewrites or deletes the key.
The earlier IMD Picks keys (`imd-picks:limits`, `imd-picks:labels`, `imd-picks:wallet`) are
unchanged. Onchain purchases are read from the contract per wallet.

## How payment and analysis work

1. The visitor connects a wallet on Ethereum mainnet. Browser wallets appear by name via EIP-6963,
   phones get "Open in" links to the wallet's own browser, and Coinbase Smart Wallet is offered too.
   All of this sits behind one Connect control, with no relay and no project ID.
2. They pick a game. Browsing is free and needs no wallet.
3. They approve the contract for exactly 1 IMD, then call `buy(league, eventId, competitionId, label)`.
4. In that transaction the contract pulls 1 IMD, sends 0.25 IMD to the developer wallet, sends
   0.25 IMD to the burn sink, and pays 0.5 IMD to the IMD Intake for a `job.open` research job whose
   body it builds from a fixed template.
5. Swarm agents research statistics, injuries, form, the matchup, odds, weather and news, and write
   `artifacts/pick.json` and `artifacts/analysis.md`.
6. The Intake calls `onResult(requestId, resultHash, uri)`. My picks fetches `result.json`, checks its
   keccak-256 against the onchain hash, and shows the report to the wallet that paid.
7. `buy` reverts with `AlreadyPurchased` for a game the wallet already bought.

**Refunds.** If the Intake reports a failure, or no result arrives within 14 days, the buyer calls
`claimRefund` and gets the full 1 IMD from the refund reserve. `buy` only accepts a purchase while
the reserve covers every open purchase plus the new one. A refund never reverses a burn.

**Gas** (measured on the mainnet fork): approve about 46,000 gas, `buy` about 485,000 gas (it deploys
nothing; it carries the ~1.9 KB job body and three token transfers), `claimRefund` about 45,000,
`selfExclude` about 46,000.

**Security.** The contract has no owner, pause, upgrade or fee switch. Token, Intake, developer and
burn sink are immutable. The only privileged call is the developer's `withdrawSurplus`, which can
never touch the reserve that open purchases need. Callbacks are accepted only from the Intake, and
only for pending requests. A reentrancy guard covers every function that moves tokens. The label is
whitelisted to keep the job JSON intact. See `contracts/AUDIT.md`, which is a self-review and not an
independent audit.

**Responsible play.** Before paying, the buyer confirms their age and that no winnings are guaranteed. The
browser enforces a daily purchase limit, and onchain self-exclusion (`selfExclude`) is available.
Helplines are listed on the Play safe page.

## Install, preview, rebuild

```sh
npm ci                 # Node 20+ (built with Node 24); installs React, Vite, TypeScript, viem, @coinbase/wallet-sdk
npm run dev            # local dev server
npm run build          # tsc --noEmit, then vite build into dist/ (base ./, relative asset URLs)
npm run preview        # serve dist/ locally
npm run typecheck      # tsc --noEmit only
npm test               # logic tests (node --test with built-in TypeScript type stripping)
npm run test:live      # same, plus a live ESPN request
cd contracts && forge test                                   # contract unit tests (solc 0.8.30)
FORK_RPC=https://ethereum-rpc.publicnode.com forge test      # adds the mainnet-fork test
```

`dist/` is committed: the host serves it as is and does not rebuild. Routes are hash routes (`#/`,
`#/picks`, `#/ledger`, `#/record`, `#/safe`), so the site works at any gateway subpath.

## Layout

- `src/App.tsx`: header, hero, games, how-it-works, ledger band, routes, footer
- `src/components/`: `Events` (games, filters, search), `BuyPanel`, `Dashboard` (My picks and the
  migrated predictions), `Distribution` (split card and the Ledger page), `TrackRecord`, `PlaySafe`,
  `ConnectSheet`
- `src/lib/config.ts`: addresses, the split, Etherscan links, RPCs, gas, and the runtime `deployment.json` loader
- `src/lib/ledger.ts`: burn total, sink balance, `Distributed` and `Purchased` log reads
- `src/lib/legacy.ts`: read-only import of the earlier site's saved predictions
- `src/lib/wallet.ts`, `open-in.ts`, `wallet-icons.ts`: wallets; `espn.ts`, `leagues.ts`: schedules; `chain.ts`, `abi.ts`, `results.ts`: contract and results
- `src/styles.css`, `src/fonts/`: the design system (see `DESIGN.md`) and the Inter and Inter Tight latin variable fonts (OFL)
- `public/img/`: sports photography (Unsplash License), `public/og.jpg`: share card, `public/favicon.svg`
- `contracts/`: Foundry project (`src/IMDPicks.sol` with `IMDBurnSink`, `test/`, `script/Deploy.s.sol`, `AUDIT.md`)

## Validation record (this build, 2026-11-28)

| Check | Command | Result |
| --- | --- | --- |
| Typecheck | `npx tsc --noEmit` (also the first step of `npm run build`) | Passed, 0 errors |
| Production build | `npm run build` | Passed (Vite 7.3.8): index.html 1.9 kB, CSS 21 kB, JS 582 kB + 102 kB lazy Coinbase chunk, two woff2 fonts 93 kB; `dist/` 1.8 MB including 0.9 MB of photos |
| Logic tests | `LIVE=1 node --test --test-reporter=tap tests/*.test.ts` | 8 passed, 0 failed (live ESPN request included) |
| Contract unit tests | `cd contracts && forge test --offline` | 12 passed: exact 1 IMD split (0.50 Swarm, 0.25 developer, 0.25 sink, burn counter and sink balance), burns accumulate and survive refunds, sink cannot transfer and has no fallback, duplicate purchase, reserve coverage, delivery, Intake-only callbacks, failure refund, timeout refund, surplus-only withdrawal, self-exclusion, label/league validation, body size |
| Mainnet-fork test | `FORK_RPC=https://ethereum-rpc.publicnode.com forge test --match-contract Fork --gas-report` | Passed against the real IMD token and Intake v2 at the current head (block about 26,510,000): buyer −1 IMD, developer +0.25, sink +0.25, `totalBurned` 0.25, Intake treasury +0.5, request id returned. `buy` 484,430 gas |
| Burn mechanism facts | JSON-RPC `eth_getCode` and `eth_call` on mainnet | IMD bytecode has no `burn(uint256)` or `burnFrom` selector; `transfer(0x0, 1)` reverts `ERC20InvalidReceiver` |
| Design probe | `node .imd/reads/skills/design-critic/scripts/taste.mjs --out test/scratch/taste` (Playwright 1 with Chromium headless shell; missing system libraries were extracted locally from Ubuntu packages) | **16/16 passed** on the final build. Earlier runs failed `type-faces` (an unstyled `<b>` rendered at weight 900), `copy-budget` (67 words of prose at 390) and `eyebrows` (nav link and CTA within 40px above headings). All three are fixed. In the probe's Chromium, ESPN did not answer, so its screenshots show the "Try again" error state |
| Browser interactions | Playwright script against `dist/` served locally, ESPN answered from fixtures, mock EIP-6963 wallet (`test/scratch/interact.mjs`, not committed) | **70/70 passed**. No horizontal overflow and one h1 on all 5 routes at 320, 390 and 1440; no console errors. Headline text and IMD PICKS title; no "IMD EDGE" or "IMD Picks" text on any route. On the 390 first screen, the main action and the first game are visible. Sport chip filter, search and search empty state work. The buy dialog opens with the 50/25/25 text, keeps payments closed while no contract exists (pay disabled), focuses its close button and closes on Escape. Connect lists the EIP-6963 wallet and Coinbase; connecting shows the address, Disconnect works. The Ledger shows the recipients and Etherscan links and no fake rows. Migrated predictions show with tx links, and the stored key is untouched. The daily limit persists, nav works, and titles update per route. An ESPN failure shows Try again. Under reduced motion no animation runs |

Not performed: signing real transactions (no funded wallet, no deployed contract), WebKit/Safari
rendering, and real-device testing.

### Better Interface review (pinned guide)

Coverage: all six domains, applied while building, then reviewed. Rendered checks used the
Playwright screenshots and measurements above (Chromium only).

- **Accessibility.** The skip link is kept. Route changes move focus to `<main>` and set the
  document title (`src/App.tsx:47`). Dialogs focus their close button and close on Escape or a
  backdrop click; there is still no full focus trap (open, carried over). Decorative photos use
  `alt=""`, and the split bar is a `role="img"` with a full text label (`src/components/Distribution.tsx:22`).
  The loading skeleton sits inside `role="status"`. Sport chips use `aria-pressed`. Every animation
  stops under `prefers-reduced-motion` (`src/styles.css`, last block; verified with the probe and the
  reduced-motion test).
- **Layout.** Logical properties are used throughout. Below 860px the header is not sticky, so
  nothing floats over text, and the nav and chips scroll sideways with the next item visibly cut at
  the edge as a hint. At 390 the hero is compact, so the games list starts on the first screen.
  Fixed during review: the step photos rendered too tall because the `height` attribute overrode
  `aspect-ratio` (`.how-card img`, `height: auto`), and heading spacing was tightened against the
  eyebrow check.
- **Writing.** The hero pairs the brief's headline with one plain line. Buttons are verbs ("Choose a
  game", "Analyze · 1 IMD", "Open the ledger"). There are no em dashes or emoji. States say only what
  the app knows (not live yet, reading Ethereum, ESPN failed). The brief's headline has nine words,
  beyond the guide's six-word bar; the brief wins. It is set in sentence case rather than capitals
  because all-caps body type is harder to read and the brief asks for a "chill" tone; the words are
  exact.
- **Typography.** One scale of six sizes (13, 15, 17, 22, 30 px, and a fluid hero of 36 to 68 px).
  Two families (Inter Tight for display, Inter for text) and three weights (400, 600, 700). Tabular
  numerals for amounts. Measure is capped at 46 to 80ch.
- **Colors.** Dark-only theme (`color-scheme: dark`), declared deliberately. Emerald is the accent and
  the Swarm share, sand marks the developer share, copper marks burned. The probe measured every text
  on a solid background at 4.5:1 or better. Text over photos (21 boxes) was not measured; those
  photos sit under 60 to 75% dark gradients.
- **UI.** Buttons, chips, rows and event cards have hover, active, `:focus-visible` and disabled
  states. Loading uses a skeleton, empty and error states have retry, and pending states read "Confirm in
  wallet…". No border and shadow on the same surface, and no nested cards (probe `chrome` check).

### Known limitations

- Contract not deployed (Blocker 1). Until it is, payments, My picks onchain rows, the Track record,
  self-exclusion, the burn counter and the ledger rows show their "not live yet" states.
- The ledger log scan falls back to the last ~45,000 blocks if a public RPC refuses the full range,
  and says so on the page.
- Rabby has no documented dapp deep link, so its phone row opens rabby.io.
- Result latency is the Swarm's: minutes to days. After 14 days with no result, the buyer can take a refund.
- ESPN's public API is unofficial and can change; a failure is shown with a retry.
- Photos are from Unsplash (Unsplash License), cropped and compressed through Unsplash's image CDN.
