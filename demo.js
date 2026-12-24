/* Example data for ?demo. The real engine plays these workouts, so levels and goals always follow the current rules.
   Lives in memory only: index.html never saves while the demo is open. */
const demoState = (() => {
  const E = typeof Engine !== 'undefined' ? Engine : require('./engine.js');
  const DAYS_AGO = [32, 30, 27, 25, 22, 20, 18, 15, 13, 11, 8, 6, 4, 2];
  const BREATHS = [[20, 300], [13, 240], [10, 180], [6, 300], [3, 420]];     // days ago, seconds
  const EXTRA = [2, 1, 3, 2, 0, 2, 4, 1, 2, 3];            // reps beyond the goal in the last set, in turn

  function play(state, start, k) {
    const w = E.start(E.plan(state, start), start, 'demo-' + k);
    let at = start, n = k;
    for (const i of w.items) if (E.EX[i.ex].load && !i.kg) i.kg = 10;
    for (let guard = 0; E.step(w).t !== 'wrap' && guard < 400; guard++) {
      const s = E.step(w);
      if (s.t !== 'set') { at += s.dur * 1000; E.tick(w, at); continue; }
      const i = w.items[s.item], x = E.EX[i.ex], more = E.isLast(i) ? EXTRA[n++ % EXTRA.length] : 0;
      at += x.work * 1000;
      E.logSet(w, i.target + more * (x.mode === 'hold' ? 5 : 1), at);
    }
    state.log.push(E.finish(w, at));
  }

  return (state, now) => {
    state.ready = true;
    state.settings.installTip = false;
    state.lastBackup = now;                               // no backup reminder for example data
    state.setups.home.has = ['chair', 'dumbbell', 'band'];
    DAYS_AGO.forEach((ago, k) => {
      const day = new Date(now); day.setDate(day.getDate() - ago); day.setHours(18, (k * 17) % 50, 0, 0);
      state.settings.setup = k === 5 ? 'travel' : 'home';   // one workout away from home
      state.settings.length = k === 10 ? 30 : 20;           // and one longer one
      play(state, day.getTime(), k);
    });
    state.breaths = BREATHS.map(([ago, secs]) => { const d = new Date(now); d.setDate(d.getDate() - ago); d.setHours(21, 0, 0, 0); return { at: d.getTime(), secs }; });
    return state;
  };
})();
if (typeof module !== 'undefined') module.exports = { demoState };
