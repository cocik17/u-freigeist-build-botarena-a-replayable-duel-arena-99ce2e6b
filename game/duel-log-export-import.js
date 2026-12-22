// JSON export and import of a full duel log.
import { duelLogHash } from './duel-engine.js';
export function exportDuelLogJson(log) {
  return JSON.stringify(log, null, 2);
}
export function importDuelLogJson(text) {
  const log = JSON.parse(text);
  if (log.game !== 'BotArena' || !Array.isArray(log.leg1) || !Array.isArray(log.leg2))
    throw new Error('Not a BotArena duel log.');
  const recomputed = duelLogHash(log);
  return { log, hashMatches: recomputed === log.hash, recomputed };
}
export function downloadDuelLog(log) {
  const blob = new Blob([exportDuelLogJson(log)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `botarena-duel-seed-${log.seed}-${log.hash}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}
