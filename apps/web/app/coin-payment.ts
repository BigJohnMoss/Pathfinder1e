import type { CoinPurse } from "./equipment-panel";

export function payCoinCost(coins: CoinPurse, costCopper: number): CoinPurse | undefined {
  if (!Number.isSafeInteger(costCopper) || costCopper < 0) return undefined;
  const remaining = { ...coins };
  const denominations = [["pp", 1000], ["gp", 100], ["sp", 10], ["cp", 1]] as const;
  let cost = costCopper;
  for (const [coin, value] of denominations) {
    const spent = Math.min(remaining[coin], Math.floor(cost / value));
    remaining[coin] -= spent;
    cost -= spent * value;
  }
  return cost === 0 ? remaining : undefined;
}
