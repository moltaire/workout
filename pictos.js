/* Pictograms, drawn in the current text colour so they fit every scheme.
   One per movement group (keys of CATALOG.LADDERS) and one per piece of equipment (keys of CATALOG.EQUIPMENT),
   plus some exercises (by id) that look nothing like their group.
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
    dbPress: g(floor) + h(27, 16) + b('27,26 27,38 20,55', '27,38 34,55', '27,27 18,39', '27,27 40,24 44,13') + bell(45, 9),
    dip: g(floor, '18,41 18,58', '46,41 46,58') + h(32, 10) + b('18,38 22,21 42,21 46,38', '32,21 32,34 25,52', '32,34 39,52'),
    ringRow: g(floor, '26,4 26,14', ring(26, 18)) + h(11, 31) + b('20,37 56,54', '20,37 26,22'),
    pullup: g('6,8 58,8') + h(32, 17) + b('20,8 19,21 32,28 45,21 44,8', '32,28 32,42 27,56', '32,42 37,56'),
    dbRow: g(floor, '4,40 17,40', '8,40 8,58') + h(18, 16) + b('27,23 49,26 49,54', '27,23 13,36', '29,24 34,38') + bell(34, 42),
    bandPull: g(floor, '27,41 53,48') + h(20, 20) + b('20,30 20,53 53,53 53,44', '20,31 9,40 25,41'),
    floorPull: g(floor) + h(18, 37) + '<path d="M5 47L23 48.5Q37 60 59 47"/>',
    squat: g(floor) + h(25, 11) + b('28,21 40,38 19,40 28,54', '28,22 10,25'),
    dbSquat: g(floor) + h(29, 11) + b('32,21 43,38 23,41 32,54', '32,22 26,31 17,27') + '<path stroke-width="4" d="M14 20v14M10 20h8M10 34h8"/>',
    hinge: g(floor) + h(9, 49) + b('18,50 34,34 48,29 48,54') + g('31,24 31,12', '26,17 31,12 36,17'),
    dbHinge: g(floor) + h(11, 19) + b('20,24 43,24 41,40 43,54', '21,24 23,40') + bell(23, 44),
    front: g(floor) + h(10, 30) + b('18,36 57,52', '18,36 18,53 8,53'),
    side: g(floor) + h(10, 29) + b('19,34 57,53', '19,10 19,53 10,53'),
    crunch: g(floor) + h(13, 40) + b('21,45 38,53 46,36 54,54'),
    legRaise: g(floor) + h(10, 49) + b('19,52 38,52 48,20'),
  };
  // Exercises that look too different from the rest of their group.
  const own = {
    'db-floor-press': g(floor) + h(9, 50) + b('18,52 38,52 47,37 54,54', '23,51 23,36') + bell(23, 32),
    'band-pull-apart': g(floor, '14,26 32,33 50,26') + h(32, 9) + b('32,19 32,36 25,55', '32,36 39,55', '14,26 32,20 50,26'),
    'band-pulldown': g(floor, '56,4 56,58', '39,28 55,8') + h(21, 19) + b('21,29 21,44 28,54 10,54', '21,30 32,39 38,28'),
    'step-up': g(floor, '37,58 37,45 59,45 59,58') + h(32, 9) + b('32,19 32,34 46,33 46,42', '32,34 23,55', '32,20 21,31'),
    'db-single-rdl': g(floor) + h(10, 26) + b('19,29 38,30 60,22', '38,30 37,54', '20,29 21,42') + bell(21, 46),
    'wall-handstand': g(floor, '56,4 56,58') + h(33, 47) + b('41,54 42,34 50,8'),
    'back-lunge': g(floor, '42,24 58,24', '52,18 58,24 52,30') + h(28, 9) + b('28,19 28,36 13,37 13,54', '28,36 37,53 54,53'),
    'split-squat': g(floor) + h(30, 9) + b('30,19 30,36 15,38 15,54', '30,36 37,51 53,54'),
    'bulgarian-split-squat': g(floor, '46,58 46,46 60,46 60,58') + h(30, 9) + b('30,19 30,36 15,38 15,54', '30,36 38,51 52,42'),
    'sit-up': g(floor) + h(24, 19) + b('27,29 34,53 46,36 55,54', '27,30 41,33'),
    'v-up': g(floor) + h(15, 21) + b('21,30 33,53 54,20', '21,30 41,28'),
    'dead-bug': g(floor) + h(10, 49) + b('19,52 38,52 40,34 53,34', '38,52 58,48', '23,51 23,28'),
    'hollow-hold': g(floor) + h(14, 43) + b('25,46 38,53 60,43', '25,46 20,27'),
    'reverse-crunch': g(floor) + h(10, 49) + b('19,52 36,49 30,30 46,26'),
    'hanging-leg-raise': g('8,6 56,6') + h(17, 19) + b('33,8 25,29 25,45 49,45'),
  };
  own['handstand-pushup'] = own['wall-handstand'];
  const gear = {
    chair: b('18,6 18,56', '18,34 46,34 46,56'),
    dumbbell: b('20,32 44,32', '18,20 18,44', '46,20 46,44', '10,26 10,38', '54,26 54,38'),
    band: '<rect x="7" y="22" width="50" height="20" rx="10"/>',
    bandDoor: g(door) + '<path d="M32 8v8M27 16h10v32a5 5 0 0 1-10 0z"/>',
    ringsDoor: g(door) + '<path stroke-width="4" d="M24 7v22M40 7v22"/><g stroke-width="4">' + ring(24, 34, 5) + ring(40, 34, 5) + '</g>',
    ringsFree: g('6,6 58,6') + b('20,7 20,34', '44,7 44,34') + ring(20, 43, 8) + ring(44, 43, 8),
    dipBars: g('12,24 12,52', '40,24 40,52', '24,36 24,58', '52,36 52,58') + b('6,20 46,20', '18,33 58,33'),
    bar: b('6,34 58,34') + g('6,14 58,14', '14,14 14,32', '50,14 50,32') + '<path stroke-width="9" d="M21 34h5M38 34h5"/>',
  };
  return { ...moves, ...own, ...gear };
})();
const pictoOf = x => (PICTOS[x.id] ? x.id : x.ladder);
// Purely decorative: the name always stands next to it, so screen readers skip it.
const picto = (id, size = 36) => (PICTOS[id] ? `<svg class="picto" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PICTOS[id]}</svg>` : '');
if (typeof module !== 'undefined') module.exports = { PICTOS, picto, pictoOf };
