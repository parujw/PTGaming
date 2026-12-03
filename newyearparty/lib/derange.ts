// Random derangement: every giver gets exactly one receiver, nobody gets themself,
// and no receiver is used twice. Works for any count >= 2 (odd or even).
//
// Method: uniform random permutation (Fisher–Yates with a crypto RNG), rejected and
// redrawn until it has no fixed point. The chance a random permutation is a
// derangement is about 1/e, so this needs ~2.7 tries on average and the result is
// uniform over all derangements (not just single cycles).

export type Pair = { giver: string; receiver: string };

export type RandomInt = (maxExclusive: number) => number;

export function cryptoRandomInt(maxExclusive: number): number {
  if (maxExclusive <= 0) throw new Error("maxExclusive must be positive");
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive; // avoid modulo bias
  for (;;) {
    globalThis.crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % maxExclusive;
  }
}

export function derange(ids: readonly string[], rand: RandomInt = cryptoRandomInt): Pair[] {
  const unique = new Set(ids);
  if (unique.size !== ids.length) throw new Error("duplicate participant ids");
  if (ids.length < 2) throw new Error("ต้องมีผู้ร่วมจับฉลากอย่างน้อย 2 คน");
  for (let attempt = 0; attempt < 10000; attempt++) {
    const p = [...ids];
    for (let i = p.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [p[i], p[j]] = [p[j], p[i]];
    }
    if (p.every((r, i) => r !== ids[i])) return ids.map((g, i) => ({ giver: g, receiver: p[i] }));
  }
  throw new Error("could not build a derangement");
}

export type MatchCheck = {
  ok: boolean;
  participants: number;
  pairs: number;
  selfMatches: number;
  duplicateReceivers: number;
  missingGivers: number;
  missingReceivers: number;
  strangers: number;
};

// Validate a stored matching without revealing who got whom.
export function checkMatching(participants: readonly string[], pairs: readonly Pair[]): MatchCheck {
  const set = new Set(participants);
  const givers = new Map<string, number>();
  const receivers = new Map<string, number>();
  let self = 0, strangers = 0;
  for (const { giver, receiver } of pairs) {
    if (giver === receiver) self++;
    if (!set.has(giver) || !set.has(receiver)) strangers++;
    givers.set(giver, (givers.get(giver) ?? 0) + 1);
    receivers.set(receiver, (receivers.get(receiver) ?? 0) + 1);
  }
  const dupR = [...receivers.values()].filter(n => n > 1).length + [...givers.values()].filter(n => n > 1).length;
  const missingG = participants.filter(p => !givers.has(p)).length;
  const missingR = participants.filter(p => !receivers.has(p)).length;
  return {
    ok: pairs.length === participants.length && self === 0 && dupR === 0 && missingG === 0 && missingR === 0 && strangers === 0 && participants.length >= 2,
    participants: participants.length,
    pairs: pairs.length,
    selfMatches: self,
    duplicateReceivers: dupR,
    missingGivers: missingG,
    missingReceivers: missingR,
    strangers,
  };
}
