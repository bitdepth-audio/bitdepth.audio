// Small, deterministic round rules shared by the three Frostlight arcade games.
export const ROUND_SECONDS = 45;

export function makeRound(kind, seed = 1) {
  if (!['carol', 'wrap', 'fishing'].includes(kind)) throw new TypeError('Unknown Frostlight game');
  return { kind, seed: seed >>> 0 || 1, elapsed: 0, score: 0, step: 0, misses: 0, done: false };
}

export function act(round, value = 0) {
  if (round.done) return round;
  if (round.kind === 'carol') {
    const lane = (round.seed + round.step * 2) % 3;
    round.score += Number(value) === lane ? 100 : 25;
    if (Number(value) !== lane) round.misses++;
    round.step++;
    round.done = round.step >= 12;
  } else if (round.kind === 'wrap') {
    const expected = round.step % 3; // fold, tape, bow
    if (Number(value) === expected) { round.score += 100 + Math.min(round.step, 8) * 10; round.step++; }
    else round.misses++;
    round.done = round.step >= 9;
  } else {
    const good = Math.abs(Number(value)) <= .22;
    if (good) { round.score += 150; round.step++; }
    else { round.score += 10; round.misses++; }
    round.done = round.step >= 4;
  }
  return round;
}

export function tick(round, seconds) {
  if (!round.done) {
    round.elapsed = Math.min(ROUND_SECONDS, round.elapsed + Math.max(0, Number(seconds) || 0));
    if (round.elapsed >= ROUND_SECONDS) round.done = true;
  }
  return round;
}

export function result(round) {
  return { score: round.score, steps: round.step, misses: round.misses, won: round.done && round.step > 0 };
}
