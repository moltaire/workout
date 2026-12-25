/* Engine tests. Run `node tests.js`, or open tests.html in a browser. */
const RESULTS = [];
{
  const E = typeof Engine !== 'undefined' ? Engine : require('./engine.js');
  const C = typeof CATALOG !== 'undefined' ? CATALOG : require('./catalog.js');
  const DAY = 86400000, T0 = Date.UTC(2026, 0, 5, 12);
  const test = (name, fn) => { try { fn(); RESULTS.push([true, name]); } catch (e) { RESULTS.push([false, name, e.message]); } };
  const eq = (a, b, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw Error(`${m} got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`); };
  const ok = (v, m) => { if (!v) throw Error(m); };
  const S = (over = {}) => ({ settings: { length: 20, finisher: true, jumps: true, setup: 'home', kgStep: 2, ...over }, setups: JSON.parse(JSON.stringify(C.SETUPS)), vetoes: [], paused: [], overrides: [], log: [] });
  const item = (ex, sets, target, more = {}) => ({ ex, sets, target, effort: null, status: 'done', planned: sets.length, kgStep: 2, next: null, prev: null, ...more });
  const sess = (day, ...items) => ({ id: 's' + day, start: T0 + day * DAY - 1200e3, end: T0 + day * DAY, est: 1200, complete: true, items });
  const names = p => p.items.map(i => i.ex);
  const slots = p => p.items.map(i => E.EX[i.ex].slot);
  // Runs a planned workout to the end; `reps` decides each set.
  const run = (state, p, now, reps = i => i.target + (E.isLast(i) ? 2 : 0)) => {
    const w = E.start(p, now, 'w' + now);
    let guard = 0;
    while (E.step(w).t !== 'wrap' && guard++ < 300) {
      const s = E.step(w);
      if (s.t === 'set') { now += E.EX[w.items[s.item].ex].work * 1000; E.logSet(w, reps(w.items[s.item]), now); }
      else { now += s.dur * 1000; E.tick(w, now); }
    }
    ok(guard < 300, 'workout never ended');
    return E.finish(w, now);
  };

  /* calendar */
  test('the calendar puts workouts on the right day, weeks start on Monday', () => {
    const at = (...d) => ({ id: d.join('-'), end: +new Date(...d) });
    const s = { log: [at(2026, 11, 1, 0, 5), at(2026, 11, 31, 23, 55), at(2026, 11, 22, 8), at(2026, 11, 22, 19), at(2027, 0, 1, 9), at(2025, 11, 22, 9)] };
    const { lead, days } = E.month(s, 2026, 11);
    eq([lead, days.length, days[0].length, days[21].length, days[30].length, days.flat().length], [1, 31, 1, 2, 1, 4]);
  });
  test('the calendar adds up breathing per day', () => {
    const at = (...d) => +new Date(...d), s = { log: [], breaths: [{ at: at(2026, 11, 3, 8), secs: 60 }, { at: at(2026, 11, 3, 22), secs: 45 }, { at: at(2026, 10, 30, 9), secs: 300 }] };
    const { air } = E.month(s, 2026, 11); eq([air.length, air[2], air.reduce((a, b) => a + b, 0)], [31, 105, 105]);
    eq(E.month({ log: [] }, 2026, 11).air.length, 31);
  });
  test('the calendar knows leap years and months that start on a Sunday or Monday', () => {
    const m = (y, k) => { const { lead, days } = E.month({ log: [] }, y, k); return [lead, days.length]; };
    eq([m(2028, 1), m(2027, 1), m(2026, 10), m(2027, 7)], [[1, 29], [0, 28], [6, 30], [6, 31]]);
  });

  /* breathing */
  test('even breathing fills for 5 seconds and empties for 5', () => {
    const at = t => { const { part, level } = E.breathAt(C.BREATHS.even.parts, t); return [part, +level.toFixed(3)]; };
    eq([0, 2.5, 5, 7.5, 10, 612.5].map(at), [[0, 0], [0, .5], [2, 1], [2, .5], [0, 0], [0, .5]]);
  });
  test('box breathing stands still during both holds', () => {
    const at = t => { const { part, level } = E.breathAt(C.BREATHS.box.parts, t); return [part, +level.toFixed(3)]; };
    eq([2, 4, 6, 7.99, 10, 12, 15.99, 16].map(at), [[0, .5], [1, 1], [1, 1], [1, 1], [2, .5], [3, 0], [3, 0], [0, 0]]);
  });
  test('a timed round of breathing ends with a whole breath, at most one breath late', () => {
    eq([2, 5, 10].map(m => E.wholeBreaths(C.BREATHS.even.parts, m * 60)), [120, 300, 600]);
    eq([2, 5, 10].map(m => E.wholeBreaths(C.BREATHS.box.parts, m * 60)), [128, 304, 608]);
    eq([E.wholeBreaths([5, 0, 5, 0], 47.3), E.wholeBreaths([5, 0, 5, 0], 40.02), E.wholeBreaths([5, 0, 5, 0], .01)], [50, 40, 10]);     // what is left after a break
  });
  test('the sea swells with the breath, never goes silent, and loops without a click', () => {
    for (const b of Object.values(C.BREATHS)) {
      const rate = 8000, one = b.parts.reduce((x, y) => x + y, 0), [left, right] = E.sea(b.parts, rate);
      eq([left.length, right.length], [one * 3 * rate, one * 3 * rate]);
      const loud = Array.from({ length: one }, (_, s) => { let sum = 0; for (let w = 0; w < 3; w++) for (let i = 0; i < rate; i++) sum += left[(w * one + s) * rate + i] ** 2; return Math.sqrt(sum / rate / 3); });
      const top = loud.indexOf(Math.max(...loud)), quiet = Math.min(...loud);
      ok(Math.abs(top + .5 - b.parts[0]) <= 1, `${b.name}: loudest at ${top}`);
      ok(quiet > .2 && loud[top] / quiet < 4.5, `${b.name}: ${loud.map(x => x.toFixed(2))}`);
      let step = 0; for (let i = 1; i < left.length; i++) step = Math.max(step, Math.abs(left[i] - left[i - 1]));
      ok(Math.abs(left[0] - left[left.length - 1]) <= step && left.every(v => Math.abs(v) < 12), `${b.name}: click or peak`);
    }
  });
  test('the breathing screen never jumps', () => {
    for (const b of Object.values(C.BREATHS)) for (let t = 0, was = 0; t < 400; t += 1 / 60) {
      const { level } = E.breathAt(b.parts, t); ok(level >= 0 && level <= 1 && Math.abs(level - was) < .015, `${b.name} at ${t}`); was = level;
    }
  });

  /* planning */
  test('20 min covers push, pull, legs and core', () => {
    const p = E.plan(S(), T0);
    eq(slots(p), ['push', 'pull', 'legs', 'core']);
    eq(p.pairs[0].rounds, 3);
  });
  for (const len of E.LENGTHS) for (const setup of ['home', 'travel']) for (const finisher of [true, false])
    test(`${len} min, ${setup}, finisher ${finisher ? 'on' : 'off'} fits the time for 12 sessions`, () => {
      const s = S({ length: len, setup, finisher });
      for (let d = 0; d < 12; d++) {
        const p = E.plan(s, T0 + d * 3 * DAY);
        ok(p.est <= len * 60 + 45, `session ${d}: ${p.est}s, rest ${p.rest}`);
        ok(p.est >= len * 60 * 0.7, `session ${d} too short: ${p.est}s`);
        eq(new Set(names(p)).size, p.items.length, 'duplicates');
        eq(p.missing, []);
        s.log.push(run(s, p, T0 + d * 3 * DAY));
      }
    });
  test('only equipment from the setup is used', () => {
    const p = E.plan(S({ setup: 'travel', length: 40 }), T0);
    ok(names(p).every(id => !E.EX[id].needs.length), names(p).join());
    ok(p.stopgap, 'stopgap pulling should be flagged');
  });
  test('home prefers ring rows and never uses the floor stopgap', () => {
    const s = S(); let rings = 0;
    for (let d = 0; d < 9; d++) { const p = E.plan(s, T0 + d * 2 * DAY); ok(!p.stopgap); rings += names(p).some(n => n.startsWith('ring-row')); s.log.push(run(s, p, T0 + d * 2 * DAY)); }
    eq(rings, 6);
  });
  test('legs alternate between squat and hinge', () => {
    const s = S(), seen = [];
    for (let d = 0; d < 4; d++) { const p = E.plan(s, T0 + d * 2 * DAY); seen.push(E.EX[p.items[2].ex].pattern); s.log.push(run(s, p, T0 + d * 2 * DAY)); }
    eq(seen, ['squat', 'hinge', 'squat', 'hinge']);
  });
  test('vetoed and paused exercises never appear', () => {
    const s = S(); s.vetoes = ['pushup']; s.paused = ['ring-row-high'];
    const n = names(E.plan(s, T0));
    ok(!n.includes('pushup') && !n.includes('ring-row-high'), n.join()); ok(n.includes('chair-pushup'), n.join());
  });
  test('pain also blocks harder versions, not easier ones', () => {
    const s = S(); s.paused = ['chair-pushup'];
    const n = E.usable(s, s.setups.home.has).filter(x => x.ladder === 'pushup').map(x => x.id);
    eq(n, ['wall-pushup', 'knee-pushup']); eq(E.plan(s, T0).items[0].ex, 'knee-pushup');
  });
  test('an empty slot is reported', () => {
    const s = S({ setup: 'travel' }); s.vetoes = E.rungs('floorPull').map(x => x.id);
    const p = E.plan(s, T0); eq(p.missing, ['pull']); eq(p.items.length, 3);
  });
  test('jumps can be switched off', () => {
    const s = S({ jumps: false });
    for (let i = 0; i < 8; i++) { ok(E.plan(s, T0).moves.every(m => E.MOVES[m].impact === 'low')); s.log.push(sess(i, item('squat', [10, 10], 10))); }
  });

  /* progression */
  const after = (...log) => { const s = S(); s.log = log; return E.progress(s); };
  test('last set at the goal: goal stays', () => eq(after(sess(0, item('pushup', [8, 8, 8], 8))).ex.pushup.target, 8));
  test('last set past the goal: halfway there', () => eq([9, 10, 11].map(n => after(sess(0, item('pushup', [8, 8, n], 8))).ex.pushup.target), [9, 9, 10]));
  test('older workouts: "3+ more" counts as going past the goal', () => eq(after(sess(0, item('pushup', [8, 8, 8], 8, { effort: 2 }))).ex.pushup.target, 9));
  test('target met with nothing left: target stays', () => eq(after(sess(0, item('pushup', [8, 8, 8], 8, { effort: 0 }))).ex.pushup.target, 8));
  test('stopping the first set at the goal does not hide what you can do', () => {
    const p = (...sets) => sess(0, item('pushup', sets, 6, { next: 'diamond-pushup' }));
    eq(after(p(6, 20, 15)).ladder.pushup.rung, E.EX['diamond-pushup'].rung);     // far past the range: up at once
    eq(after(p(6, 13, 12)).ex.pushup.target, 9); eq(after(p(6, 13, 12)).ladder.pushup.rung, E.EX.pushup.rung);
    eq(after(p(6, 12, 9)).ex.pushup.target, 8); eq(after(p(12, 9, 6)).ex.pushup.target, 6);
  });
  test('far past the range with nothing left: no jump', () => eq(after(sess(0, item('pushup', [20, 15], 6, { effort: 0, next: 'diamond-pushup' }))).ladder.pushup.rung, E.EX.pushup.rung));
  test('hold goals stay on round numbers', () => { eq(after(sess(0, item('plank', [32, 36], 20))).ex.plank.target, 30); eq([21, 24, 25, 30].map(n => after(sess(0, item('plank', [20, n], 20))).ex.plank.target), [25, 25, 25, 25]); });
  test('holds: the goal held in every set adds 5 seconds, otherwise it stays', () => { eq([[20, 20, 20], [20, 20, 19], [15, 20, 20]].map(v => after(sess(0, item('plank', v, 20))).ex.plank.target), [25, 20, 20]); });
  test('holds: the top of the range has to be held, not just come next', () => {
    const next = { next: 'long-plank' }, at = v => (d => sess(d, item('plank', [v, v], v, next)));
    const P = after(at(40)(0), at(45)(3)); eq([P.ex.plank.target, P.ex.plank.top, P.ladder.front.rung], [45, 1, E.EX.plank.rung]);
    eq(after(at(45)(0), at(45)(3)).ladder.front.rung, E.EX['long-plank'].rung);
  });
  test('holds have no open last set', () => ok(!E.isLast({ ex: 'plank', planned: 3, sets: [20, 20] }) && E.isLast({ ex: 'pushup', planned: 3, sets: [6, 6] })));
  test('finisher: too long shortens today and next time, within limits', () => {
    const s = S(), p = E.plan(s, T0), id = p.moves[0], w = E.start(p, T0, 'a'), at = () => w.steps.filter(x => x.t === 'fin' && x.id === id).map(x => x.dur);
    w.i = w.steps.findIndex(x => x.t === 'gap'); eq(E.askFin(w), [id]); eq(at(), [40, 40]);
    E.setFeel(w, id, -1); eq(E.askFin(w), []); eq(at(), [40, 30]);
    const k = w.steps.findIndex((x, i) => i > w.i && x.id === id); eq(w.steps[k + 1].dur, 30);
    const log = n => Array.from({ length: n }, (_, d) => ({ ...sess(d), feel: { [id]: -1 } }));
    eq([1, 2, 5].map(n => E.finWork({ log: log(n) })[id]), [30, 20, 20]);
    eq(E.finWork({ log: [{ ...sess(0), feel: { [id]: 1 } }, { ...sess(1), feel: { [id]: 1 } }] })[id], 50);
  });
  test('finisher: other exercises keep their time, old workouts still load', () => { const s = S(); s.log = [sess(0, item('squat', [10, 10], 10))]; ok(E.plan(s, T0 + DAY).moves.length && Object.values(E.plan(s, T0 + DAY).work).every(x => x === 40)); });
  test('target missed: target stays', () => eq(after(sess(0, item('pushup', [8, 7, 6], 8))).ex.pushup.target, 8));
  test('holds go up by 5 seconds', () => eq(after(sess(0, item('hollow-hold', [20, 30], 20))).ex['hollow-hold'].target, 25));
  const top = (d, more) => sess(d, item('pushup', [12, 12, 12], 12, { next: 'diamond-pushup', prev: 'chair-pushup', ...more }));
  test('top of the range once: no change yet', () => eq(after(top(0)).ladder.pushup.rung, E.EX.pushup.rung));
  test('top of the range twice: next rung', () => { const P = after(top(0), top(3)); eq(P.ladder.pushup.rung, E.EX['diamond-pushup'].rung); eq(P.ex['diamond-pushup'].target, 6); });
  test('top of the range at the limit does not count', () => eq(after(top(0, { effort: 0 }), top(3, { effort: 0 })).ladder.pushup.rung, E.EX.pushup.rung));
  test('a break resets the run-up', () => eq(after(top(0), top(20)).ladder.pushup.rung, E.EX.pushup.rung));
  const low = d => sess(d, item('pushup', [5, 4, 3], 6, { prev: 'chair-pushup' }));
  test('below the range once: stays', () => eq(after(low(0)).ladder.pushup.rung, E.EX.pushup.rung));
  test('below the range twice: one rung down', () => eq(after(low(0), low(3)).ladder.pushup.rung, E.EX['chair-pushup'].rung));
  test('skipped, painful and single sets change nothing', () => {
    for (const st of ['skipped', 'pain', 'swapped']) eq(after(sess(0, item('pushup', [3, 3], 6, { status: st }))).ex.pushup, undefined);
    eq(after(sess(0, item('pushup', [3], 6))).ex.pushup.low, 0);
  });
  test('dumbbell exercises gain weight, not a rung', () => {
    const d = n => sess(n, item('db-row', [15, 15, 15], 15, { kg: 12 }));
    const r = after(d(0), d(3)).ex['db-row']; eq([r.kg, r.target], [14, 8]);
  });
  test('after 14 days the target restarts low on the same rung', () => {
    const s = S(); s.log = [sess(0, item('pushup', [10, 10, 10], 10))];
    const i = E.plan(s, T0 + 15 * DAY).items[0]; eq([i.ex, i.target], ['pushup', 6]);
  });
  const weekly = every => { const s = S(); for (let k = 0; k < 40; k++) { const t = T0 + k * every * DAY, p = E.plan(s, t); if (k) ok(p.items.every(i => i.note !== 'Easing back in.'), `workout ${k}`); s.log.push(run(s, p, t)); } };
  for (const every of [2, 3, 4, 5, 7]) test(`training every ${every} days is never treated as a break`, () => weekly(every));
  const trained = () => { const s = S(); for (let k = 0; k < 12; k++) s.log.push(run(s, E.plan(s, T0 + k * 3 * DAY), T0 + k * 3 * DAY)); return s; };
  const later = (s, days) => s.log[s.log.length - 1].end + days * DAY;
  test('after a break every ladder starts low once, also those that come up later', () => {
    const s = trained();
    for (let k = 0, t = later(s, 20); k < 3; k++, t += 3 * DAY) {
      const seen = s.log.slice(12).flatMap(x => x.items.map(i => E.EX[i.ex].ladder)), p = E.plan(s, t);
      for (const i of p.items) if (!seen.includes(E.EX[i.ex].ladder)) eq(i.target, E.EX[i.ex].range[0], i.ex);
      s.log.push(run(s, p, t));
    }
  });
  test('one ladder left out for over 9 weeks starts low again', () => {
    const s = S(); s.log = [sess(0, item('pushup', [10, 10, 10], 10))];
    for (let d = 5; d < 65; d += 5) s.log.push(sess(d, item('squat', [12, 12], 12)));
    const p = E.plan(s, T0 + 65 * DAY); eq(p.away < 14, true); eq(p.items[0].target, 6);
    s.log = s.log.filter(x => x.end < T0 + 50 * DAY); ok(E.plan(s, T0 + 50 * DAY).items[0].target > 6);
  });
  test('4 weeks off: two sets each, no finisher, no open last set', () => {
    for (const length of E.LENGTHS) {
      const s = trained(); s.settings.length = length;
      eq(E.plan(s, later(s, 27)).light, false);
      const p = E.plan(s, later(s, 28)); eq([p.light, p.down, p.fin], [true, false, 0]);
      ok(p.items.every(i => i.planned === 2 && i.light && !E.isLast({ ...i, sets: [6] })));
      ok(p.est < length * 60, 'shorter');
    }
  });
  test('12 weeks off: one level easier, only for the first workout', () => {
    const s = trained(), was = E.progress(s).ladder.pushup.rung, a = E.plan(s, later(s, 60)), b = E.plan(s, later(s, 84));
    const rung = p => E.EX[p.items[0].ex].rung; eq(rung(b), rung(a) - 1);
    s.log.push(run(s, b, later(s, 84))); eq(E.progress(s).ladder.pushup.rung, was);
    const c = E.plan(s, later(s, 3)); eq([c.light, c.items[0].planned], [false, 3]);
  });
  test('a level picked during the break stays', () => {
    const s = trained(); s.overrides = [{ at: later(s, 90), ex: 'pushup' }];
    eq(E.plan(s, later(s, 100)).items[0].ex, 'pushup');
  });
  test('the comeback workout changes neither level nor weight', () => {
    const s = S(); s.log = [sess(0, item('db-row', [10, 10, 10], 10, { kg: 12 }), item('pushup', [10, 10, 10], 10))];
    const p = E.plan(s, T0 + 40 * DAY), k = 1; E.swapPlanned(s, p, k, 'db-row', T0 + 40 * DAY);
    eq([p.items[k].kg, p.items[k].light], [10, true]);
    s.log.push(run(s, p, T0 + 40 * DAY, () => 3));
    const P = E.progress(s); eq([P.ex['db-row'].kg, P.ex['db-row'].low, P.ex['db-row'].target], [12, 0, 8]);
    ok(E.review(s, s.log[1]).every(r => r.change.dir === 0 && r.versus === null));
  });
  test('train as usual keeps the normal workout, goals still low', () => {
    const s = trained(), p = E.plan(s, later(s, 90), { usual: true });
    eq([p.light, p.down, p.items[0].planned, p.fin], [false, false, 3, 4]);
    ok(p.items.every(i => !i.light && i.target === E.EX[i.ex].range[0]));
  });
  test('travel keeps the home level', () => {
    const s = S({ setup: 'travel' }); s.overrides = [{ at: 1, ex: 'chair-pushup' }];
    const p = E.plan(s, T0); eq(p.items[0].ex, 'knee-pushup'); eq(p.items[0].next, 'pushup');
    s.log.push(run(s, p, T0)); s.settings.setup = 'home';
    eq(E.plan(s, T0 + 2 * DAY).items[0].ex, 'chair-pushup');
  });
  test('travel can move the ladder up', () => {
    const s = S({ setup: 'travel' }); s.overrides = [{ at: 1, ex: 'chair-pushup' }];
    for (let d = 0; d < 2; d++) s.log.push(run(s, E.plan(s, T0 + d * 3 * DAY), T0 + d * 3 * DAY, i => E.EX[i.ex].range[1]));
    eq(E.progress(s).ladder.pushup.rung, E.EX.pushup.rung);
  });
  test('a level set by hand wins over earlier sessions', () => {
    const s = S(); s.log = [top(0), top(3)]; s.overrides = [{ at: T0 + 4 * DAY, ex: 'knee-pushup' }];
    eq(E.progress(s).ladder.pushup.rung, E.EX['knee-pushup'].rung);
  });

  const warm = s => E.start(E.plan(s, T0), T0, 'a').steps.filter(x => x.t === 'warm'), ids = l => l.map(x => x.id);
  test('warm-up: get moving, then an easy move for legs, push and pull', () => {
    eq(ids(warm(S())), ['jumping-jack', 'easy-squat', 'knee-pushup', 'superman']);
    eq(ids(warm(S({ length: 40 }))), ['jumping-jack', 'arm-circles', 'cat-cow', 'easy-squat', 'knee-pushup', 'superman']);
    for (const length of E.LENGTHS) { const w = warm(S({ length })); eq(w.map(x => x.dur), w.map(() => 30)); eq(w.length * 30, length > 30 ? 180 : 120); }
    eq(warm(S({ jumps: false }))[0].id, 'march');
  });
  test('warm-up: never the exercise itself, never as hard as your level, always doable', () => {
    for (const x of Object.values(E.EX)) for (const level of ['wall-pushup', 'knee-pushup', 'pushup', 'archer-pushup']) for (const setup of ['home', 'travel']) {
      const s = S({ setup }); s.overrides = [{ at: T0 - DAY, ex: level }];
      const P = E.progress(s), p = E.plan(s, T0), k = Math.max(0, p.items.findIndex(i => E.EX[i.ex].slot === x.slot));
      if (!p.items.some(i => i.ex === x.id)) E.swapPlanned(s, p, k, x.id, T0);
      const m = p.warmup.find(m => m.to === x.id), y = m && E.EX[m.id], first = k < 2 || p.items.findIndex(i => E.EX[i.ex].slot === 'legs') === k;
      if (!m) ok(x.id === 'wall-pushup' || !first || (x.slot === 'pull' && p.warmup.some(m => m.id === 'cat-cow')), `${x.id} at ${level}: nothing`);
      else ok(m.id !== x.id && (E.MOVES[m.id] || (y.needs.every(n => s.setups[setup].has.includes(n)) && (y.rung === 0 || y.rung < P.ladder[y.ladder].rung) && (y.ladder !== x.ladder || y.rung < x.rung))), `${x.id} at ${level}: ${m.id}`);
      ok(p.warmup.length === 4 && p.warmup.filter(m => E.MOVES[m.id] && E.MOVES[m.id].role === 'move').length === 1, `${x.id} at ${level}: ${ids(p.warmup)}`);
      eq(new Set(ids(p.warmup)).size, p.warmup.length);
    }
  });
  test('warm-up: every leg exercise gets an easy leg move, at every length', () => {
    for (const length of E.LENGTHS) for (const x of Object.values(E.EX).filter(x => x.slot === 'legs' && !x.load)) for (const days of [0, 1]) {
      const s = S({ length }); s.overrides = [{ at: T0 - 9 * DAY, ex: x.id }];
      if (days) s.log = [sess(-2, item('squat', [10, 10], 10))];                // the next workout is a hip day
      const p = E.plan(s, T0), leg = p.items.find(i => E.EX[i.ex].slot === 'legs').ex, m = p.warmup.find(m => m.to === leg);
      ok(m && m.easy && m.id === (E.EX[leg].pattern === 'hinge' && leg !== 'glute-bridge' ? 'glute-bridge' : 'easy-squat'), `${leg} at ${length}: ${m && m.id}`);
    }
  });
  test('warm-up: a beginner gets arm circles where nothing easier exists, not a second jumping move', () => {
    const s = S({ setup: 'travel' }); s.overrides = [{ at: T0 - DAY, ex: 'wall-pushup' }];
    eq(ids(warm(s)), ['jumping-jack', 'arm-circles', 'easy-squat', 'cat-cow']);
  });
  test('warm-up: follows a swapped exercise, but keeps moves you picked yourself', () => {
    const s = S({ setup: 'travel' }); s.overrides = [{ at: T0 - DAY, ex: 'wall-pushup' }];
    const p = E.plan(s, T0); ok(!p.warmup.some(m => m.to === 'wall-pushup'));
    E.swapPlanned(s, p, 0, 'pike-pushup', T0); eq(p.warmup.find(m => m.to === 'pike-pushup').id, 'wall-pushup');
    E.swapPlannedMove(s, p, 'warm', 0, { id: 'march', role: 'move' }); E.swapPlanned(s, p, 0, 'pushup', T0);
    eq([p.warmup[0].id, p.warmup.find(m => m.to === 'pushup').id], ['march', 'wall-pushup']);
  });
  test('warm-up: pike push-ups start with knee push-ups', () => {
    const s = S(); s.overrides = [{ at: T0 - DAY, ex: 'diamond-pushup' }];
    const m = E.swapPlanned(s, E.plan(s, T0), 0, 'pike-pushup', T0).warmup.find(m => m.to === 'pike-pushup'); eq([m.id, m.to, m.easy], ['knee-pushup', 'pike-pushup', true]);
  });
  test('warm-up: hidden moves and jumps stay out, whatever is hidden', () => {
    const s = S(); s.vetoes = ['jumping-jack']; eq(warm(s)[0].id, 'high-knees');
    s.vetoes = ['jumping-jack', 'high-knees', 'arm-circles', 'knee-pushup', 'superman']; ok(!ids(warm(s)).some(id => s.vetoes.includes(id)) && warm(s).length === 4);
    s.vetoes = [...C.WARMUP, ...C.FINISHERS].map(m => m.id); const w = E.start(E.plan(s, T0), T0, 'a'); ok(ids(w.steps.filter(x => x.t === 'warm')).every(id => E.EX[id]) && !w.steps.some(x => x.t === 'fin'));
    const calm = S({ jumps: false }), p = E.plan(calm, T0); for (const [kind, list] of [['warm', p.warmup], ['fin', p.moves.map(id => ({ id }))]]) ok(E.otherMoves(calm, 'home', kind, list, 0).every(m => !E.MOVES[m.id] || E.MOVES[m.id].impact === 'low'));
  });
  test('jumping jacks are a warm-up, not a finisher', () => ok(!C.FINISHERS.some(m => m.id === 'jumping-jack') && C.WARMUP[0].id === 'jumping-jack'));
  test('swap before the workout: one place changes, the rest stays', () => {
    const s = S(), p = E.plan(s, T0), was = ids(p.warmup), fin = p.moves.map(id => ({ id }));
    E.swapPlannedMove(s, p, 'warm', 0, E.otherMoves(s, p.setup, 'warm', p.warmup, 0).find(m => m.id === 'march')); eq(ids(p.warmup), ['march', ...was.slice(1)]);
    const m = E.otherMoves(s, p.setup, 'fin', fin, 1); ok(!m.some(x => p.moves.includes(x.id))); E.swapPlannedMove(s, p, 'fin', 1, m[0]);
    eq(p.moves, [fin[0].id, m[0].id]); const w = E.start(p, T0, 'a'); eq(w.steps.filter(x => x.t === 'fin').map(x => [x.id, x.dur]), [0, 1, 0, 1].map(k => [p.moves[k], 40]));
  });
  test('swap during the workout: this round and later ones, and the timer starts over', () => {
    const s = S(), w = E.start(E.plan(s, T0), T0, 'a'), fin = () => w.steps.filter(x => x.t === 'fin').map(x => x.id), [a, b] = fin();
    w.i = w.steps.findIndex(x => x.t === 'fin') + 4; w.timer = { end: T0 + 5000, left: null }; s.log = [{ ...sess(0), feel: { burpee: -1 } }];
    E.swapMove(s, w, { id: 'burpee' }, T0); eq(fin(), [a, b, 'burpee', b]); eq([E.step(w).dur, E.left(w, T0), w.steps[w.i + 1].dur], [30, 30000, 30]);
    w.timer.left = 4000; E.swapMove(s, w, { id: 'squat-jump' }, T0); eq(w.timer.left, 40000);
    const v = E.start(E.plan(s, T0), T0, 'b'); v.i = 2; ok(E.step(v).easy); E.swapMove(s, v, { id: 'march', role: 'move' }, T0); ok(!E.step(v).easy && E.step(v).id === 'march');
  });
  test('hide during the workout: the next best takes over, and it ends well if nothing is left', () => {
    const s = S(), w = E.start(E.plan(s, T0), T0, 'a'); s.vetoes = ['jumping-jack']; E.hideMove(s, w, T0); eq(E.step(w).id, 'high-knees');
    s.settings.jumps = false; s.vetoes.push('high-knees'); E.hideMove(s, w, T0); eq(E.step(w).id, 'march');
    w.i = w.steps.findIndex(x => x.t === 'fin'); const other = w.steps[w.i + 2].id;
    for (let n = 0; n < 9 && E.step(w).t === 'fin'; n++) { s.vetoes.push(E.step(w).id); E.hideMove(s, w, T0); ok(E.step(w).t === 'wrap' || !s.vetoes.includes(E.step(w).id)); }
    eq(E.step(w).t, 'wrap'); ok(s.vetoes.includes(other));
  });
  test('names in a sentence keep their capitals where needed', () => {
    eq(['pushup', 'ytw', 'v-up', 'bulgarian-split-squat', 'db-rdl'].map(id => E.low(E.EX[id].name)), ['push-up', 'Y-T-W raise', 'V-up', 'Bulgarian split squat', 'dumbbell Romanian deadlift']);
  });


  const at = (has, over) => { const s = S({ setup: 'p', ...over }); s.setups.p = { name: 'P', has }; return s; };
  test('free rings unlock the ring rows', () => {
    const s = at(['ringsFree']), ids = E.usable(s, E.setupOf(s).has).map(x => x.id);
    ok(ids.includes('ring-row-high') && ids.includes('ring-row-archer')); eq(E.EX[E.plan(s, T0).items[1].ex].ladder, 'ringRow');
    eq(s.setups.p.has, ['ringsFree']);
  });
  test('dips take turns with push-ups, only where there are dip bars', () => {
    const used = has => { const s = at(has), out = []; for (let d = 0; d < 6; d++) { const p = E.plan(s, T0 + d * 2 * 864e5); out.push(E.EX[p.items[0].ex].ladder); s.log.push({ id: 'd' + d, start: T0 + d * 1728e5, end: T0 + d * 1728e5 + 1e6, items: p.items.map(i => ({ ...i, sets: [i.target, i.target], status: 'done', effort: 1 })) }); } return out; };
    ok(used(['dipBars']).includes('dip') && used(['dipBars']).includes('pushup')); ok(!used([]).includes('dip'));
  });
  test('every piece of equipment unlocks something', () => {
    const count = has => { const s = at(has); return E.usable(s, E.setupOf(s).has).length; }, all = Object.keys(C.EQUIPMENT);
    all.forEach(e => ok(count(e === 'bandDoor' ? ['band', e] : [e]) > count(e === 'bandDoor' ? ['band'] : []), e));
  });

  /* review after a workout */
  const rev = (...log) => { const s = S(); s.log = log; return E.review(s, log[log.length - 1])[0]; };
  test('review: more reps next time', () => eq(rev(sess(0, item('pushup', [8, 8, 10], 8))).change, { dir: 1, label: '+1 rep' }));
  test('review: seconds for holds', () => eq(rev(sess(0, item('hollow-hold', [20, 40], 20))).change, { dir: 1, label: '+10 s' }));
  test('review: target missed is the same, not down', () => eq(rev(sess(0, item('pushup', [8, 7, 6], 8))).change.dir, 0));
  test('review: level up names the next exercise', () => eq(rev(top(0), top(3)).change, { dir: 1, label: 'Level up', to: 'diamond-pushup' }));
  test('review: one session away from a level up', () => eq(rev(top(0)).change, { dir: 0, label: 'Nearly' }));
  test('review: step down', () => eq(rev(low(0), low(3)).change, { dir: -1, label: 'Step down', to: 'chair-pushup' }));
  test('review: dropping below the range lowers the target', () => eq(rev(sess(0, item('pushup', [5, 5, 4], 9))).change, { dir: -1, label: '−3 reps' }));
  test('review: weight up and down', () => {
    const d = (n, sets, kg) => sess(n, item('db-row', sets, 8, { kg }));
    eq(rev(d(0, [15, 15], 12), d(3, [15, 15], 12)).change.label, '+2 kg'); eq(rev(d(0, [5, 5], 12), d(3, [5, 5], 12)).change.label, '−2 kg');
  });
  test('review: compares with last time only when fair', () => {
    const p = (d, sets, kg) => sess(d, item('db-row', sets, 8, { kg }));
    eq(rev(p(0, [8, 8], 10)).versus, null); eq(rev(p(0, [8, 8], 10), p(3, [10, 9], 10)).versus, 3);
    eq(rev(p(0, [8, 8], 10), p(3, [8, 8, 8], 10)).versus, null); eq(rev(p(0, [8, 8], 10), p(3, [8, 8], 12)).versus, null);
  });
  test('review: an old session shows what changed then', () => { const s = S(); s.log = [sess(0, item('pushup', [8, 10], 8)), sess(3, item('pushup', [9, 9], 9))]; eq(E.review(s, s.log[0])[0].note, 'Up to 9 reps.'); });
  test('review: stopped by pain changes nothing', () => eq(rev(sess(0, item('pushup', [12, 12], 8, { status: 'pain' }))).change.dir, 0));

  /* colours */
  const { THEMES: TH, themeColours: tc } = typeof themeColours !== 'undefined' ? { THEMES, themeColours } : require('./themes.js');
  const lum = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  for (const id in TH) test(`${TH[id].name}: all text is readable (4.5:1)`, () => {
    for (const ph of ['', 'work', 'rest']) {
      const c = tc(id, ph), bad = [];
      for (const [f, b] of [['text', 'bg'], ['text', 'card'], ['text', 'sheet'], ['text', 'line'], ['dim', 'bg'], ['dim', 'card'], ['dim', 'sheet'], ['on', 'main'], ['main', 'bg'], ['main', 'card'], ['main', 'sheet'], ['warn', 'bg'], ['warn', 'card'], ['warn', 'sheet']])
        if (ratio(c[f], c[b]) < 4.5) bad.push(`${ph || 'normal'} ${f}/${b} ${ratio(c[f], c[b]).toFixed(1)}`);
      ok(!bad.length, bad.join(', '));
    }
  });

  for (const id in TH) test(`${TH[id].name}: set blocks stand out (3:1)`, () => {
    const c = tc(id, '');
    for (const k of ['main', 'grow']) ok(ratio(c[k], c.card) >= 3, `${k} ${ratio(c[k], c.card).toFixed(1)}`);
  });

  /* demo */
  const demo = typeof demoState !== 'undefined' ? demoState : require('./demo.js').demoState;
  test('demo: a believable month of workouts', () => {
    const s = demo({ ...S(), settings: { ...S().settings } }, T0);
    ok(s.log.length >= 12 && s.log.every(x => x.complete), 'incomplete workouts');
    ok(s.log.every((x, i) => x.end < T0 && (!i || x.start > s.log[i - 1].end)), 'out of order');
    ok(Object.values(E.weekSets(s, T0)).every(n => n >= 4), 'a thin week');
    ok(Object.values(E.progress(s).ladder).some(l => l.rung > 0), 'no progress');
  });

  /* running */
  test('only the last set is open-ended', () => {
    const w = E.start(E.plan(S(), T0), T0, 'a'), seen = []; let n = T0;
    while (E.step(w).t !== 'wrap') { const s = E.step(w); if (s.t === 'set') { if (s.item === 0) seen.push(E.isLast(w.items[0])); E.logSet(w, 8, n); } else { n += s.dur * 1000; E.tick(w, n); } }
    eq(seen, [false, false, true]);
  });
  test('a full workout is logged as complete', () => {
    const s = S(), r = run(s, E.plan(s, T0), T0);
    ok(r.complete); eq(r.items.map(i => i.sets.length), [3, 3, 2, 2]); ok(r.items.every(i => i.status === 'done')); ok(r.fin >= 3);
  });
  const toSet = w => { let n = w.start; while (E.step(w).t !== 'set') { n += E.step(w).dur * 1000; E.tick(w, n); } return n; };
  test('skipping drops the rest of that exercise only', () => {
    const w = E.start(E.plan(S(), T0), T0, 'a'); const n = toSet(w); const k = E.step(w).item;
    E.drop(w, k, 'skipped', n);
    ok(E.step(w).t === 'set' && E.step(w).item !== k); ok(!w.steps.slice(w.i).some(x => x.t === 'set' && x.item === k && w.items[k].status === 'open'));
  });
  test('swapping keeps the remaining sets', () => {
    const s = S(), w = E.start(E.plan(s, T0), T0, 'a'); const n = toSet(w); const k = E.step(w).item;
    E.logSet(w, 8, n); E.tick(w, n + 60e3); E.logSet(w, 8, n + 70e3); E.tick(w, n + 130e3);
    eq(E.step(w).item, k); const alt = E.alternatives(s, w, k)[0].x.id; E.swap(s, w, k, alt, n + 131e3);
    const it = w.items[E.step(w).item]; eq([it.ex, it.planned, w.items[k].status], [alt, 2, 'swapped']);
  });
  test('alternatives start with the easier version and suit the setup', () => {
    const s = S({ setup: 'travel' }), p = E.plan(s, T0), a = E.alternatives(s, p, 0);
    eq([a[0].x.id, a[0].tag], ['knee-pushup', 'easier']); ok(a.every(x => !x.x.needs.length && x.x.slot === 'push'));
  });
  test('a long absence pauses instead of racing ahead', () => {
    const w = E.start(E.plan(S(), T0), T0, 'a'); E.tick(w, T0 + 3600e3); eq(w.i, 1); ok(w.timer.left > 0);
    E.resume(w, T0 + 3601e3); eq(E.left(w, T0 + 3601e3), 30000);
  });
  test('a short lock catches up exactly', () => {
    const w = E.start(E.plan(S(), T0), T0, 'a'); E.tick(w, T0 + 40e3); eq(w.i, 1); eq(E.left(w, T0 + 40e3), 20000);
  });
  test('leaving before any set logs nothing', () => eq(E.finish(E.start(E.plan(S(), T0), T0, 'a'), T0 + 5e3), null));
  test('ending early keeps finished sets', () => {
    const w = E.start(E.plan(S(), T0), T0, 'a'); const n = toSet(w); E.logSet(w, 8, n);
    const r = E.finish(w, n + 1e3); eq([r.complete, r.items[0].sets, r.items[1].status], [false, [8], 'skipped']);
  });
}
if (typeof module !== 'undefined') {
  const { PICTOS } = require('./pictos.js'), C = require('./catalog.js'), bare = [...Object.keys(C.LADDERS), ...Object.keys(C.EQUIPMENT)].filter(k => !PICTOS[k]);
  RESULTS.push([!bare.length, 'every movement group and piece of equipment has a pictogram', bare.join(', ')]);
  const known = new Set([...Object.keys(C.LADDERS), ...Object.keys(C.EQUIPMENT), ...Object.values(C.STRENGTH).flat().map(x => x.id)]), stray = Object.keys(PICTOS).filter(k => !known.has(k));
  RESULTS.push([!stray.length, 'every pictogram belongs to something', stray.join(', ')]);
  // Release check, Node only: page and offline worker must agree on files and version.
  const fs = require('fs'), read = f => fs.readFileSync(__dirname + '/' + f, 'utf8');
  const v = read('sw.js').match(/const V = (\d+)/)[1], page = [...read('index.html').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).sort();
  const worker = [...read('sw.js').match(/\.\.\.\[(.*?)\]/)[1].matchAll(/'([^']+)'/g)].map(m => `${m[1]}?v=${v}`).sort();
  RESULTS.push([JSON.stringify(page) === JSON.stringify(worker), 'page and offline worker load the same versioned files', `${page} vs ${worker}`]);
  let broken = '';
  try { new Function(read('index.html').match(/<script>\n([\s\S]*?)<\/script>/)[1]); } catch (e) { broken = e.message; }
  RESULTS.push([!broken, 'the page script has no syntax errors', broken]);
  // Save and load for real, with a stand-in for the browser's storage.
  const vm = require('vm'), kept = {}, page2 = vm.createContext({ localStorage: { getItem: k => kept[k] ?? null, setItem: (k, t) => { kept[k] = t; } } });
  for (const f of ['themes.js', 'catalog.js', 'engine.js', 'store.js']) vm.runInContext(read(f), page2);
  const times = vm.runInContext(`JSON.stringify([5, 10, 0, 7, '5', undefined].map(m => { const s = Store.defaults(); s.settings.breathe = m; Store.save(s); return Store.load().settings.breathe; }))`, page2);
  RESULTS.push([times === '[5,10,0,0,0,0]', 'the time for breathing is remembered, and anything odd means no limit', times]);
  for (const [ok, n, e] of RESULTS) if (!ok) console.log('FAIL', n, '\n    ', e);
  const bad = RESULTS.filter(r => !r[0]).length;
  console.log(`${RESULTS.length - bad} of ${RESULTS.length} passed`);
  process.exit(bad ? 1 : 0);
}
