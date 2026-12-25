/* The only place that touches localStorage. A homelab backend can replace load() and save() later. */
const Store = (() => {
  const KEY = 'workout.v1';
  const VERSION = 1;

  const defaults = () => ({
    v: VERSION,
    ready: false,                 // first-run check done
    settings: { length: 20, finisher: true, jumps: true, sound: true, voice: false, setup: 'home', kgStep: 2, theme: DEFAULT_THEME, installTip: true, breathe: 0, sea: false },
    // first run asks what you have at home, so it starts empty
    setups: { ...JSON.parse(JSON.stringify(CATALOG.SETUPS)), home: { name: CATALOG.SETUPS.home.name, has: [] } },
    vetoes: [], paused: [],
    overrides: [],                // levels set by hand: { at, ex }
    spots: {},                    // your own setup note per exercise
    log: [],                      // finished sessions; only ever added to, or deleted by hand
    breaths: [],                  // finished breathing: { at, secs }; only shown in the calendar
    active: null,                 // workout in progress
    draft: null,                  // today's plan including swaps: { key, plan }
    lastBackup: 0,
  });

  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  const strings = x => (Array.isArray(x) ? x.filter(s => typeof s === 'string') : []);
  const num = (x, d) => (Number.isFinite(x) ? x : d);

  function cleanItem(i) {
    if (!isObj(i) || typeof i.ex !== 'string') return null;
    return {
      ...i, sets: (Array.isArray(i.sets) ? i.sets : []).filter(Number.isFinite), target: num(i.target, 0),
      kg: num(i.kg, null), kgStep: num(i.kgStep, 2), planned: num(i.planned, 0), effort: [0, 1, 2].includes(i.effort) ? i.effort : null,
      status: ['done', 'skipped', 'swapped', 'pain'].includes(i.status) ? i.status : 'skipped',
    };
  }

  // Accepts saved or imported data; throws if it is not ours.
  function clean(raw) {
    if (!isObj(raw) || raw.v !== VERSION || !Array.isArray(raw.log)) throw new Error('This is not a workout backup.');
    const d = defaults(), s = isObj(raw.settings) ? raw.settings : {};
    const out = { ...d, ready: !!raw.ready, vetoes: strings(raw.vetoes), paused: strings(raw.paused), lastBackup: num(raw.lastBackup, 0) };
    if (isObj(raw.setups)) {
      const list = Object.entries(raw.setups).filter(([, x]) => isObj(x)).map(([id, x]) => [id, { name: String(x.name || 'Setup').slice(0, 30), has: strings(x.has).filter(e => CATALOG.EQUIPMENT[e]) }]);
      if (list.length) out.setups = Object.fromEntries(list);
    }
    out.settings = {
      length: [15, 20, 30, 40].includes(s.length) ? s.length : 20,
      finisher: s.finisher !== false, jumps: s.jumps !== false, sound: s.sound !== false, voice: s.voice === true, installTip: s.installTip !== false,
      setup: out.setups[s.setup] ? s.setup : Object.keys(out.setups)[0],
      theme: Object.keys(THEMES).includes(s.theme) ? s.theme : DEFAULT_THEME,
      kgStep: num(s.kgStep, 2) > 0 ? num(s.kgStep, 2) : 2,
      breathe: Engine.BREATH_MINS.includes(s.breathe) ? s.breathe : 0,      // minutes, 0 for no limit
      sea: s.sea === true,
    };
    out.breaths = (Array.isArray(raw.breaths) ? raw.breaths : []).filter(b => isObj(b) && Number.isFinite(b.at) && b.secs > 0).map(b => ({ at: b.at, secs: b.secs }));
    out.overrides = (Array.isArray(raw.overrides) ? raw.overrides : []).filter(o => isObj(o) && Number.isFinite(o.at) && typeof o.ex === 'string');
    if (isObj(raw.spots)) out.spots = Object.fromEntries(Object.entries(raw.spots).filter(([id, t]) => Engine.EX[id] && typeof t === 'string').map(([id, t]) => [id, t.slice(0, 80)]));
    const seen = new Set();
    out.log = raw.log
      .filter(x => isObj(x) && Number.isFinite(x.start) && Number.isFinite(x.end) && Array.isArray(x.items) && !seen.has(x.id) && seen.add(x.id))
      .map(x => ({ ...x, feel: isObj(x.feel) ? Object.fromEntries(Object.entries(x.feel).filter(([, f]) => [-1, 0, 1].includes(f))) : {}, id: String(x.id), est: num(x.est, 0), fin: num(x.fin, 0), length: num(x.length, 0), items: x.items.map(cleanItem).filter(Boolean) }))
      .sort((a, b) => a.end - b.end);
    return out;
  }

  function load() {
    let text = null;
    try { text = localStorage.getItem(KEY); } catch { return defaults(); }
    if (!text) return defaults();
    try {
      const raw = JSON.parse(text), s = clean(raw);
      const a = raw.active;                       // our own unfinished workout, not taken from imports
      if (isObj(a) && Array.isArray(a.steps) && Array.isArray(a.items) && a.steps[a.i] && a.items.every(i => Engine.EX[i.ex])) {
        a.steps.forEach(x => { if (x.id && !Engine.MOVES[x.id] && !Engine.EX[x.id]) x.id = 'arm-circles'; });      // an update may have dropped a move
        s.active = a;
      }
      if (isObj(raw.draft) && raw.draft.plan) s.draft = raw.draft;
      return s;
    } catch {
      try { localStorage.setItem(KEY + '.broken', text); } catch { /* storage full */ }   // never throw data away
      return defaults();
    }
  }

  // Returns false if the browser refused to store.
  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; }
  }

  const backup = state => JSON.stringify({ ...state, active: null, draft: null }, null, 1);
  const restore = text => clean(JSON.parse(text));

  return { defaults, load, save, backup, restore };
})();
