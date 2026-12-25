/* Planning, progression and the workout state machine. No page or storage access.
   Times are millisecond timestamps passed in by the caller. Rules: docs/adr/0001-home-workout-app.md */
const Engine = (() => {
  const C = typeof CATALOG !== 'undefined' ? CATALOG : require('./catalog.js');
  const DAY = 86400000;
  const BREAK_DAYS = 14;        // without any workout: goals restart low
  const LADDER_DAYS = 63;       // the same for one ladder while the others go on, for example on a long trip
  const LIGHT_DAYS = 28;        // the first workout back is a shorter one
  const DOWN_DAYS = 84;         // and one level easier
  const LENGTHS = [15, 20, 30, 40];

  /* ---------- catalogue lookup ---------- */
  const EX = {};
  for (const [ladder, list] of Object.entries(C.STRENGTH)) {
    const l = C.LADDERS[ladder];
    list.forEach((x, rung) => {
      EX[x.id] = {
        mode: 'reps', needs: [], ...x, ladder, rung, slot: l.slot, pattern: l.pattern || null, load: !!l.load,
        range: x.range || (x.mode === 'hold' ? [15, 40] : [6, 12]),
        kg: (x.needs || []).includes('dumbbell'),
      };
    });
  }
  const MOVES = Object.fromEntries([...C.FINISHERS, ...C.WARMUP].map(x => [x.id, x]));
  const rungs = ladder => C.STRENGTH[ladder].map(x => EX[x.id]);
  const START = { pushup: 'pushup', squat: 'squat', front: 'plank' };
  // For the middle of a sentence: "push-up", but "Y-T-W raise", "V-up" and "Bulgarian split squat" keep their capitals.
  const low = name => (/^[A-Z][a-z]/.test(name) && !/^Bulgarian/.test(name) ? name[0].toLowerCase() + name.slice(1) : name);
  const startRung = ladder => (START[ladder] ? EX[START[ladder]].rung : 0);
  const stepOf = x => (x.mode === 'hold' ? 5 : 1);

  /* ---------- progression: replay the log ---------- */
  const FAR = 1.25;             // this far past the top of the range, one session is proof enough to move up
  const fresh = x => ({ target: x.range[0], top: 0, low: 0, kg: null, last: 0, note: '' });

  function progress(state) {
    const P = { ex: {}, ladder: {}, last: 0, back: 0 };   // last: end of the latest workout, back: start of the first one after the latest break
    for (const l in C.LADDERS) P.ladder[l] = { rung: startRung(l), last: 0, set: 0 };
    const events = [
      ...(state.overrides || []).map(o => ({ at: o.at, o })),
      ...(state.log || []).map(s => ({ at: s.end, s })),
    ].sort((a, b) => a.at - b.at);
    for (const e of events) {
      if (e.o) applyOverride(P, e.o);
      else {
        const start = e.s.start || e.at;
        if (P.last && start - P.last >= BREAK_DAYS * DAY) P.back = start;
        for (const item of e.s.items) evaluate(P, item, e.at, start);
        P.last = e.at;
      }
    }
    return P;
  }

  // Taking turns is not a break: a ladder only starts low again if all training stopped since its last time, or after LADDER_DAYS.
  const rested = (P, L, t) => !!L.last && (t - P.last >= BREAK_DAYS * DAY || P.back > L.last || t - L.last >= LADDER_DAYS * DAY);

  function applyOverride(P, o) {
    const x = EX[o.ex];
    if (!x) return;
    P.ladder[x.ladder].rung = x.rung;
    P.ladder[x.ladder].set = o.at;
    P.ex[x.id] = { ...fresh(x), kg: P.ex[x.id] ? P.ex[x.id].kg : null, note: 'You picked this level.' };
  }

  function evaluate(P, item, at, start) {
    const x = EX[item.ex];
    if (!x || item.status !== 'done' || !item.sets.length) return;
    const L = P.ladder[x.ladder];
    const s = P.ex[x.id] || (P.ex[x.id] = fresh(x));
    if (rested(P, L, start)) for (const y of rungs(x.ladder)) if (P.ex[y.id]) Object.assign(P.ex[y.id], { target: y.range[0], top: 0, low: 0 });
    s.last = L.last = at;
    s.change = { dir: 0, label: 'Same' };
    if (item.light) { if (x.kg && !s.kg) s.kg = item.kg; s.note = 'A gentle start, so nothing changes.'; return; }
    if (x.kg && item.kg) s.kg = item.kg;
    if (item.sets.length < 2) { s.note = 'Only one set, so nothing changes.'; return; }

    const [lo, hi] = x.range, t = item.target, step = stepOf(x);
    // Only the last set is open-ended, so it shows what you can do. Workouts from before that rule carry an
    // answer to "how many more could you have done?" (0, 1-2, 3+), which is put on the same scale here.
    const shown = item.sets[item.sets.length - 1] + ([-1, 0, 2][item.effort] || 0);
    const avg = item.sets.reduce((a, b) => a + b, 0) / item.sets.length;
    const unit = x.mode === 'hold' ? 's' : 'reps';
    const moved = () => { const d = s.target - t; if (d) s.change = { dir: Math.sign(d), label: `${d > 0 ? '+' : '−'}${Math.abs(d)} ${Math.abs(d) === 1 && unit === 'reps' ? 'rep' : unit}` }; };

    // Holds end at the goal, so holding it in every set is enough for the next 5 seconds.
    const met = x.mode === 'hold' && item.sets.every(v => v >= t);
    // The goal moves halfway to what the last set showed. Holds stay on multiples of 5.
    const halfway = Math.min(hi, Math.max(t, lo, Math.round((t + (met ? Math.max(shown, t + step) : shown)) / 2 / step) * step));
    if (shown >= hi) {
      s.top++; s.low = 0; s.target = halfway;
      if (s.top >= 2 || shown >= hi * FAR) harder(P, x, s, item);
      else { s.change = { dir: 0, label: 'Nearly' }; moved(); s.note = 'Do that again and you’ll move up.'; }
      return;
    }
    s.top = 0;
    if (avg < lo) {
      s.low++; s.target = lo;
      if (s.low >= 2) easier(P, x, s, item);
      else { moved(); s.note = 'A bit low. If it happens again, we’ll make it easier.'; }
      return;
    }
    s.low = 0;
    s.target = met || shown > t ? halfway : Math.min(hi, Math.max(lo, t));
    moved();
    s.note = s.target > t ? `Up to ${s.target} ${unit}.` : x.mode === 'hold' ? 'Hold the goal in every set to move it up.' : shown >= t ? 'Go past the goal in the last set to move it up.' : 'Not there yet, so the goal stays.';
  }

  function harder(P, x, s, item) {
    s.top = 0;
    if (x.load) {
      s.target = x.range[0];
      if (x.kg) { s.kg = (item.kg || 0) + (item.kgStep || 1); s.note = `Weight up to ${s.kg} kg.`; s.change = { dir: 1, label: `+${item.kgStep || 1} kg` }; }
      else { s.note = 'Use a stronger band, or stretch it further.'; s.change = { dir: 1, label: 'More band' }; }
      return;
    }
    const n = EX[item.next];
    if (!n) { s.note = 'This is the hardest one you can do here. Lower more slowly for an extra challenge.'; return; }
    const L = P.ladder[x.ladder];
    if (n.rung > L.rung) L.rung = n.rung;
    P.ex[n.id] = { ...(P.ex[n.id] || fresh(n)), target: n.range[0], top: 0, low: 0, note: `Moved up from ${x.name.toLowerCase()}.` };
    s.note = `Moving up to ${low(n.name)}.`;
    s.change = { dir: 1, label: 'Level up', to: n.id };
  }

  function easier(P, x, s, item) {
    s.low = 0;
    if (x.kg && x.load && item.kg > (item.kgStep || 1)) {
      s.kg = item.kg - (item.kgStep || 1); s.note = `Weight down to ${s.kg} kg.`; s.change = { dir: -1, label: `−${item.kgStep || 1} kg` }; return;
    }
    const L = P.ladder[x.ladder], p = x.load ? null : EX[item.prev];
    if (!p && x.load) s.change = { dir: -1, label: x.kg ? 'Lighter' : 'Less band' };
    if (!p) { s.note = x.load && !x.kg ? 'Use a lighter band, or stretch it less.' : 'Still tough. Try swapping it for something easier.'; return; }
    if (L.rung === x.rung) L.rung = p.rung;
    P.ex[p.id] = { ...(P.ex[p.id] || fresh(p)), target: p.range[0], top: 0, low: 0, note: `Stepped down from ${x.name.toLowerCase()}.` };
    s.note = `Stepping down to ${low(p.name)}.`;
    s.change = { dir: -1, label: 'Step down', to: p.id };
  }

  /* ---------- choosing exercises ---------- */
  // Freely hanging rings can do everything door rings can.
  const setupOf = (state, id) => {
    const s = state.setups[id || state.settings.setup] || Object.values(state.setups)[0];
    return s.has.includes('ringsFree') && !s.has.includes('ringsDoor') ? { ...s, has: [...s.has, 'ringsDoor'] } : s;
  };
  // Pain also rules out the harder versions on the same ladder.
  const hurts = (state, id) => state.paused.some(p => p === id || (EX[p] && EX[id] && !EX[p].load && EX[p].ladder === EX[id].ladder && EX[id].rung > EX[p].rung));
  const blocked = (state, id) => state.vetoes.includes(id) || hurts(state, id);
  const usable = (state, has) => Object.values(EX).filter(x => !blocked(state, x.id) && x.needs.every(n => has.includes(n)));

  // Newest first: every strength exercise that was actually trained.
  function history(state) {
    const out = [];
    for (const s of [...state.log].sort((a, b) => b.end - a.end))
      for (const i of s.items) if (EX[i.ex] && i.sets.length) out.push({ x: EX[i.ex], at: s.end });
    return out;
  }

  function pickLadder(slot, pattern, pool, hist, exclude) {
    const open = Object.entries(C.LADDERS)
      .filter(([id, l]) => l.slot === slot && (!pattern || l.pattern === pattern) && !exclude.includes(id) && pool.some(x => x.ladder === id))
      .map(([id, l]) => ({ id, ...l }));
    const real = open.filter(l => !l.stopgap);
    const cands = real.length ? real : open;
    if (!cands.length) return null;
    const past = hist.filter(h => h.x.slot === slot && (!pattern || h.x.pattern === pattern));
    const lastUse = id => { const i = past.findIndex(h => h.x.ladder === id); return i < 0 ? Infinity : i; };
    const oldest = ls => ls.slice().sort((a, b) => (lastUse(a.id) === lastUse(b.id) ? 0 : lastUse(b.id) - lastUse(a.id)))[0];
    const main = cands.filter(l => l.main), other = cands.filter(l => !l.main);
    if (!main.length) return oldest(other).id;
    if (!other.length) return oldest(main).id;
    // Two main sessions, then one for variety: enough repetition to see progress.
    const twoMain = past.length > 1 && past.slice(0, 2).every(h => C.LADDERS[h.x.ladder].main);
    return oldest(twoMain ? other : main).id;
  }

  function pickRung(ladder, pool, P, hist, down) {
    const open = pool.filter(x => x.ladder === ladder).sort((a, b) => a.rung - b.rung);
    if (C.LADDERS[ladder].load) {                 // variations take turns
      const lastUse = x => { const i = hist.findIndex(h => h.x.id === x.id); return i < 0 ? Infinity : i; };
      return open.reduce((a, b) => (lastUse(b) > lastUse(a) ? b : a));
    }
    const cur = P.ladder[ladder].rung;
    const x = open.filter(x => x.rung <= cur).pop() || open[0];
    return down && P.ladder[ladder].set <= P.last ? open[Math.max(0, open.indexOf(x) - 1)] : x;   // a level picked during the break stays
  }

  function makeItem(state, x, P, pool, now, sets, light) {
    const s = P.ex[x.id] || fresh(x), L = P.ladder[x.ladder];
    const same = pool.filter(y => y.ladder === x.ladder).sort((a, b) => a.rung - b.rung);
    const back = rested(P, L, now), step = state.settings.kgStep;
    const kg = !x.kg ? null : light && s.kg > step ? s.kg - step : s.kg;
    return {
      ...(light ? { light: true } : {}),
      ex: x.id, planned: sets, target: back ? x.range[0] : s.target,
      note: back ? (kg !== null && kg < s.kg ? `Easing back in, ${step} kg lighter.` : 'Easing back in.') : s.note,
      kg, kgStep: step,
      next: (same.find(y => y.rung > x.rung) || {}).id || null,
      prev: (same.filter(y => y.rung < x.rung).pop() || {}).id || null,
      sets: [], effort: null, status: 'open',
    };
  }

  /* ---------- finisher: each exercise has its own work time, the rest fills up the minute ---------- */
  const WORK = 40, MINUTE = 60;
  const workAfter = (secs, feel) => Math.min(50, Math.max(20, secs + 10 * feel));   // feel: -1 too long, 0 good, 1 too short
  function finWork(state) {
    const out = {};
    for (const s of [...state.log].sort((a, b) => a.end - b.end))
      for (const id in s.feel || {}) if (MOVES[id]) out[id] = workAfter(out[id] || WORK, s.feel[id]);
    return out;
  }

  /* ---------- planning ---------- */
  const TEMPLATE = {   // rounds per pair; second list applies when the finisher is off
    15: { warm: 2, on: [3, 2],    off: [3, 2],    fin: 0 },
    20: { warm: 2, on: [3, 2],    off: [3, 3],    fin: 4 },
    30: { warm: 2, on: [3, 3, 2], off: [3, 3, 3], fin: 6 },
    40: { warm: 3, on: [4, 4, 3], off: [4, 4, 4], fin: 7 },
  };

  // Personal pace: median of real / estimated time over recent complete workouts.
  function pace(state) {
    const r = state.log.filter(s => s.complete && s.est > 0).slice(-5).map(s => (s.end - s.start) / 1000 / s.est).sort((a, b) => a - b);
    if (r.length < 3) return 1;
    return Math.min(1.3, Math.max(0.8, r[Math.floor(r.length / 2)]));
  }

  function estimate(plan) {
    let s = plan.warm * 60 + plan.fin * 60;
    for (const p of plan.pairs) for (const i of p.items) s += plan.items[i].planned * (EX[plan.items[i].ex].work + restFor(plan, p));
    return Math.round(s);
  }
  const restFor = (plan, pair) => (pair.items.length > 1 ? plan.rest : plan.rest + 25);

  function plan(state, now, opts = {}) {
    const length = opts.length || state.settings.length, setup = opts.setup || state.settings.setup;
    const has = setupOf(state, setup).has;
    const P = progress(state), away = P.last ? Math.floor((now - P.last) / DAY) : 0;
    const light = away >= LIGHT_DAYS && !opts.usual, down = light && away >= DOWN_DAYS;
    const T = TEMPLATE[length], fin = state.settings.finisher && !light ? T.fin : 0;
    const rounds = light ? T.on.map(() => 2) : (T.fin && !fin ? T.off : T.on).slice();
    const pool = usable(state, has), hist = history(state);

    const lastLegs = hist.find(h => h.x.slot === 'legs');
    const legs = lastLegs && lastLegs.x.pattern === 'squat' ? 'hinge' : 'squat';
    const lastUpper = state.log.length % 2 ? 'push' : 'pull';
    const shape = [[['push'], ['pull']], [['legs', legs], ['core']], [['legs', legs === 'squat' ? 'hinge' : 'squat'], [lastUpper]]];

    const out = { setup, length, away, light, down, warm: T.warm, fin, rest: 40, items: [], pairs: [], missing: [], moves: [] };
    const used = [];
    rounds.forEach((sets, n) => {
      const pair = { rounds: sets, items: [] };
      for (const [slot, pattern] of shape[n]) {
        const l = pickLadder(slot, pattern, pool, hist, used) || (pattern && pickLadder(slot, null, pool, hist, used));
        if (!l) { if (n < 2) out.missing.push(slot); continue; }
        used.push(l);
        pair.items.push(out.items.push(makeItem(state, pickRung(l, pool, P, hist, down), P, pool, now, sets, light)) - 1);
      }
      if (pair.items.length) out.pairs.push(pair);
    });

    const moves = C.FINISHERS.filter(m => allowed(state, m.id));
    if (fin && moves.length) {
      const k = Math.min(fin > 4 ? 3 : 2, moves.length), start = state.log.length * k;
      for (let i = 0; i < k; i++) out.moves.push(moves[(start + i) % moves.length].id);
    } else out.fin = 0;
    out.warmup = warmup(state, out);
    const secs = finWork(state);
    out.work = Object.fromEntries(out.moves.map(id => [id, secs[id] || WORK]));
    out.stopgap = out.items.some(i => C.LADDERS[EX[i.ex].ladder].stopgap);
    return fit(out, length * 60, pace(state));
  }

  // Get moving, then an easy move for the first leg, push and pull exercise (ADR 0001, section 2).
  // Loosening moves fill what is left: two in long workouts, and one wherever nothing easier exists.
  function warmup(state, p) {
    const legs = p.items.find(i => EX[i.ex].slot === 'legs'), first = p.pairs[0] ? p.pairs[0].items.map(k => p.items[k]) : [];
    const ready = [], fits = role => m => MOVES[m.id] && MOVES[m.id].role === role;
    for (const i of new Set([...(legs ? [legs] : []), ...first])) {
      const [m] = warmMoves(state, p.setup, ready, { role: 'loosen', to: i.ex });
      if (m && m.easy) ready.push(m);
    }
    const start = warmMoves(state, p.setup, ready, { role: 'move' }).filter(fits('move')).slice(0, 1);
    const loosen = warmMoves(state, p.setup, ready, { role: 'loosen' }).filter(fits('loosen')).slice(0, p.warm * 2 - start.length - ready.length);
    return [...start, ...loosen, ...ready];
  }
  // What fits a place in the warm-up, best first. `to` is the exercise it gets you ready for, and `easy` says that this move does.
  function warmMoves(state, setup, taken, { role, to }) {
    const own = to && EX[to], P = progress(state), has = setupOf(state, setup).has;
    const easier = x => x.needs.every(n => has.includes(n)) && (x.rung === 0 || x.rung < P.ladder[x.ladder].rung) && (x.ladder !== own.ladder || x.rung < own.rung);
    const easy = own ? [...(C.EASY[own.ladder] || []), ...C.EASY[own.slot]].filter(id => !EX[id] || easier(EX[id])) : [];
    const rest = C.WARMUP.slice().sort((a, b) => (b.role === role) - (a.role === role)).map(m => m.id);
    return [...new Set([...easy, ...rest])].filter(id => allowed(state, id) && !taken.some(m => m.id === id))
      .map(id => ({ id, role, ...(to && { to, easy: easy.includes(id) }) }));
  }
  const allowed = (state, id) => !blocked(state, id) && (state.settings.jumps || !MOVES[id] || MOVES[id].impact === 'low');

  // Other moves for one place in the warm-up or finisher: `list` is what's planned there today, `k` the place.
  function otherMoves(state, setup, kind, list, k) {
    if (kind === 'warm') return warmMoves(state, setup, list, list[k]);
    return C.FINISHERS.filter(m => allowed(state, m.id) && !list.some(x => x.id === m.id)).map(m => ({ id: m.id }));
  }
  function swapPlannedMove(state, p, kind, k, m) {
    if (kind === 'warm') { p.warmup[k] = m; p.byHand = true; }
    else { p.moves[k] = m.id; p.work[m.id] = finWork(state)[m.id] || WORK; }
    return p;
  }
  // During the workout. A finisher move changes in all rounds still to come, and the current one starts over.
  function swapMove(state, w, m, now) {
    const { t, id } = step(w);
    w.steps.forEach((s, i) => {
      if (i < w.i || s.t !== t || s.id !== id) return;
      delete s.easy; Object.assign(s, m);
      if (t !== 'fin') return;
      s.dur = finWork(state)[m.id] || WORK;
      if (w.steps[i + 1].t === 'gap') w.steps[i + 1].dur = MINUTE - s.dur;
    });
    const ms = step(w).dur * 1000;
    w.timer = { end: now + ms, left: w.timer && w.timer.left != null ? ms : null };
    return w;
  }
  // Hidden during the workout: the next best move takes over. If none is left, today's other finisher move does, or the step ends.
  function hideMove(state, w, now) {
    const { t, id } = step(w), list = w.steps.filter(s => s.t === t), rest = t === 'fin' && list.find(s => s.id !== id && allowed(state, s.id));
    const m = otherMoves(state, w.setup, t, list, list.indexOf(step(w)))[0] || (rest && { id: rest.id });
    if (m) return swapMove(state, w, m, now);
    do advance(w, now); while (t === 'fin' && step(w).t !== 'wrap');
    return w;
  }

  // Trim rest, then finisher, then rounds until the session fits.
  function fit(p, limit, k) {
    const over = () => estimate(p) * k > limit + 45;
    while (over() && p.rest > 30) p.rest -= 5;
    while (over() && p.fin > 3) p.fin--;
    while (over()) {
      const pair = p.pairs.slice().reverse().find(q => q.rounds > 2);
      if (!pair) break;
      pair.rounds--;
      pair.items.forEach(i => { p.items[i].planned = pair.rounds; });
    }
    p.est = Math.round(estimate(p) * k);
    p.base = estimate(p);
    return p;
  }

  // Same slot, current setup, not already in the session. Easier versions of the same ladder come first.
  function alternatives(state, p, index) {
    const cur = EX[p.items[index].ex], taken = p.items.map(i => i.ex);
    const P = progress(state);
    return usable(state, setupOf(state, p.setup).has)
      .filter(x => x.slot === cur.slot && !taken.includes(x.id))
      .map(x => {
        const same = x.ladder === cur.ladder && !x.load;
        const level = P.ladder[x.ladder].rung;
        return { x, tag: same ? (x.rung < cur.rung ? 'easier' : 'harder') : '', order: same ? Math.abs(x.rung - cur.rung) + (x.rung > cur.rung ? 50 : 0) : 100 + (x.load ? 0 : Math.abs(x.rung - level)) };
      })
      .sort((a, b) => a.order - b.order);
  }

  function itemFor(state, p, id, now, sets) {
    return makeItem(state, EX[id], progress(state), usable(state, setupOf(state, p.setup).has), now, sets, p.light);
  }

  // Swap or drop before starting.
  function swapPlanned(state, p, index, id, now) {
    const was = p.items[index].ex;
    p.items[index] = itemFor(state, p, id, now, p.items[index].planned);
    if (!p.byHand) p.warmup = warmup(state, p);          // otherwise your own choices stay
    else p.warmup.forEach((m, k) => { if (m.to === was) p.warmup[k] = warmMoves(state, p.setup, p.warmup.filter((_, i) => i !== k), { role: m.role, to: id })[0] || m; });
    p.stopgap = p.items.some(i => C.LADDERS[EX[i.ex].ladder].stopgap);
    p.base = estimate(p); p.est = Math.round(p.base * pace(state));
    return p;
  }

  /* ---------- running a workout ---------- */

  function start(p, now, id) {
    const steps = [];
    for (const m of p.warmup) steps.push({ t: 'warm', ...m, dur: Math.round(p.warm * 60 / p.warmup.length) });
    for (const pair of p.pairs)
      for (let r = 0; r < pair.rounds; r++)
        for (const i of pair.items) steps.push({ t: 'set', item: i }, { t: 'rest', after: i, dur: restFor(p, pair) });
    if (p.fin) for (let i = 0; i < p.fin; i++) {
      const id = p.moves[i % p.moves.length], dur = (p.work && p.work[id]) || WORK;
      steps.push({ t: 'fin', id, dur });
      if (i < p.fin - 1) steps.push({ t: 'gap', dur: MINUTE - dur });
    }
    else if (steps.length && steps[steps.length - 1].t === 'rest') steps.pop();
    steps.push({ t: 'wrap' });
    const w = { id, light: !!p.light, start: now, setup: p.setup, length: p.length, est: p.base, fin: p.fin, items: JSON.parse(JSON.stringify(p.items)), steps, i: -1, timer: null, feel: {} };
    return advance(w, now);
  }

  // Dumbbell exercises get a bodyweight move instead, so the weight only has to be set once.

  const live = (w, s) => {
    const k = s.t === 'set' ? s.item : s.t === 'rest' ? s.after : null;
    return k == null || w.items[k].status === 'open';
  };

  function advance(w, now) {
    do w.i++; while (w.i < w.steps.length - 1 && !live(w, w.steps[w.i]));
    const s = w.steps[w.i];
    w.timer = s.dur ? { end: now + s.dur * 1000, left: null } : null;
    return w;
  }

  const step = w => w.steps[w.i];
  const left = (w, now) => (!w.timer ? 0 : w.timer.left != null ? w.timer.left : Math.max(0, w.timer.end - now));
  function pause(w, now) { if (w.timer && w.timer.left == null) w.timer.left = left(w, now); }
  function resume(w, now) { if (w.timer && w.timer.left != null) { w.timer.end = now + w.timer.left; w.timer.left = null; } }

  // Move past finished timers. After a long absence it pauses instead of racing ahead.
  function tick(w, now) {
    let moved = false;
    while (w.timer && w.timer.left == null && now >= w.timer.end) {
      const end = w.timer.end;
      const away = now - end > 60000;
      advance(w, away ? now : end);
      moved = true;
      if (away) { pause(w, now); break; }
    }
    return moved;
  }

  function logSet(w, value, now) {
    const s = step(w);
    if (s.t !== 'set') return w;
    w.items[s.item].sets.push(value);
    return advance(w, now);
  }

  // The last set of an exercise is open-ended; the others stop at the goal. Holds always do, and after a long break everything does.
  const isLast = item => !item.light && EX[item.ex].mode !== 'hold' && item.sets.length + 1 >= item.planned;

  // Finisher exercises to ask about: the one just done, or at the end all that are still unanswered.
  function askFin(w) {
    const t = step(w).t, done = w.steps.slice(0, w.i).filter(s => s.t === 'fin').map(s => s.id), feel = w.feel || {};
    const ids = t === 'gap' ? done.slice(-1) : t === 'wrap' ? [...new Set(done)] : [];
    return ids.filter(id => feel[id] == null);
  }
  // Counts for the rounds still to come today, and for next time.
  function setFeel(w, id, feel) {
    w.feel = { ...w.feel, [id]: feel };
    w.steps.forEach((s, i) => {
      if (i <= w.i || s.t !== 'fin' || s.id !== id) return;
      s.dur = workAfter(s.dur, feel);
      if (w.steps[i + 1].t === 'gap') w.steps[i + 1].dur = MINUTE - s.dur;
    });
    return w;
  }

  // status: 'skipped' or 'pain'
  function drop(w, k, status, now) {
    w.items[k].status = status;
    if (!live(w, step(w))) advance(w, now);
    return w;
  }

  function swap(state, w, k, id, now) {
    const ahead = w.steps.slice(w.i).filter(s => s.t === 'set' && s.item === k).length;
    const n = w.items.push(itemFor(state, w, id, now, ahead)) - 1;
    w.steps.forEach((s, i) => {
      if (i < w.i) return;
      if (s.t === 'set' && s.item === k) s.item = n;
      if (s.t === 'rest' && s.after === k && i > w.i) s.after = n;
    });
    if (w.items[k].status === 'open') w.items[k].status = 'swapped';
    return w;
  }

  // The session record for the log, or null if nothing was done.
  function finish(w, now) {
    const s = step(w);
    const finished = w.steps.slice(0, w.i).filter(x => x.t === 'fin').length;
    const items = w.items.map(i => ({ ...i, status: i.status === 'open' ? (i.sets.length ? 'done' : 'skipped') : i.status }));
    items.forEach(i => { delete i.note; });
    if (!items.some(i => i.sets.length) && !finished) return null;
    return { id: w.id, start: w.start, end: now, setup: w.setup, length: w.length, est: w.est, complete: s.t === 'wrap', fin: finished, feel: w.feel || {}, items };
  }

  /* ---------- summaries ---------- */
  function daysSince(state, now) {
    if (!state.log.length) return null;
    const d = t => { const x = new Date(t); return Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()); };
    return Math.round((d(now) - d(Math.max(...state.log.map(s => s.end)))) / DAY);
  }
  // What a session changed: one entry per exercise trained in it.
  // `versus` compares total reps or seconds with the last time, when sets and weight were the same.
  function review(state, session) {
    const upTo = state.log.filter(s => s.end <= session.end);
    const P = progress({ log: upTo, overrides: (state.overrides || []).filter(o => o.at <= session.end) });
    const sum = i => i.sets.reduce((a, b) => a + b, 0);
    return session.items.filter(i => EX[i.ex] && i.sets.length).map(i => {
      const s = P.ex[i.ex], judged = i.status === 'done' && s;
      const before = upTo.filter(o => o.id !== session.id).sort((a, b) => b.end - a.end)
        .flatMap(o => o.items).find(o => o.ex === i.ex && o.status === 'done' && o.sets.length);
      const fair = judged && !i.light && before && before.sets.length === i.sets.length && (before.kg || null) === (i.kg || null);
      return { item: i, x: EX[i.ex], change: (judged && s.change) || { dir: 0, label: 'Same' }, note: judged ? s.note : 'Stopped early, so nothing changes.', versus: fair ? sum(i) - sum(before) : null };
    });
  }
  function weekSets(state, now) {
    const n = { push: 0, pull: 0, legs: 0, core: 0 };
    for (const s of state.log) if (now - s.end < 7 * DAY) for (const i of s.items) if (EX[i.ex]) n[EX[i.ex].slot] += i.sets.length;
    return n;
  }

  /* ---------- calendar ---------- */
  // One month: workout ids and seconds of breathing for each day, and how many places are empty before the 1st when weeks start on Monday.
  function month(state, y, m) {
    const days = Array.from({ length: new Date(y, m + 1, 0).getDate() }, () => []);
    for (const s of state.log) { const d = new Date(s.end); if (d.getFullYear() === y && d.getMonth() === m) days[d.getDate() - 1].push(s.id); }
    const air = days.map(() => 0);
    for (const b of state.breaths || []) { const d = new Date(b.at); if (d.getFullYear() === y && d.getMonth() === m) air[d.getDate() - 1] += b.secs; }
    return { lead: (new Date(y, m, 1).getDay() + 6) % 7, days, air };
  }

  /* ---------- breathing ---------- */
  // Where a breath is after t seconds: its part (0 in, 1 hold, 2 out, 3 hold) and how full the screen is, from 0 to 1.
  function breathAt(parts, t) {
    let left = t % parts.reduce((a, b) => a + b, 0), part = 0;
    while (left >= parts[part]) left -= parts[part++];
    const soft = (1 - Math.cos(Math.PI * left / parts[part])) / 2;      // starts and ends gently, like a breath
    return { part, level: [soft, 1, 1 - soft, 0][part] };
  }
  const BREATH_MINS = [0, 2, 5, 10];         // 0: until you tap
  // How long a round of so many seconds really takes, so that it never stops in the middle of a breath.
  function wholeBreaths(parts, secs) {
    const one = parts.reduce((a, b) => a + b, 0);
    return Math.max(1, Math.ceil(secs / one - .01)) * one;
  }
  // The sound of a calm sea in step with a breath: filtered noise that swells while you breathe in and ebbs afterwards.
  // Three waves of slightly different size that loop without a gap. Returns left and right, with an average level of 1.
  function sea(parts, rate) {
    const WAVES = 3, one = parts.reduce((a, b) => a + b, 0), n = one * WAVES * rate, seam = rate >> 1, sides = [];
    let seed = 7;
    const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296, filter = hz => 1 - Math.exp(-2 * Math.PI * hz / rate);
    const size = Array.from({ length: WAVES }, () => .85 + .25 * random()), length = Array.from({ length: WAVES }, () => .9 + .3 * random());
    const rumble = filter(130);
    for (let side = 0; side < 2; side++) {
      const out = new Float32Array(n + seam);
      let noise = 0, a = 0, b = 0, deep = 0, drift = 1, driftTo = 1, loud = 0, fa = 0, fb = 0;
      for (let i = 0; i < n + seam; i++) {
        if (i % 64 === 0) {
          const t = (i / rate) % (one * WAVES), wave = Math.floor(t / one);
          let part = 0, left = t - wave * one;
          while (part < 3 && left >= parts[part]) left -= parts[part++];
          const x = left / parts[part], since = (t - wave * one - parts[0]) / (2 * length[wave]);
          const swell = part ? Math.pow(1 + since * since, -1.3) : x * x * (3 - 2 * x);                  // round at the top, so nothing breaks
          const back = part === 2 ? Math.pow(Math.sin(Math.PI * Math.pow(x, .7)), 2) : 0;                // the water running back
          loud = .46 + (.54 * swell + .1 * back) * size[wave];
          const hz = 230 + 190 * swell + 60 * back;                                                      // dark, a little brighter at the top
          fa = filter(hz); fb = filter(hz * 2.2);
          if (random() < 64 / rate / .9) driftTo = .8 + .4 * random();
          drift += (driftTo - drift) * .004;
        }
        noise = (noise + .04 * (random() * 2 - 1)) / 1.02;
        a += fa * (noise * 6 - a); b += fb * (a - b); deep += rumble * (b - deep);
        out[i] = (b - deep) * loud * drift;
      }
      for (let i = 0; i < seam; i++) out[i] = out[i] * Math.sqrt(i / seam) + out[n + i] * Math.sqrt(1 - i / seam);
      sides.push(out.subarray(0, n));
    }
    let sum = 0;
    for (const s of sides) for (const v of s) sum += v * v;
    const level = 1 / Math.sqrt(sum / n / 2);
    for (const s of sides) for (let i = 0; i < n; i++) s[i] *= level;
    return sides;
  }

  return { month, breathAt, wholeBreaths, BREATH_MINS, sea, EX, MOVES, LENGTHS, rungs, startRung, progress, plan, alternatives, swapPlanned, start, advance, step, left, pause, resume, tick, logSet, isLast, askFin, setFeel, finWork, drop, swap, finish, review, daysSince, weekSets, usable, setupOf, pace, low, otherMoves, swapPlannedMove, swapMove, hideMove };
})();
if (typeof module !== 'undefined') module.exports = Engine;
