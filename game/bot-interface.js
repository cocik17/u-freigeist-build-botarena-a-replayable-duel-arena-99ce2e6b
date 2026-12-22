// The bot interface: a bot is { name, bid(visibleState) }.
// bid receives { orderSize, priceCeiling, myCapacityLeft, ordersLeft, myScore, seed, orderIndex }
// and returns one hidden integer bid, or null to pass.
// A bid is valid only if bid > 3 * orderSize (cost), bid <= priceCeiling, and capacity suffices.
import { seededRng, COST_PER_UNIT } from './duel-engine.js';

function clampBid(state, target) {
  const cost = COST_PER_UNIT * state.orderSize;
  if (state.myCapacityLeft < state.orderSize) return null;
  const bid = Math.min(state.priceCeiling, Math.max(cost + 1, Math.round(target)));
  return bid > cost && bid <= state.priceCeiling ? bid : null;
}
// Sprint bids low to win volume.
export const sprintBot = {
  name: 'Sprint', style: 'bids low to win volume',
  bid(state) { return clampBid(state, COST_PER_UNIT * state.orderSize + 1 + state.orderSize * 0.4); },
};
// Marge bids for margin, only when the ceiling leaves real profit.
export const margeBot = {
  name: 'Marge', style: 'bids for margin',
  bid(state) {
    const cost = COST_PER_UNIT * state.orderSize;
    if (state.priceCeiling - cost < 6) return null;
    return clampBid(state, cost + (state.priceCeiling - cost) * 0.72);
  },
};
// Taktik adapts to remaining capacity and orders left.
export function makeTaktikBot(version) {
  return {
    name: version === 2 ? 'Taktik v2' : 'Taktik v1',
    style: version === 2 ? 'capacity-aware, sharper late game' : 'capacity-aware',
    bid(state) {
      const cost = COST_PER_UNIT * state.orderSize;
      const capacityPressure = state.myCapacityLeft / Math.max(1, state.ordersLeft);
      const marginShare = version === 2
        ? (capacityPressure > 1.1 ? 0.45 : 0.8)
        : (capacityPressure > 1.1 ? 0.45 : 0.65);
      if (version === 2 && state.ordersLeft <= 6 && state.myCapacityLeft >= state.orderSize * 2)
        return clampBid(state, cost + 1);
      return clampBid(state, cost + (state.priceCeiling - cost) * marginShare);
    },
  };
}
// Zufall-fix: seeded pseudo-random, fully deterministic per seed + order.
export const zufallFixBot = {
  name: 'Zufall-fix', style: 'seeded pseudo-random',
  bid(state) {
    const rng = seededRng((state.seed ^ 0x9e3779b9) + state.orderIndex * 7919);
    const cost = COST_PER_UNIT * state.orderSize;
    if (rng() < 0.18) return null;
    return clampBid(state, cost + 1 + rng() * Math.max(1, state.priceCeiling - cost - 1));
  },
};
export const builtInBots = [sprintBot, margeBot, makeTaktikBot(1), zufallFixBot];
export function botByName(name) {
  return [...builtInBots, makeTaktikBot(2)].find(b => b.name === name) || builtInBots[0];
}
