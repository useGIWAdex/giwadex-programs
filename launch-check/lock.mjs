// lock.mjs — is a coin launched on GIWAdex really fixed, and is its liquidity really locked? Read from Solana's own accounts.
import { pda, b58d, b58e } from "./solana.mjs";

export const PROGRAM = "cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG"; // Meteora DAMM v2
export const QUOTES = { SOL: "So11111111111111111111111111111111111111112", SOLC: "9Dhqtqn6CbMobNBcEZVDD6MUNJjsxdx4RNrtKWAUSoLC", RUSH: "SATqS9DYpLQsM2z51P4QCoqJRHa5wboV4qjJerJRUSH" };
const TOKEN = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", METAPLEX = "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s", SUPPLY = 1000000000000000n; // 1B coins, 6 decimals
const uint = (b, at, bytes) => { let v = 0n; for (let i = bytes - 1; i >= 0; i--) v = v * 256n + BigInt(b[at + i]); return v; };
const key = (b, at) => b58e(b.subarray(at, at + 32));

/// Meteora's address for the pool of two mints: the larger key first
export function poolOf(mint, quote) {
  const x = b58d(mint), y = b58d(quote), first = Buffer.compare(Buffer.from(x), Buffer.from(y)) > 0;
  return pda(["cpool", first ? x : y, first ? y : x], PROGRAM);
}
export const metadataOf = (mint) => pda(["metadata", b58d(METAPLEX), b58d(mint)], METAPLEX);

export function decodeMint(b) {
  if (!b || b.length < 82) return null;
  return { mintAuthority: b.readUInt32LE(0) ? key(b, 4) : null, supply: uint(b, 36, 8), decimals: b[44], freezeAuthority: b.readUInt32LE(46) ? key(b, 50) : null };
}
export function decodePool(b) {
  if (!b || b.length < 1112) return null;
  return { a: key(b, 168), b: key(b, 200), liquidity: uint(b, 360, 16), sqrtMin: uint(b, 424, 16), sqrtMax: uint(b, 440, 16), locked: uint(b, 552, 16), creator: key(b, 648) };
}
export function decodeMetadata(b) {
  if (!b) return null;
  let o = 65; // key, update authority, mint
  const str = () => { const n = b.readUInt32LE(o), s = b.subarray(o + 4, o + 4 + n).toString("utf8").replace(/\0+$/, ""); o += 4 + n; return s; };
  try {
    const name = str(), symbol = str(), uri = str();
    o += 2;                                            // seller fee
    o += b[o] ? 5 + b.readUInt32LE(o + 1) * 34 : 1;    // creators
    o += 1;                                            // primary sale happened
    return { name, symbol, uri, mutable: b[o] === 1 };
  } catch { return null; }
}
/// how many coins an amount of liquidity stands for at the price the pool opened with: L × (√max − √min) / (√min × √max)
export const coinsOf = (liquidity, p) => (p.sqrtMin > 0n && p.sqrtMax > p.sqrtMin ? (liquidity * (p.sqrtMax - p.sqrtMin)) / (p.sqrtMin * p.sqrtMax) : 0n);

/// accounts(addresses) → [{ owner, data: Buffer } | null]. Checks every pool the coin has with SOL, SOLC or RUSH.
export async function check(accounts, mint) {
  const names = Object.keys(QUOTES), at = names.map((q) => poolOf(mint, QUOTES[q]));
  const [m, md, ...found] = await accounts([mint, metadataOf(mint), ...at]);
  const coin = m?.owner === TOKEN ? decodeMint(m.data) : null, meta = md?.owner === METAPLEX ? decodeMetadata(md.data) : null;
  const pools = found.flatMap((x, i) => {
    const p = x?.owner === PROGRAM ? decodePool(x.data) : null;
    if (!p || p.a !== mint || p.b !== QUOTES[names[i]]) return [];
    return [{ quote: names[i], address: at[i], creator: p.creator, liquidity: p.liquidity, locked: p.locked, supplyPct: Number((coinsOf(p.locked, p) * 1000000n) / SUPPLY) / 10000 }];
  });
  const tests = {
    "nobody can mint more": !!coin && !coin.mintAuthority && coin.supply <= SUPPLY,
    "nobody can freeze a wallet": !!coin && !coin.freezeAuthority,
    "name, ticker and picture link can't change": !!meta && !meta.mutable,
    "it has a pool": pools.length > 0,
    "all liquidity is locked for good": pools.length > 0 && pools.every((p) => p.liquidity > 0n && p.locked === p.liquidity),
  };
  return { ok: Object.values(tests).every(Boolean), tests, name: meta?.name, symbol: meta?.symbol, supply: coin?.supply, pools };
}
