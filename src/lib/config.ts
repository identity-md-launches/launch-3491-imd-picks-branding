import type { Address } from "viem";

export const SITE_NAME = "IMD PICKS";
export const SITE_URL = "https://imd-picks.imd.site/";
export const SITE_DESCRIPTION = "You select the games. The Swarm does the thinking. 1 IMD per complete analysis.";

/** Ethereum mainnet only. */
export const CHAIN_ID = 1;
export const CHAIN_NAME = "Ethereum";
/** The original IMD token, verified on imd.fun/docs and onchain: name "Identity.md", symbol IMD, 18 decimals. */
export const IMD_TOKEN: Address = "0xD34a99Bc0f67aE1bbd63C660e6d0b0dd03E263B7";
/** IMD Intake v2: sells job.open for 0.5 IMD (GET api.imd.fun/requests/capabilities). */
export const IMD_INTAKE: Address = "0xa43e6F75ee006411F79Ac1C84120606C2330DE82";
/** Developer wallet: receives 0.25 IMD of every purchase. */
export const DEVELOPER_WALLET: Address = "0x83027AD9d0D5374335086c539dADD1db983441B0";
export const IMD_API = "https://api.imd.fun";

export const PUBLIC_RPCS = [
  "https://ethereum-rpc.publicnode.com",
  "https://eth.llamarpc.com",
  "https://cloudflare-eth.com",
];

/** Gas measured by the contract tests (buy on a mainnet fork against the real Intake). */
export const GAS = { approve: 46_000n, buy: 485_000n, claimRefund: 45_000n, selfExclude: 46_000n };

export const PRICE_WEI = 10n ** 18n;

/** The automatic split of every 1 IMD, fixed in the contract (SWARM_SHARE, DEVELOPER_SHARE, BURN_SHARE). */
export const SPLIT = [
  { key: "swarm", label: "Swarm execution", share: 0.5, wei: 5n * 10n ** 17n, note: "Paid to the IMD Intake to run the research job" },
  { key: "dev", label: "Developer", share: 0.25, wei: 25n * 10n ** 16n, note: "Sent to the developer wallet" },
  { key: "burn", label: "Burned", share: 0.25, wei: 25n * 10n ** 16n, note: "Sent to a contract that can never move it" },
] as const;

export const ETHERSCAN = "https://etherscan.io";
export const txUrl = (h: string) => `${ETHERSCAN}/tx/${h}`;
export const addrUrl = (a: string) => `${ETHERSCAN}/address/${a}`;
/** IMD transfers into or out of one address, on the token's Etherscan page. */
export const tokenFlowUrl = (a: string) => `${ETHERSCAN}/token/${IMD_TOKEN}?a=${a}`;

export type Deployment = { address: Address | null; deployBlock: number | null };

/** Owner-settable after deployment: dist/deployment.json, read at runtime, so no rebuild is needed. */
export async function loadDeployment(): Promise<Deployment> {
  try {
    const r = await fetch("./deployment.json", { cache: "no-store" });
    if (!r.ok) return { address: null, deployBlock: null };
    const j = (await r.json()) as { address?: string | null; deployBlock?: number | null };
    const ok = typeof j.address === "string" && /^0x[0-9a-fA-F]{40}$/.test(j.address);
    return { address: ok ? (j.address as Address) : null, deployBlock: j.deployBlock ?? null };
  } catch {
    return { address: null, deployBlock: null };
  }
}
