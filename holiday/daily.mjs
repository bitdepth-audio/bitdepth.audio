// Frostlight uses one UTC day everywhere so every player sees the same daily set.
export function dayKey(at = new Date()) {
  return new Date(at).toISOString().slice(0, 10);
}

export function nextDayBoundary(at = new Date()) {
  const d = new Date(at);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
}

export function dailyFor(date, pool, count = 3) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new TypeError('date must be YYYY-MM-DD');
  if (!Array.isArray(pool) || count < 0 || count > pool.length) throw new RangeError('invalid daily pool/count');
  let h = 0;
  for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const remaining = pool.slice(), out = [];
  while (out.length < count) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    out.push(remaining.splice(h % remaining.length, 1)[0]);
  }
  return out;
}

