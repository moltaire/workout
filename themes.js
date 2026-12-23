/* Colour schemes. work and rest are [background, text] for the full screen during a workout; null keeps the normal look.
   grow colours the sets beyond the first 4 a week; it is the rest background unless a scheme sets its own. */
const DEFAULT_THEME = 'heatwave';
const THEMES = {
  heatwave: { name: 'Heatwave',  bg: '#240a22', card: '#3d1639', text: '#fff3e6', main: '#ff6a1f', on: '#240a22', warn: '#ff9d9d', work: ['#ff6a1f', '#240a22'], rest: ['#ffd21f', '#240a22'] },
  volt:     { name: 'Volt',      bg: '#0a0a0a', card: '#1e1e1e', text: '#ffffff', main: '#d4ff00', on: '#0a0a0a', warn: '#ff7a7a', work: ['#d4ff00', '#0a0a0a'], rest: ['#ff2e88', '#0a0a0a'] },
  arcade:   { name: 'Arcade',    bg: '#130a45', card: '#25196b', text: '#f2efff', main: '#19f0ff', on: '#130a45', warn: '#ff9dac', work: ['#19f0ff', '#130a45'], rest: ['#ff4fd0', '#130a45'] },
  jungle:   { name: 'Jungle',    bg: '#04271d', card: '#0c3f31', text: '#eafff5', main: '#2bff9e', on: '#04271d', warn: '#ff9d85', work: ['#2bff9e', '#04271d'], rest: ['#ff7a5c', '#04271d'] },
  track:    { name: 'Track day', bg: '#ffffff', card: '#e9ecff', text: '#0b1240', main: '#1f3bff', on: '#ffffff', warn: '#b3200f', work: ['#1f3bff', '#ffffff'], rest: ['#ff5a36', '#0b1240'], grow: '#e8431c', light: true },
  citrus:   { name: 'Citrus',    bg: '#ffe600', card: '#fff3a0', text: '#1a1400', main: '#1a1400', on: '#ffe600', warn: '#a01c0c', work: ['#1a1400', '#ffe600'], rest: ['#ff6b3d', '#1a1400'], grow: '#e8431c', light: true },
  olive:    { name: 'Olive',     bg: '#1c1b22', card: '#2b2a32', text: '#e5e5e5', main: '#a8b86a', on: '#1c1b22', warn: '#ff8a7d', work: null, rest: null, grow: '#f2cf94' },
};

/* All CSS colours for a scheme; phase is 'work', 'rest' or ''. */
function themeColours(id, phase) {
  const t = THEMES[id] || THEMES[DEFAULT_THEME], p = phase && t[phase];
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => '#' + hex(a).map((x, i) => Math.round(x * k + hex(b)[i] * (1 - k)).toString(16).padStart(2, '0')).join('');
  if (p) {
    const [bg, text] = p, card = mix(text, bg, .08);
    return { bg, text, card, sheet: bg, line: mix(text, bg, .12), dim: mix(text, bg, .95), main: text, on: bg, warn: text, strip: t.light ? t.text : t.bg };
  }
  return { bg: t.bg, text: t.text, card: t.card, sheet: mix(t.card, t.bg, .5), line: mix(t.text, t.card, .16), dim: mix(t.text, t.bg, .7), main: t.main, grow: t.grow || t.rest[0], on: t.on, warn: t.warn, strip: t.light ? t.text : t.bg };
}
if (typeof module !== 'undefined') module.exports = { DEFAULT_THEME, THEMES, themeColours };
