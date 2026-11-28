import { useEffect, useRef, useState } from "react";
import { BuyPanel } from "./components/BuyPanel.tsx";
import { ConnectSheet } from "./components/ConnectSheet.tsx";
import { Dashboard } from "./components/Dashboard.tsx";
import { LedgerPage, SplitBar, SplitCard } from "./components/Distribution.tsx";
import { Events } from "./components/Events.tsx";
import { PlaySafe } from "./components/PlaySafe.tsx";
import { TrackRecord } from "./components/TrackRecord.tsx";
import { DEVELOPER_WALLET, IMD_TOKEN, SITE_NAME, addrUrl, loadDeployment, type Deployment } from "./lib/config.ts";
import type { Matchup } from "./lib/espn.ts";
import { short } from "./lib/format.ts";
import { startDiscovery } from "./lib/wallet.ts";

const ROUTES = [
  { hash: "#/", label: "Games", title: "Games" },
  { hash: "#/picks", label: "My picks", title: "My picks" },
  { hash: "#/ledger", label: "Ledger", title: "Ledger" },
  { hash: "#/record", label: "Record", title: "Track record" },
  { hash: "#/safe", label: "Play safe", title: "Play safe" },
] as const;

const useHash = () => {
  const [h, setH] = useState(location.hash || "#/");
  useEffect(() => { const f = () => setH(location.hash || "#/"); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  return h;
};

const STEPS = [
  { img: "./img/soccer.webp", h: "You select the game", p: "Browse live schedules for UFC, NHL, NFL, NBA, MLB, soccer and tennis. Browsing is free." },
  { img: "./img/hockey.webp", h: "The Swarm researches", p: "IMD agents study stats, injuries, form, the matchup, odds, weather and news, and cite their sources." },
  { img: "./img/tennis.webp", h: "You get the report", p: "A pick, win probabilities, expected value, a risk rating and the full reasoning, saved to your wallet." },
];

export function App() {
  const hash = useHash();
  const [deployment, setDeployment] = useState<Deployment>({ address: null, deployBlock: null });
  const [picked, setPicked] = useState<Matchup | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const first = useRef(true);
  useEffect(() => { startDiscovery(); void loadDeployment().then(setDeployment); }, []);
  const route = ROUTES.find((r) => r.hash === hash) ?? ROUTES[0];

  // SPA route change: new document title, focus to the main region (not on first load).
  useEffect(() => {
    document.title = route.hash === "#/" ? `${SITE_NAME} · Swarm-researched sports analysis` : `${route.title} · ${SITE_NAME}`;
    if (first.current) { first.current = false; return; }
    if (hash.startsWith("#/")) { mainRef.current?.focus({ preventScroll: true }); scrollTo({ top: 0 }); }
  }, [route.hash]);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="top">
        <div className="top-in">
          <a className="brand" href="#/" aria-label={`${SITE_NAME} home`}>
            <img src="./favicon.svg" width={30} height={30} alt="" />
            <span>IMD <b>PICKS</b></span>
          </a>
          <nav aria-label="Main" className="nav">
            {ROUTES.map((r) => <a key={r.hash} href={r.hash} aria-current={route.hash === r.hash ? "page" : undefined}>{r.label}</a>)}
          </nav>
          <ConnectSheet />
        </div>
      </header>
      <main id="main" ref={mainRef} tabIndex={-1}>
        {route.hash === "#/" && (
          <>
            <section className="hero" aria-labelledby="hero-h">
              <picture className="hero-photo" aria-hidden="true">
                <source media="(min-width: 760px)" srcSet="./img/hero-1600.webp" />
                <img src="./img/hero-800.webp" alt="" width={800} height={900} fetchPriority="high" />
              </picture>
              <div className="wrap hero-in">
                <div className="hero-copy">
                  <h1 id="hero-h"><span>You select the games.</span> <span className="accent">The Swarm does the thinking.</span></h1>
                  <p className="lede">Swarm-researched sports picks, 1 IMD per complete analysis.</p>
                  <div className="mini-split" aria-hidden="true"><SplitBar /><p>0.50 Swarm · 0.25 developer · 0.25 burned</p></div>
                  <div className="hero-actions">
                    <a className="btn primary lg" href="#games">Choose a game</a>
                    <a className="btn ghost lg hide-sm" href="#/ledger">See where IMD goes</a>
                  </div>
                </div>
                <SplitCard deployment={deployment} />
              </div>
            </section>
            <div className="wrap" id="games" tabIndex={-1}>
              <Events onPick={setPicked} />
            </div>
            <section className="wrap how" aria-labelledby="how-h">
              <h2 id="how-h">From your pick to a full report</h2>
              <ol className="how-grid">
                {STEPS.map((s, i) => (
                  <li key={s.h} className="how-card">
                    <img src={s.img} alt="" width={720} height={480} loading="lazy" />
                    <div className="how-body">
                      <h3><span className="how-n">{i + 1}</span>{s.h}</h3>
                      <p className="muted">{s.p}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
            <section className="band" aria-labelledby="band-h">
              <img className="band-photo" src="./img/stadium.webp" alt="" width={1280} height={640} loading="lazy" />
              <div className="wrap band-in">
                <h2 id="band-h">One price. A public ledger.</h2>
                <p className="lede">Half of every IMD buys real Swarm work, a quarter supports the developer, and a quarter is burned for good. Each split is an Ethereum transaction you can open.</p>
                <a className="btn ghost lg" href="#/ledger">Open the ledger</a>
              </div>
            </section>
          </>
        )}
        {route.hash === "#/picks" && <div className="wrap page"><h1 className="page-h">My picks</h1><Dashboard deployment={deployment} /></div>}
        {route.hash === "#/ledger" && <div className="wrap page"><LedgerPage deployment={deployment} /></div>}
        {route.hash === "#/record" && <div className="wrap page"><TrackRecord deployment={deployment} /></div>}
        {route.hash === "#/safe" && <div className="wrap page"><PlaySafe deployment={deployment} /></div>}
      </main>
      <footer className="foot">
        <div className="wrap foot-in">
          <p className="foot-brand">IMD <b>PICKS</b></p>
          <p>Analysis only. No winnings are guaranteed. 18+ or the legal age where you live. Help: 1-800-GAMBLER.</p>
          <p>Paid in the original <a href={`https://etherscan.io/token/${IMD_TOKEN}`} target="_blank" rel="noreferrer">IMD token</a> on Ethereum. Developer wallet <a href={addrUrl(DEVELOPER_WALLET)} target="_blank" rel="noreferrer">{short(DEVELOPER_WALLET)}</a>.{deployment.address ? <> Contract <a href={addrUrl(deployment.address)} target="_blank" rel="noreferrer">{short(deployment.address)}</a>.</> : " Contract awaiting mainnet deployment."} Photos from Unsplash.</p>
        </div>
      </footer>
      {picked && <BuyPanel m={picked} deployment={deployment} onClose={() => setPicked(null)} onBought={() => { setPicked(null); location.hash = "#/picks"; }} />}
    </>
  );
}
