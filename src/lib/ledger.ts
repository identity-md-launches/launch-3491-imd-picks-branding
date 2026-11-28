import type { Address, Hex } from "viem";
import { picksAbi } from "./abi.ts";
import { publicClient } from "./chain.ts";

export type Distribution = { requestId: Hex; tx: Hex; block: bigint; swarm: bigint; developer: bigint; burned: bigint };
export type Ledger = {
  totalBurned: bigint;
  sink: Address;
  sinkBalance: bigint;
  purchases: bigint;
  recent: Distribution[];
  /** Set when the log scan could not cover the whole history (public RPC range limits). */
  partialFrom: bigint | null;
};

const distributedEvent = picksAbi.find((x) => x.type === "event" && x.name === "Distributed")!;
const purchasedEvent = picksAbi.find((x) => x.type === "event" && x.name === "Purchased")!;

/** Logs in [from, latest]; falls back to the last `window` blocks when a public RPC refuses the full range. */
async function scan<T>(fetcher: (from: bigint) => Promise<T[]>, from: bigint, window = 45_000n): Promise<{ logs: T[]; partialFrom: bigint | null }> {
  try {
    return { logs: await fetcher(from), partialFrom: null };
  } catch {
    const head = await publicClient.getBlockNumber();
    const start = head > window ? head - window : 0n;
    return { logs: await fetcher(start > from ? start : from), partialFrom: start > from ? start : null };
  }
}

/** Everything shown on the transparency panel, read straight from Ethereum. Nothing is cached or estimated. */
export async function readLedger(contract: Address, deployBlock: number | null): Promise<Ledger> {
  const [totalBurned, sink, sinkBalance, purchases] = await Promise.all([
    publicClient.readContract({ address: contract, abi: picksAbi, functionName: "totalBurned" }),
    publicClient.readContract({ address: contract, abi: picksAbi, functionName: "burnSink" }),
    publicClient.readContract({ address: contract, abi: picksAbi, functionName: "sinkBalance" }),
    publicClient.readContract({ address: contract, abi: picksAbi, functionName: "purchaseCount" }),
  ]);
  const from = BigInt(deployBlock ?? 0);
  const { logs, partialFrom } = await scan(
    (fromBlock) => publicClient.getLogs({ address: contract, event: distributedEvent, fromBlock, toBlock: "latest" }),
    from,
  );
  const recent = logs
    .map((l) => ({ requestId: l.args.requestId as Hex, tx: l.transactionHash as Hex, block: l.blockNumber ?? 0n, swarm: l.args.swarm ?? 0n, developer: l.args.developer ?? 0n, burned: l.args.burned ?? 0n }))
    .reverse()
    .slice(0, 12);
  return { totalBurned, sink, sinkBalance, purchases, recent, partialFrom };
}

/** requestId -> payment transaction hash for one buyer, so each pick links to the transaction that paid for it. */
export async function purchaseTxs(contract: Address, buyer: Address, deployBlock: number | null): Promise<Record<string, Hex>> {
  const { logs } = await scan(
    (fromBlock) => publicClient.getLogs({ address: contract, event: purchasedEvent, args: { buyer }, fromBlock, toBlock: "latest" }),
    BigInt(deployBlock ?? 0),
  );
  return Object.fromEntries(logs.map((l) => [String(l.args.requestId), l.transactionHash as Hex]));
}
