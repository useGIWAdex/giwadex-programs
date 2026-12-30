// dmtrust.js — what this device remembers about the keys of the people I message (1:1 messages; pure, no network).
// The server hands each side the other's public key. The first key seen in a conversation is kept here; when the server later
// gives a different one (or none), the page says so and doesn't send until I looked at it. Shape, per wallet of mine and conversation:
//   { pk, old: [earlier keys], at, ok: the safety number I compared ("" until then), ch: [times the key changed], e0: the first
//     conversation-key epoch that carried a proof }
export const OLD_MAX = 3, CONV_MAX = 300;
export const pinOf = (all, w, cid) => ((all || {})[w] || {})[cid] || null;
/// "first" nothing kept yet · "same" · "changed" a different key · "gone" the server has none any more · "none" no key and nothing kept
export const judge = (pin, pk) => (!pin ? (pk ? "first" : "none") : !pk ? "gone" : pin.pk === pk ? "same" : "changed");
/// keep `pk` for this conversation (first sight, or a change I accepted) → a new `all`
export function keep(all, w, cid, pk, now = Date.now()) {
  const p = pinOf(all, w, cid); if (p && p.pk === pk) return all;
  const next = p ? { ...p, pk, old: [p.pk, ...(p.old || []).filter((x) => x !== pk)].slice(0, OLD_MAX), ok: "", ch: [...(p.ch || []), now].slice(-5), at: now } : { pk, at: now, ok: "" };
  return put(all, w, cid, next);
}
export function put(all, w, cid, pin) {
  const mine = { ...((all || {})[w] || {}), [cid]: pin }, ids = Object.keys(mine);
  if (ids.length > CONV_MAX) for (const k of ids.filter((x) => x !== cid).sort((x, y) => (mine[x].at || 0) - (mine[y].at || 0)).slice(0, ids.length - CONV_MAX)) delete mine[k];
  return { ...(all || {}), [w]: mine };
}
/// I compared the number (or cleared the mark). It counts only while the number is still that one.
export const mark = (all, w, cid, num) => { const p = pinOf(all, w, cid); return p ? put(all, w, cid, { ...p, ok: num || "" }) : all; };
export const checked = (pin, num) => !!(pin && num && pin.ok === num);
/// the first epoch with a proof: from there on, one without a valid proof wasn't made by either of us
export const firstProof = (all, w, cid, e) => { const p = pinOf(all, w, cid); return p && (!p.e0 || e < p.e0) ? put(all, w, cid, { ...p, e0: e }) : all; };
export const suspect = (pin, e, ok) => !ok && !!(pin && pin.e0 && e > pin.e0);
