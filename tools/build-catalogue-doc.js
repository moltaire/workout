// Checks catalog.js and writes docs/catalogue.md for review. Not needed to run the app.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const C = require(path.join(root, 'catalog.js'));
const errors = [], bad = m => errors.push(m);
const srcOf = s => Array.isArray(s) ? s : C.SOURCES[s];
const strength = Object.entries(C.STRENGTH).flatMap(([l, xs]) => xs.map((x, i) => ({ ...x, ladder: l, rung: i + 1 })));
const all = [...strength, ...C.FINISHERS, ...C.WARMUP];

const seen = new Set();
for (const x of all) {
  if (seen.has(x.id)) bad(`duplicate id ${x.id}`);
  seen.add(x.id);
  if (!C.HOW[x.id]) bad(`${x.id}: no description`);
  if (!x.cues || !x.cues.length) bad(`${x.id}: no cues`);
  if (!['guide', 'convention'].includes(x.basis)) bad(`${x.id}: bad basis`);
  if (x.basis === 'guide' && !x.src.length) bad(`${x.id}: 'guide' without a source`);
  for (const s of x.src) if (!srcOf(s)) bad(`${x.id}: unknown source ${s}`);
  for (const n of x.needs || []) if (!C.EQUIPMENT[n]) bad(`${x.id}: unknown equipment ${n}`);
}
for (const id in C.HOW) if (!seen.has(id)) bad(`description for unknown exercise ${id}`);
for (const x of strength) {
  if (!C.LADDERS[x.ladder]) bad(`${x.id}: unknown ladder ${x.ladder}`);
  if (!(x.work > 0)) bad(`${x.id}: no work time`);
  if (!x.muscles || !x.muscles.length) bad(`${x.id}: no muscles`);
  if (x.range && !(x.range[0] < x.range[1])) bad(`${x.id}: bad range`);
}
for (const l in C.LADDERS) if (!C.STRENGTH[l]) bad(`empty ladder ${l}`);

const can = (x, has) => (x.needs || []).every(n => has.includes(n));
const targets = [['push'], ['pull'], ['legs', 'squat'], ['legs', 'hinge'], ['core']];
const cover = Object.values(C.SETUPS).map(s => [s.name, targets.map(([slot, pat]) =>
  strength.filter(x => can(x, s.has) && C.LADDERS[x.ladder].slot === slot && (!pat || C.LADDERS[x.ladder].pattern === pat)).length)]);
for (const [name, counts] of cover) counts.forEach((c, i) => { if (c < 2) bad(`${name}: fewer than 2 options for ${targets[i].join('/')}`); });

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const range = x => { const r = x.range || (x.mode === 'hold' ? [15, 40] : [6, 12]); return `${r[0]}–${r[1]}${x.mode === 'hold' ? ' s' : ''}${x.sides ? ' per side' : ''}`; };
const short = { chair: 'chair', dumbbell: 'dumbbell or kettlebell', band: 'band', bandDoor: 'band door anchor', ringsDoor: 'door rings', ringsFree: 'free rings', bar: 'bar', dipBars: 'dip bars' };
const needs = x => (x.needs || []).map(n => short[n]).join(' + ') || '–';
const srcs = x => (x.basis === 'convention' ? ['*convention*'] : []).concat(x.src.map(srcOf).map(([t, u]) => `[${t}](${u})`)).join('<br>');
const n = b => all.filter(x => x.basis === b).length;

let md = `# Exercise catalogue

Generated from \`catalog.js\` by \`tools/build-catalogue-doc.js\`. Edit the data, not this file.

**${all.length} exercises:** ${strength.length} for strength, ${C.FINISHERS.length} for finishers, ${C.WARMUP.length} for warm-ups.

- **Order:** each table runs from easy to hard. The app moves you down the table as you progress, unless noted.
- **Sources:** ${n('guide')} exercises have a matching reference. ${n('convention')} are marked *convention*: common coaching practice without a direct source. A link beside *convention* covers a closely related exercise.
- **Reference quality:** ACE is a professional certification body. free-exercise-db is a community dataset, useful as a description but not as scientific evidence. ACE pages were found through search and not read in full.
- **Rep ranges and the order of exercises** are design judgement, apart from the push-up loads measured by Ebben et al.

## Options per setup

| Setup | Push | Pull | Squat | Hinge | Core |
|---|---|---|---|---|---|
${cover.map(([nm, c]) => `| ${nm} | ${c.join(' | ')} |`).join('\n')}

`;
for (const [slot, title] of [['push', 'Push'], ['pull', 'Pull'], ['legs', 'Legs'], ['core', 'Core']]) {
  md += `## ${title}\n\n`;
  for (const [id, l] of Object.entries(C.LADDERS).filter(([, l]) => l.slot === slot)) {
    md += `### ${l.name}\n\n${l.load ? 'These take turns. You progress by adding resistance, not by moving down the table.\n\n' : ''}| # | Exercise | Needs | Target | How it works | Cues | Source |\n|---|---|---|---|---|---|---|\n`;
    md += C.STRENGTH[id].map((x, i) => `| ${i + 1} | **${x.name}** | ${needs(x)} | ${range(x)} | ${C.HOW[x.id]} | ${x.cues.join('. ')}. | ${srcs(x)} |`).join('\n') + '\n\n';
  }
}
md += `## Finishers\n\n| Exercise | Impact | How it works | Cues | Source |\n|---|---|---|---|---|\n${C.FINISHERS.map(x => `| **${x.name}** | ${x.impact} | ${C.HOW[x.id]} | ${x.cues.join('. ')}. | ${srcs(x)} |`).join('\n')}\n\n`;
md += `## Warm-up\n\nStarts with one move to get going. Then comes an easier move for the first leg, push and pull exercise, such as knee push-ups before push-ups. 40-minute workouts add arm circles and cat-cow. Every move can be swapped or hidden.\n\n| Exercise | Impact | How it works | Cues | Source |\n|---|---|---|---|---|\n${C.WARMUP.map(x => `| **${x.name}** | ${x.impact} | ${C.HOW[x.id]} | ${x.cues.join('. ')}. | ${srcs(x)} |`).join('\n')}\n`;
fs.writeFileSync(path.join(root, 'docs/catalogue.md'), md);
console.log(`ok: ${all.length} exercises (${strength.length} strength), guide ${n('guide')}, convention ${n('convention')}`);
console.log(cover.map(([a, c]) => `${a}: push/pull/squat/hinge/core = ${c.join('/')}`).join('\n'));
