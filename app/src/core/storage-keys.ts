// Moves this device's saved data from the working name's keys (racko.*) to the game's own (rungly.*), once.
// Imported first in main.tsx, so it runs before prefs and the saved bot game are read. Remove after the first store release.
const moved: [string, string][] = [
  ['racko.prefs.v1', 'rungly.prefs.v1'],
  ['racko.offline.v1', 'rungly.offline.v1'],
  ['racko.offline.setup', 'rungly.offline.setup'],
];

try {
  for (const [from, to] of moved) {
    const value = localStorage.getItem(from);
    if (value === null) continue;
    if (localStorage.getItem(to) === null) localStorage.setItem(to, value);
    localStorage.removeItem(from);
  }
} catch { /* storage blocked: nothing to move */ }

export {};
