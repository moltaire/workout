/* Pictograms, drawn in the current text colour so they fit every scheme.
   One per movement group (keys of CATALOG.LADDERS) and one per piece of equipment (keys of CATALOG.EQUIPMENT).
   Grid 64 x 64. h = head, b = body lines, g = gear and floor, drawn thinner and paler. */
const PICTOS = (() => {
  const h = (x, y) => `<circle cx="${x}" cy="${y}" r="5.5" fill="currentColor" stroke="none"/>`;
  const b = (...lines) => lines.map(p => `<polyline points="${p}"/>`).join('');
  const g = (...parts) => `<g stroke-width="3" opacity=".55">${parts.map(p => (p[0] === '<' ? p : `<polyline points="${p}"/>`)).join('')}</g>`;
  const ring = (x, y, r = 4) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  const floor = '4,58 60,58';
  const bell = (x, y) => `<path stroke-width="4" d="M${x - 8} ${y}h16M${x - 7} ${y - 4}v8M${x + 7} ${y - 4}v8"/>`;
  const door = '<path d="M14 58V6h36v52"/>';

  const moves = {
    pushup: g(floor) + h(10, 26) + b('18,32 56,52', '18,32 18,54'),
    overhead: g(floor) + h(14, 43) + b('21,34 40,12 54,54', '21,34 32,42 24,54'),
    dbPress: g(floor) + h(32, 21) + b('32,31 32,42 25,54', '32,42 39,54', '32,31 19,26 22,12', '32,31 45,26 42,12') + '<path stroke-width="4" d="M14 9h36M15 5v8M49 5v8"/>',
    dip: g(floor, '15,38 15,58', '49,38 49,58') + h(32, 11) + b('15,34 21,22 43,22 49,34', '32,22 32,39 28,50', '32,39 36,50'),
    ringRow: g(floor, '26,4 26,14', ring(26, 18)) + h(11, 31) + b('20,37 56,54', '20,37 26,22'),
    pullup: g('6,8 58,8') + h(32, 17) + b('20,8 19,21 32,28 45,21 44,8', '32,28 32,42 27,56', '32,42 37,56'),
    dbRow: g(floor) + h(11, 23) + b('19,27 42,27 47,41 43,54', '19,27 31,15 31,38') + bell(31, 41),
    bandPull: g(floor, '4,16 4,44', '4,30 28,30') + h(44, 12) + b('44,22 44,39 38,54', '44,39 50,54', '44,23 53,32 30,30'),
    floorPull: g(floor) + h(11, 37) + b('20,44 36,52 58,51', '20,44 33,34'),
    squat: g(floor) + h(25, 11) + b('28,21 40,38 19,40 28,54', '28,22 10,25'),
    dbSquat: g(floor) + h(27, 11) + b('30,21 42,38 21,41 30,54', '30,22 25,31 15,28') + '<path stroke-width="4" d="M13 19v16M9 20h8M9 34h8"/>',
    hinge: g(floor) + h(9, 49) + b('18,50 34,34 48,29 48,54') + g('31,24 31,12', '26,17 31,12 36,17'),
    dbHinge: g(floor) + h(13, 17) + b('21,22 43,27 41,41 41,54', '21,22 24,40') + bell(24, 43),
    front: g(floor) + h(10, 30) + b('18,36 57,52', '18,36 18,53 8,53'),
    side: g(floor) + h(10, 29) + b('19,34 57,53', '19,10 19,53 10,53'),
    legRaise: g(floor) + h(10, 49) + b('19,52 38,52 48,20'),
  };
  const gear = {
    counter: b('6,20 58,20', '12,20 12,56 52,56 52,20', '32,20 32,56') + g('24,30 24,36', '40,30 40,36'),
    chair: b('18,6 18,56', '18,34 46,34 46,56'),
    dumbbell: b('20,32 44,32', '18,20 18,44', '46,20 46,44', '10,26 10,38', '54,26 54,38'),
    band: '<rect x="7" y="22" width="50" height="20" rx="10"/>',
    bandDoor: g(door) + '<path d="M32 8v8M27 16h10v32a5 5 0 0 1-10 0z"/>',
    ringsDoor: g(door) + '<path stroke-width="4" d="M24 7v22M40 7v22"/><g stroke-width="4">' + ring(24, 34, 5) + ring(40, 34, 5) + '</g>',
    ringsFree: g('6,6 58,6') + b('20,7 20,34', '44,7 44,34') + ring(20, 43, 8) + ring(44, 43, 8),
    dipBars: g('12,24 12,52', '40,24 40,52', '24,36 24,58', '52,36 52,58') + b('6,20 46,20', '18,33 58,33'),
    bar: b('6,34 58,34') + g('6,14 58,14', '14,14 14,32', '50,14 50,32') + '<path stroke-width="9" d="M21 34h5M38 34h5"/>',
  };
  return { ...moves, ...gear };
})();
// Purely decorative: the name always stands next to it, so screen readers skip it.
const picto = (id, size = 36) => (PICTOS[id] ? `<svg class="picto" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PICTOS[id]}</svg>` : '');
if (typeof module !== 'undefined') module.exports = { PICTOS, picto };
