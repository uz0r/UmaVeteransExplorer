import {plans, allocate, colors, dirtSteps} from './tachyon.js';
import {e as escape, c as avatar, d as images} from './ui.js';
import {c as labels} from './constants.js';

const prefs = {budget:1, color:'', distance:0, style:0, blue:0, pink:0,
  white:0, role:'own', other:0, browse:0, sort:'perBook', ignoreUses:0, query:''};
const number = n => n.toFixed(1);
const count = n => n == null ? '—' : n.toLocaleString('en-US');
const ids = values => values.map(id => [id, labels[id]]);
function select(key, title, choices) {
  return `<label>${title}<select name="${key}">${choices.map(([value,name]) =>
    `<option value="${value}" ${prefs[key] === value ? 'selected' : ''}>${escape(name)}</option>`).join('')}</select></label>`;
}

function sparks(p, changedOnly = false) {
  return colors.map(color => {
    const f = p.own.find(s => s.category === color);
    const change = p.changes.find(c => c.f === f);
    if (!f || (changedOnly && !change)) return '';
    const name = color === 'green' && f.name.startsWith('Factor ') ? 'Unique' : f.name;
    return `<span class="tx-${color} ${change ? 'tx-change' : ''}">${escape(name)} ${f.stars}${change ? ' → ' + change.end : ''}★</span>`;
  }).join('');
}

function row(p) {
  const v = p.v;
  const white = p.whites.slice(0,4).map(({f}) => `${escape(f.name)} ${f.stars}★`).join(' · ');
  const active = prefs.role !== 'own';
  const metrics = active ? v.activeMetrics : v.ownMetrics;
  const blue = p.changes.find(c => c.f.category === 'blue');
  const total = metrics.blueStars + (blue ? blue.end - blue.f.stars : 0);
  const dirtAfter = p.dirt + p.cost;
  const repeats = p.repeats.map(w => `${escape(w.f.name)} ×${w.copies} (${w.stars}★)`).join(' · ');
  const extra = prefs.role === 'great' ? `<details open><summary>${p.repeats.length} repeated whites · ${p.repeats.filter(w=>w.copies===3).length} triples</summary>${repeats}</details>`
    : prefs.role === 'dirt' ? `<small>Line Dirt ${p.dirt}${p.cost ? " → " + dirtAfter : ""}★ · starting ranks +${dirtSteps(p.dirt+prefs.other)}${p.cost ? " → +" + dirtSteps(dirtAfter+prefs.other) : ""} · ${p.g1} G1 wins (${p.dirtWins} dirt)</small>` : '';
  return `<article class="tx-row">
    <button data-id="${v.id}">${avatar(v.cardId,v.name,'sm')}<span><b>${escape(v.name)}</b>
      <small>#${v.id} · ${escape(v.date)}</small><small>${count(p.uses)} parent uses · ${p.g1} G1</small></span></button>
    <div><div class="tx-sparks">${sparks(p)}</div>
      <small>${prefs.browse ? '' : p.cost + ' report(s) · '}${active ? 'Line' : 'Own'} blue ${total}★ · ${p.whites.length}/${p.fit.entries.length} own whites counted${p.fit.mixed ? " · Mixed skills −"+Math.round(p.fit.penalty*100)+"%" : ""}</small>
      ${extra}<small>${white || 'No own whites'}</small></div>
    <div><b>${prefs.browse ? 'Fit ' + number(p.quality) : number(p.perBook) + ' / report'}</b>
      ${prefs.browse ? '' : `<small>Quality ${number(p.quality)} → ${number(p.after)}</small>`}
      <details><summary>Score details</summary>
        ${prefs.role === 'dirt' ? `Line Dirt +${8*p.dirt}<br>Starting ranks +${12*dirtSteps(p.dirt+prefs.other)}`
        : `Own whites +${number(p.whitePoints)}<br>Parents +${number(p.parentPoints)}<br>Repeats +${prefs.role === 'great' ? number(4*p.overlap) : 0}`}<br>G1 +${number(p.racePoints)} · ×${p.coverage.toFixed(2)} value<br>Uses +${number(p.popularity)}<br>Upgrade +${number(p.gain)}
      </details></div></article>`;
}

