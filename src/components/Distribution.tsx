import { useEffect, useState } from "react";
import { DEVELOPER_WALLET, IMD_INTAKE, IMD_TOKEN, SPLIT, addrUrl, tokenFlowUrl, txUrl, type Deployment } from "../lib/config.ts";
import { errText, imd, short } from "../lib/format.ts";
import { readLedger, type Ledger } from "../lib/ledger.ts";

function useLedger(deployment: Deployment) {
  const [ledger, setLedger] = useState<Ledger | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!deployment.address) return;
    let live = true;
    readLedger(deployment.address, deployment.deployBlock).then((l) => live && setLedger(l)).catch((e) => live && setError(errText(e)));
    return () => { live = false; };
  }, [deployment.address, deployment.deployBlock]);
  return { ledger, error };
}

/** The 50 / 25 / 25 bar. Proportions come from the contract constants mirrored in SPLIT. */
export function SplitBar() {
  return (
    <div className="split" role="img" aria-label="1 IMD splits into 0.50 IMD for Swarm execution, 0.25 IMD for the developer and 0.25 IMD burned">
      {SPLIT.map((s) => <span key={s.key} className={`seg ${s.key}`} style={{ flexGrow: s.share }} />)}
    </div>
  );
}

function BurnedValue({ deployment, ledger, error }: { deployment: Deployment; ledger: Ledger | null; error: string | null }) {
  if (!deployment.address) return <span className="muted">Starts with the first live purchase</span>;
  if (error) return <span className="muted">Could not read Ethereum right now</span>;
  if (!ledger) return <span className="muted" role="status">Reading Ethereum…</span>;
  return <span>{imd(ledger.totalBurned)}</span>;
}

/** Compact version for the home page hero. */
export function SplitCard({ deployment }: { deployment: Deployment }) {
  const { ledger, error } = useLedger(deployment);
  return (
    <aside className="split-card" aria-labelledby="split-title">
      <div className="split-top">
        <h2 id="split-title">Where your 1 IMD goes</h2>
        <a className="link-quiet" href="#/ledger">Ledger</a>
      </div>
      <SplitBar />
      <ul className="legend">
        {SPLIT.map((s) => (
          <li key={s.key}><span className={`key ${s.key}`} aria-hidden="true" /><span>{s.label}</span><span className="num">{s.share.toFixed(2)} IMD</span></li>
        ))}
      </ul>
      <p className="burned-line"><span className="muted">Total burned</span> <BurnedValue deployment={deployment} ledger={ledger} error={error} /></p>
    </aside>
  );
}

/** Full transparency page: recipients, live burn total and every distribution with its transaction link. */
export function LedgerPage({ deployment }: { deployment: Deployment }) {
  const { ledger, error } = useLedger(deployment);
  const contract = deployment.address;
  const recipients = [
    { ...SPLIT[0], who: "IMD Intake v2", addr: IMD_INTAKE as string | null },
    { ...SPLIT[1], who: "Developer wallet", addr: DEVELOPER_WALLET as string | null },
    { ...SPLIT[2], who: "IMDBurnSink", addr: ledger?.sink ?? null },
  ];
  return (
    <div className="stack">
      <section className="panel" aria-labelledby="ledger-h">
        <h1 id="ledger-h" className="page-h">Every IMD, accounted for</h1>
        <p className="lede">Each analysis costs exactly 1 IMD. The contract splits it in the same transaction. Nobody moves it by hand.</p>
        <SplitBar />
        <div className="recipients">
          {recipients.map((r) => (
            <div key={r.key} className="recipient">
              <span className={`key ${r.key}`} aria-hidden="true" />
              <div>
                <p className="r-amount">{r.share.toFixed(2)} IMD <span className="muted">· {Math.round(r.share * 100)}%</span></p>
                <p className="r-label">{r.label}</p>
                <p className="fine">{r.note}. {r.addr ? <a href={r.key === "burn" ? tokenFlowUrl(r.addr) : addrUrl(r.addr)} target="_blank" rel="noreferrer">{r.who} {short(r.addr)}</a> : <>{r.who}: address appears once the contract is live.</>}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="stats" aria-label="Live totals">
        <div className="stat"><p className="stat-label">Total IMD burned</p><p className="stat-value"><BurnedValue deployment={deployment} ledger={ledger} error={error} /></p></div>
        <div className="stat"><p className="stat-label">Held by the burn sink</p><p className="stat-value">{ledger ? imd(ledger.sinkBalance) : <span className="muted">{contract ? "…" : "Not live yet"}</span>}</p></div>
        <div className="stat"><p className="stat-label">Analyses bought</p><p className="stat-value">{ledger ? ledger.purchases.toString() : <span className="muted">{contract ? "…" : "Not live yet"}</span>}</p></div>
      </section>

      <section className="panel" aria-labelledby="dist-h">
        <h2 id="dist-h">Recent distributions</h2>
        {!contract && <p className="note">The IMD PICKS contract is not on Ethereum yet, so there is nothing to list. Every purchase will appear here with its transaction, read from the chain. No sample rows are shown.</p>}
        {error && <p className="note err" role="alert">{error}</p>}
        {contract && !ledger && !error && <p className="muted" role="status">Reading distributions from Ethereum…</p>}
        {ledger && ledger.recent.length === 0 && <p className="muted">No purchases yet. The first one will appear here.</p>}
        {ledger && ledger.recent.length > 0 && (
          <ol className="dist-list">
            {ledger.recent.map((d) => (
              <li key={d.tx + d.requestId}>
                <a href={txUrl(d.tx)} target="_blank" rel="noreferrer" className="mono-ish">{short(d.tx)}</a>
                <span>{imd(d.swarm)} Swarm</span><span>{imd(d.developer)} developer</span><span className="burn-text">{imd(d.burned)} burned</span>
              </li>
            ))}
          </ol>
        )}
        {ledger?.partialFrom != null && <p className="fine">The public RPC limited the log scan to blocks from {ledger.partialFrom.toString()}. Older rows are on Etherscan.</p>}
      </section>

      <section className="panel" aria-labelledby="verify-h">
        <h2 id="verify-h">How to check it yourself</h2>
        <ol className="steps-plain">
          <li>The token is the original <a href={`https://etherscan.io/token/${IMD_TOKEN}`} target="_blank" rel="noreferrer">IMD on Ethereum ({short(IMD_TOKEN)})</a>. No new token exists.</li>
          <li>IMD has no public burn function and refuses transfers to the zero address, so burned IMD goes to IMDBurnSink. The contract is created by IMD PICKS itself, has no functions, no owner and no fallback, and so can never send a token anywhere.</li>
          <li>Every purchase emits <code>Distributed</code> and <code>Burned</code> events. <code>totalBurned()</code> on the contract and <code>balanceOf(sink)</code> on the token must agree.</li>
          <li>{contract ? <>The contract: <a href={addrUrl(contract)} target="_blank" rel="noreferrer">{short(contract)} on Etherscan</a>.</> : "The contract address is published here once it is live."}</li>
        </ol>
      </section>
    </div>
  );
}
