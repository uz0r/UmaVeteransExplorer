import {plans, uses} from './tachyon.js';
import {e as escape, c as avatar, d as images, f as spark} from './ui.js';

const roles = {own:'Grandparent',great:'Great-grandparent',active:'Direct parent',dirt:'Dirt donor'};

// Midrank percentiles keep tied veterans together across differently scaled roles.
function percentiles(rows, value) {
  const sorted = rows.slice().sort((a,b) => value(a)-value(b));
  const result = new Map();
  for (let i=0; i<sorted.length;) {
    let end = i+1;
    while (end<sorted.length && value(sorted[end]) === value(sorted[i])) end++;
    const rank = Math.round(50 * (i+end) / sorted.length);
    while (i<end) result.set(sorted[i++],rank);
  }
  return result;
}

export function cleanupPool(veterans) {
  const copies = new Map();
  const bestRace = new Map();
  for (const v of veterans) {
    for (const id of new Set(v.ownFactors.map(f=>f.baseId))) copies.set(id,(copies.get(id) ?? 0)+1);
    bestRace.set(v.cardId,Math.max(bestRace.get(v.cardId) ?? 0,v.rankScore));
  }
  const rows = veterans.map(v => {
    const fits = {};
    for (const role of Object.keys(roles)) fits[role] = plans(v,{browse:1,role,ignoreUses:1})[0];
    return {v,fits,ranks:{}};
  });
  for (const role of Object.keys(roles)) {
    const applicable = rows.filter(r=>r.fits[role]);
    const ranks = percentiles(applicable,r=>r.fits[role].quality);
    for (const r of applicable) r.ranks[role] = ranks.get(r);
  }
  for (const r of rows) {
    const {v,fits,ranks} = r;
    const flags = [];
    const rare = fits.own.fit.entries.filter(w=>copies.get(w.f.baseId)<=2);
    if (rare.length) flags.push('Rare own whites (≤2 veterans): '+rare.map(w=>w.f.name).join(', '));
    if (bestRace.get(v.cardId) === v.rankScore) flags.push('Best training score for this outfit');
    if (v.mainPink?.stars === 3) flags.push('3★ pink');
    if (fits.own.g1 >= 22) flags.push('Broad G1 schedule');
    if (fits.own.dirt >= 4) flags.push('Dirt line ≥4★');
    if (v.raw.memo || +v.raw.icon_type > 0) flags.push('Marked or annotated');
    if (+v.raw.use_type > 0) flags.push('In use');
    if (uses(v) == null) flags.push('Unknown usage');
    if (uses(v)>0) flags.push('Previously used');
    r.best = Math.max(...Object.values(ranks));
    if (r.best >= 75) flags.push('Top quarter in at least one role');
    r.flags = flags;
    r.keep = r.best + 8 * flags.length + Math.min(30,10*Math.log10(1+(uses(v) ?? 0)));
    r.locked = Number(v.raw.is_locked) !== 0;
  }
  return rows.sort((a,b)=>a.keep-b.keep || a.best-b.best ||
    a.fits.own.g1-b.fits.own.g1 || a.v.id-b.v.id);
}

export function renderCleanup(veterans,open) {
  const root = document.querySelector('#view');
  const pool = cleanupPool(veterans);
  root.innerHTML = `<section class="panel tx">
    <h2>Cleanup · review shortlist</h2>
    <p>Review only. Nothing is deleted. Check race teams, favorites and personal goals in game.
    Lower keep scores come first. Keep = best role percentile + 8 per caution + up to 30 for parent uses. Locks do not affect rank. Higher percentiles are better.
    Dirt donors are compared with other Dirt lines. Scores use general weights without popularity.</p>
    <div class="tx-controls">
      <label>Locks<select name="locks"><option>All veterans</option><option>Unlocked only</option></select></label>
      <label>Keep signals<select name="flags"><option>Show all</option><option>No cautions</option></select></label>
      <label>Sort by<select name="order"><option>Lowest keep score</option><option>Weakest across roles</option><option>Fewest G1 wins</option></select></label>
      <label>Find<input type="search" placeholder="Name or ID"></label>
    </div><div id="cleanup-results"></div></section>`;
  const result = root.querySelector('#cleanup-results');
  const [locks,flags,order] = root.querySelectorAll('select');
  const search = root.querySelector('input');
  function update() {
    const query = search.value.trim().toLowerCase().replace(/^#/,'');
    const rows = pool.filter(r => (!locks.selectedIndex || !r.locked) &&
      (!flags.selectedIndex || !r.flags.length) && `${r.v.name} ${r.v.id}`.toLowerCase().includes(query));
    if (order.selectedIndex === 1) rows.sort((a,b)=>a.best-b.best);
    if (order.selectedIndex === 2) rows.sort((a,b)=>a.fits.own.g1-b.fits.own.g1);
    result.innerHTML = `<h3>${rows.length} / ${pool.length} for review · ${pool.filter(r=>r.locked).length} locked in dump</h3>` +
      rows.map(({v,fits,ranks,flags,locked,best,keep}) => `<article class="tx-row">
      <button data-id="${v.id}">${avatar(v.cardId,v.name,'sm')}<span><b>${escape(v.name)}</b>
        <small>#${v.id} · ${escape(v.date)} · ${locked ? 'Locked / unknown' : 'Unlocked'}</small>
        <small>Rank score ${v.rankScore} · ${uses(v) ?? '—'} uses</small></span></button>
      <div><span class="tx-blue">${escape(spark(v.mainBlue))}</span> · <span class="tx-pink">${escape(spark(v.mainPink))}</span>
        <small>${fits.own.g1} G1 wins · ${fits.own.whites.length} own whites · ${fits.great.repeats.length} repeated whites · ${fits.own.dirt}★ line Dirt</small>
        <small>${escape(flags.join(' · ') || 'No keep signals detected')}</small></div>
      <div><b>Keep ${keep.toFixed(1)}</b><small>Best percentile ${best}</small>${Object.entries(ranks).map(([key,val])=>`<small>${roles[key]} · ${val}</small>`).join('')}</div>
      </article>`).join('');
    images(result);
  }
  result.onclick = e => {
    const button = e.target.closest('button[data-id]');
    if (button) open(veterans,Number(button.dataset.id));
  };
  order.onchange = locks.onchange = flags.onchange = search.oninput = update;
  update();
}
