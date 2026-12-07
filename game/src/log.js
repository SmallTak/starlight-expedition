// log.js — the expedition log: every discovery, stamped with the Sol and the
// mission clock, kept newest-first for the HUD and whole for the end screen.

/** An empty log. */
export function createLog() {
  return { entries: [] };
}

/** Add one line: { sol, clock, text }. Keeps at most 40 entries. */
export function addLog(log, sol, clock, text) {
  log.entries.push({ sol, clock, text });
  if (log.entries.length > 40) log.entries.shift();
}

/** The newest n entries, newest first (what the HUD shows). */
export function recentLog(log, n) {
  return log.entries.slice(-n).reverse();
}

/** Format a mission-clock second count as Sol D · HH:MM. */
export function formatClock(totalSeconds, solSeconds) {
  const sol = Math.floor(totalSeconds / solSeconds) + 1;
  const within = totalSeconds % solSeconds;
  const minutes = Math.floor((within / solSeconds) * 24 * 60);
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return { sol, text: `Sol ${sol} · ${hh}:${mm}` };
}
