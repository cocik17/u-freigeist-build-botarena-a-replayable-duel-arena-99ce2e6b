// BotArena engine: deterministic sealed-bid delivery duels.
// Same seed + same two bots always produce exactly the same duel log.
export function seededRng(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function generateOrders(seed) {
  const rng = seededRng(seed);
  const orders = [];
  for (let i = 0; i < 30; i++) {
    const size = 1 + Math.floor(rng() * 5);            // 1..5 capacity units
    const ceiling = 8 + Math.floor(rng() * 21);        // pays at most 8..28 points
    orders.push({ n: i + 1, size, ceiling });
  }
  return orders;
}
export const COST_PER_UNIT = 3;
export const START_CAPACITY = 24;
// One playing of the 30 orders. Seat 0 wins ties (fixed seat priority, shown in the UI).
export function playSequence(orders, botSeat0, botSeat1, seed) {
  const cap = [START_CAPACITY, START_CAPACITY];
  const score = [0, 0];
  const rows = [];
  orders.forEach((order, idx) => {
    const bots = [botSeat0, botSeat1];
    const bids = bots.map((bot, seat) => {
      const visibleState = {
        orderSize: order.size, priceCeiling: order.ceiling,
        myCapacityLeft: cap[seat], ordersLeft: orders.length - idx,
        myScore: score[seat], seed, orderIndex: idx,
      };
      const bid = bot.bid(visibleState);
      return Number.isInteger(bid) ? bid : null; // null = pass
    });
    const valid = bids.map((bid, seat) =>
      bid !== null && bid > COST_PER_UNIT * order.size && bid <= order.ceiling && cap[seat] >= order.size);
    let winner = -1;
    if (valid[0] && valid[1]) winner = bids[0] <= bids[1] ? 0 : 1; // tie -> seat 0 priority
    else if (valid[0]) winner = 0;
    else if (valid[1]) winner = 1;
    let profit = 0;
    if (winner >= 0) {
      profit = bids[winner] - COST_PER_UNIT * order.size;
      cap[winner] -= order.size;
      score[winner] += profit;
    }
    rows.push({
      order: order.n, size: order.size, ceiling: order.ceiling,
      bidSeat0: bids[0], bidSeat1: bids[1], validSeat0: valid[0], validSeat1: valid[1],
      winnerSeat: winner, profit, capAfter: [...cap], scoreAfter: [...score],
      why: explainOrder(order, bids, valid, winner),
    });
  });
  return { rows, score, capLeft: cap };
}
export function explainOrder(order, bids, valid, winner) {
  const cost = COST_PER_UNIT * order.size;
  if (winner < 0) {
    if (order.ceiling <= cost) return `No valid bid possible: ceiling ${order.ceiling} is not above cost ${cost}. Order goes to nobody.`;
    return 'No valid bid: both bots passed or bid outside the rules. Order goes to nobody.';
  }
  const loser = 1 - winner;
  if (!valid[loser]) return `Seat ${winner} wins unopposed: the other bid was a pass or invalid (must be > cost ${cost}, ≤ ceiling ${order.ceiling}, capacity permitting).`;
  if (bids[0] === bids[1]) return `Equal bids ${bids[0]}: fixed seat priority gives the order to seat 0.`;
  return `Seat ${winner} wins with the lower valid bid ${bids[winner]} vs ${bids[loser]} (cost ${cost}).`;
}
// A duel = the same 30 orders played twice, seats swapped. Higher total wins.
export function runDuel(botA, botB, seed) {
  const orders = generateOrders(seed);
  const leg1 = playSequence(orders, botA, botB, seed);       // A in seat 0
  const leg2 = playSequence(orders, botB, botA, seed);       // seats swapped
  const totalA = leg1.score[0] + leg2.score[1];
  const totalB = leg1.score[1] + leg2.score[0];
  const log = {
    game: 'BotArena', discipline: 'sealed-bid delivery orders', seed,
    botA: botA.name, botB: botB.name, tiePriority: 'seat 0',
    orders, leg1: leg1.rows, leg2: leg2.rows,
    totalA, totalB, result: totalA > totalB ? botA.name : totalB > totalA ? botB.name : 'draw',
  };
  log.hash = duelLogHash(log);
  return log;
}
export function duelLogHash(log) {
  const { hash, ...rest } = log;
  const text = JSON.stringify(rest);
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < text.length; i++) {
    h1 = Math.imul(h1 ^ text.charCodeAt(i), 0x01000193) >>> 0;
    h2 = Math.imul(h2 + text.charCodeAt(i), 0x85ebca6b) >>> 0;
  }
  return (h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0')).slice(0, 12);
}
export function roundRobinLeague(bots, seeds) {
  const table = bots.map(b => ({ name: b.name, w: 0, d: 0, l: 0, points: 0, scoreSum: 0, duels: 0 }));
  for (let i = 0; i < bots.length; i++) for (let j = 0; j < bots.length; j++) {
    if (i === j) continue;
    for (const seed of seeds) {
      const log = runDuel(bots[i], bots[j], seed);
      const a = table[i], b = table[j];
      a.duels++; b.duels++; a.scoreSum += log.totalA; b.scoreSum += log.totalB;
      if (log.totalA > log.totalB) { a.w++; b.l++; a.points += 3; }
      else if (log.totalA < log.totalB) { b.w++; a.l++; b.points += 3; }
      else { a.d++; b.d++; a.points++; b.points++; }
    }
  }
  return table.sort((x, y) => y.points - x.points || y.scoreSum - x.scoreSum);
}