export function renderTachyon(veterans, open) {
  const root = document.querySelector('#view');
  const whites = new Map();
  for (const v of veterans) for (const f of v.activeFactors) {
    if (['race','scenario','skill'].includes(f.category)) whites.set(f.baseId,f.name);
  }
  if (!whites.has(prefs.white)) prefs.white = 0;
  const distance = ids([310,320,330,340]), style = ids([210,220,230,240]);
  root.innerHTML = `<section class="panel tx">
    <h2>Tachyon · Spark Research Reports</h2>
    <p>One report adds one star to an existing own spark, up to 3★. White sparks stay unchanged. Select a veteran to inspect the full line.</p>
    <div class="tx-controls">
      ${select('role','Evaluate as',[['own','Grandparent'],['great','Great-grandparent'],['dirt','Dirt donor'],['active','Direct parent']])}
      ${select('browse','Mode',[[0,'Plan upgrades'],[1,'Current role fit']])}
      ${select('other','Other line · Dirt',Array.from({length:10},(_,n)=>[n,n+'★']))}
      ${select('budget','Reports available',[[1,'1 report'],[2,'2 reports'],[3,'3 reports']])}
      ${select('color','Upgrade', [['','Best color'],['blue','Blue only'],['pink','Pink only'],['green','Green only']])}
      ${select('distance','Target distance',[[0,'Any distance'],...distance])}
      ${select('style','Target strategy',[[0,'Any strategy'],...style])}
      ${select('white','Priority white',[[0,'Default weights'],...[...whites].sort((a,b)=>a[1].localeCompare(b[1]))])}
      ${select('blue','Require own blue',[[0,'Any blue'],...ids([10,20,30,40,50])])}
      ${select('pink','Require own pink',[[0,'Any pink'],...distance,...style,...ids([110,120])])}
      ${select('ignoreUses','Popularity',[[0,'Small bonus'],[1,'Ignore uses']])}
      ${select('sort','Rank by',[['perBook','Value per report'],['after','Quality after'],['uses','Parent uses'],['g1','Own G1 wins'],['ownWhite','Own white quality']])}
      <label>Limit pool<input type="search" value="${escape(prefs.query)}" placeholder="Name or ID"></label>
    </div>
    <p id="tx-help"></p>
    <details><summary>How recommendations work</summary>
      Grandparents score own colored sparks plus weighted whites × 1.5. Direct parents add 25% of parent points.
      Great-grandparents score 20% of own colored points, own whites, 10% of parent points and 4× weighted overlap.
      Dirt donors score 8 per line Dirt star, 12 per starting rank and 1 per G1 win (2 for dirt).
      Each own G1 adds 1.5 points (0.5 for great-grandparents, separate weights above for Dirt). Direct parents also gain 0.5 per shared G1 with either parent.
      All roles allow up to 6 popularity points.
      Distance and strategy boost matching pinks and selected skills such as Corners and Straightaways. Priority white adds weight per copy.
      Value = upgrade points × (1 + quality after / 100) × G1 coverage. Coverage scales from 0.5 at zero wins to 1 at 24+ wins, a heuristic for future overlap. The plan maximizes total value within the filtered pool.
      Rows show the best individual option by value per report, or highest final quality when sorted by that metric.
      These are heuristics, not activation odds. Unique skills use a flat weight. Missing counts show —.
    </details>
    <div id="tx-result"></div></section>`;
  const result = root.querySelector('#tx-result');
  let limit = 40;
  function update() {
    const donor = prefs.role === 'dirt';
    root.querySelector('#tx-help').textContent = {
      own:'Grandparent · Only this veteran’s own sparks count. Parents are excluded.',
      great:'Great-grandparent · Matching whites across the veteran and both parents drive the score. Triples earn extra weight. Own colored sparks count at 20%.',
      dirt:'Dirt donor · Only own Dirt can be upgraded. Current role fit includes inherited Dirt. Starting ranks use both lines at 1 / 4 / 7 / 10★, capped at A. G1 wins are past results, not a schedule forecast.',
      active:'Direct parent · Own sparks plus 25% of the two parents’ spark points.'
    }[prefs.role];
    for (const key of ['color','budget','other','sort','white','distance','style']) {
      const hidden = key === 'other' ? !donor : ['white','distance','style'].includes(key) ? donor :
        prefs.browse || (key === 'color' && donor);
      root.querySelector('[name="'+key+'"]').parentElement.hidden = !!hidden;
    }
    const settings = donor ? {...prefs,color:'pink',white:0,distance:0,style:0} : prefs;
    const query = prefs.query.toLowerCase().trim().replace(/^#/,'');
    const groups = veterans.filter(v => `${v.name} ${v.id} ${v.cardId}`.toLowerCase().includes(query))
      .map(v => plans(v,settings)).filter(group => group.length);
    const picks = prefs.browse ? [] : allocate(groups,prefs.budget);
    const sort = prefs.browse ? "quality" : prefs.sort;
    const metric = prefs.sort === 'after' ? 'after' : 'perBook';
    const rows = groups.map(group => group.reduce((a,b) => a[metric] >= b[metric] ? a : b))
      .sort((a,b) => (b[sort] ?? -1) - (a[sort] ?? -1) || b.perBook - a.perBook || b.after - a.after);
    result.innerHTML = rows.length ? `${prefs.browse ? "" : `<div class="tx-plan">
      <strong>Recommended split · ${picks.reduce((sum,p)=>sum+p.cost,0)} / ${prefs.budget} used</strong>
      ${picks.map(p => `<button data-id="${p.v.id}">${escape(p.v.name)} #${p.v.id} · ×${p.cost}
        <span class="tx-sparks">${sparks(p,true)}</span></button>`).join('')}</div>`}
      <h3>${rows.length} eligible veterans</h3>${rows.slice(0,limit).map(row).join('')}
      ${rows.length > limit ? '<button class="button" id="tx-more">Show more</button>' : ''}`
      : '<p>No matches. Try Current role fit or clear filters.</p>';
    images(result);
  }
  root.querySelectorAll('select').forEach(node => node.onchange = () => {
    prefs[node.name] = typeof prefs[node.name] === 'number' ? Number(node.value) : node.value;
    limit = 40;
    update();
  });
  root.querySelector('input').oninput = e => { prefs.query = e.target.value; limit = 40; update(); };
  result.onclick = e => {
    const button = e.target.closest('button');
    if (button?.dataset.id) open(veterans, Number(button.dataset.id), prefs);
    if (button?.id === 'tx-more') { limit += 40; update(); }
  };
  update();
}
