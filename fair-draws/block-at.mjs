// block-at.mjs — the first Solana block at or after a moment: only finalized blocks, rpc(method, params) → result
const F = { commitment: "finalized" };
/// → { slot, blockhash, time } of the first produced block whose time is ≥ `t` (unix seconds); throws "early" while there is none yet
export async function firstBlockAt(rpc, t) {
  const seen = new Map();
  const at = async (s) => { // the first produced slot ≥ s, with its time
    if (seen.has(s)) return seen.get(s);
    const [slot] = await rpc("getBlocksWithLimit", [s, 1, F]); if (slot == null) return null;
    const v = { slot, time: await rpc("getBlockTime", [slot]) }; if (!Number.isFinite(v.time)) throw new Error("no time for block " + slot);
    seen.set(s, v); return v;
  };
  const top = await rpc("getSlot", [F]); let hi = top - 32, h = await at(hi); if (!h || h.time < t) throw Object.assign(new Error("early"), { code: "early" });
  let step = Math.max(500, Math.ceil((h.time - t) * 4)), lo = hi - step, l = null; // stepped back until it is before t
  for (let i = 0; i < 40; i++) { l = await at(Math.max(0, lo)); if (l && l.time < t) break; if (lo <= 0) return first(l || h); hi = lo; h = l || h; step *= 2; lo -= step; }
  // close in by the times (a few reads), then halve what is left
  for (let i = 0; hi - lo > 1; i++) {
    const g = Math.round(lo + ((t - l.time) / Math.max(1, h.time - l.time)) * (hi - lo)) + (i % 2 ? 6 : -6), m = i < 8 && hi - lo > 40 ? Math.min(hi - 1, Math.max(lo + 1, g)) : Math.floor((lo + hi) / 2);
    const v = await at(m); if (v && v.time < t) { lo = m; l = v; } else { hi = m; h = v || h; }
  }
  return first(h);
  async function first(b) {
    const g = await rpc("getBlock", [b.slot, { ...F, transactionDetails: "none", rewards: false, maxSupportedTransactionVersion: 1 }]);
    return { slot: b.slot, blockhash: g.blockhash, time: b.time };
  }
}
