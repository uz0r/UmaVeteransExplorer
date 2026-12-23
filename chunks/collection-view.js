import {coverage,focus} from './collection.js';
import {e as esc} from './ui.js';

let selected, strategy=0;
const link = v => `<button type="button" data-veteran="${v.id}">${esc(v.name)} #${v.id}</button>`;

export function collectionView(veterans,data) {
  const rows = coverage(veterans);
  const priority = [...rows].sort((a,b)=>a.priority-b.priority);
  const current = rows.find(row=>row.id===selected) ?? priority[0];
  const {goals,lines,loops,general} = focus(veterans,current.id,data,strategy);
  const needDepth = priority.filter(r=>r.level==='Broad' && !r.deep.length).map(r=>r.name);
  const cards = rows.map(row=>`<button type="button" aria-pressed="${row===current}" data-distance="${row.id}">
    <b>${row.name}</b> <em>${row.level}</em>
    <strong>${row.breadth} <small>ready ${row.breadth===1 ? "character" : "characters"}</small></strong>
    <small>Ready ${row.good.length} · Own pinks ${row.own.length}</small>
    <small>Lines ≥4★ · ${row.strong.length} &nbsp; ≥7★ · ${row.deep.length}</small>
  </button>`).join('');
  const actions = goals.map(g=>{
    const title = g.match ? 'Ready' : g.seen ? 'Rebuild' : 'Look for / borrow';
    const first = g.parents[0], second = g.parents[1];
    const path = first ? `${link(first)} + ${second ? link(second) : 'borrow a different 3★ '+current.name+' donor'}`
      : 'Find a different 2–3★ '+current.name+' donor first';
    const total = g.stars + (first && !second ? 3 : 0);
    return `<article><small>${title}</small><b>${esc(g.name)} · ${esc(g.skill)}</b>
      <p>${esc(g.reason)}</p>
      ${g.match ? link(g.match) : path}
      ${!g.match && first ? `<small>${total}★ from parents · aim for ${Math.max(2,7-total)}★ own ${current.name} for a 7★+ line</small>` : ''}
    </article>`;
  }).join('');
  const quartets = loops.map(({group,base,wins,repeats})=>`<article>
    <div>${group.map(link).join(' · ')}</div>
    <small>Pair averages · ${base==null?'base affinity unavailable':base.toFixed(1)+' base affinity'} · ${wins.toFixed(1)} shared G1 · ${repeats.toFixed(1)} shared counted skills</small>
    <small>${group.filter(v=>v.mainPink?.baseId===current.id).length}/4 carry ${current.name} on the veteran</small>
  </article>`).join('');
  return `<section class="panel roadmap">
    <h2>Breeding roadmap</h2>
    <p>${priority[0].level==='Broad'?'All four distances have breadth.': 'Build next · '+priority.filter(r=>r.level!=='Broad').map(r=>r.name).join(' → ')+'.'}
    ${needDepth.length ? 'Build a first 7★ line · '+needDepth.join(' / ')+'.' : ''}
    Select a distance to compare lines and breeding targets.</p>
    <div class="distance-list">${cards}</div>
    <details><summary>How coverage is counted</summary>
    Ready donors have 2★+ own distance, 2★+ blue, 10+ own whites and 18+ distinct G1 wins. Outfits of one character count once for breadth.
    Line totals include only the veteran and two parents. Gap means fewer than two distinct ready donors or fewer than two characters with a 4★ line. Broad needs four of each. These cutoffs are planning heuristics.</details>
    <label class="fit-style">Skill priorities for crosses and loops<select id="road-style">${['Any','Front Runner','Pace Chaser','Late Surger','End Closer'].map((name,i)=>{
      const value=i ? 200+i*10 : 0;
      return `<option value="${value}" ${strategy===value?'selected':''}>${name}</option>`;
    }).join('')}</select></label>
    <h3>${current.name} · strongest existing lines</h3>
    <div>${lines.map(({v,stars})=>`${link(v)} ${stars}★`).join(' · ') || 'No matching pink in active lines yet.'}</div>
    <h3>Unique skills to build around</h3>
    <p>Global shortlist · December 2026. Check each course and strategy. Missing outfits may still be owned. For a new run, check that the trainee can reach A in ${current.name}. Only the two donors’ own distance stars carry into the new line.</p>
    <div class="road-grid">${actions}</div>
    <h3>${general ? 'General' : current.name} loop candidates</h3>
    ${general ? '<p>Fewer than four distinct donors with 2★+ own '+current.name+'. Showing general rotations instead.</p>' : ''}
    <p>Four different characters to rotate. Try the first pair to train the third, then the last pair to train the first. Check the distance pinks before committing.</p>
    <div class="road-grid">${quartets || 'At least four different characters are needed.'}</div>
    <details><summary>Method and references</summary>
      Loops compare all six pairs among up to 18 top character representatives using donor quality, base affinity when available, shared G1 and shared own skill sparks. They are suggested rotations, not historical loops or exact inheritance odds.
      The curated list checks outfit and green spark. Suggested crosses use own pinks, donor quality, shared G1 and target affinity when available.
      <a href="https://uma-reference.b-cdn.net/guide/advanced-breeding-strategy/parents-to-try-making" target="_blank" rel="noopener">Parent guide</a> ·
      <a href="https://uma.guide/guides/parenting-in-umamusume" target="_blank" rel="noopener">Parenting</a> ·
      <a href="https://gametora.com/umamusume/legacies" target="_blank" rel="noopener">Legacy loops</a>
    </details>
  </section>`;
}

export function bindCollection(veterans,data,open) {
  const root = document.querySelector('.roadmap');
  const refresh = () => {
    root.outerHTML = collectionView(veterans,data);
    bindCollection(veterans,data,open);
  };
  root.querySelector('#road-style').onchange = event => {
    strategy=Number(event.target.value);
    refresh();
  };
  root.onclick = event => {
    const button = event.target.closest('button');
    if (button?.dataset.distance) {
      selected = Number(button.dataset.distance);
      refresh();
    }
    if (button?.dataset.veteran) open(veterans,Number(button.dataset.veteran),{
      distance:selected ?? coverage(veterans).sort((a,b)=>a.priority-b.priority)[0].id,
      style:strategy,role:'own'
    });
  };
}
