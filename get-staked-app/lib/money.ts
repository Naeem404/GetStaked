export const money = (amount: number, coin: string | null | undefined) =>
  `${amount.toLocaleString("en", { maximumFractionDigits: 4 })} ${coin ?? "SOL"}`

export const payoutLink = (signature: string) =>
  `https://explorer.solana.com/tx/${encodeURIComponent(signature)}?cluster=devnet`
