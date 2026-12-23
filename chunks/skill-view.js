import {whiteFit,profile} from './skill-fit.js';
import {c as labels} from './constants.js';
import {e as escape} from './ui.js';

function options(ids,selected) {
  return ids.map(id=>`<option value="${id}" ${id===selected?'selected':''}>${labels[id]??'Any'}</option>`).join('');
}

function compare(v,settings) {
  const rows=settings?.ranked;
  if (!rows?.length) return '';
  const index=rows.findIndex(r=>r.veteran.id===v.id);
  if (index<0) return '';
  const current=rows[index], other=rows[index===0?1:0];
  const weights=Object.entries(settings.weights);
  const total=weights.reduce((s,[,w])=>s+Math.max(0,w),0)||1;
  const scale=settings.role==='foundation'?65:100;
  function points(row) {
    const values=weights.map(([key,w])=>[key,scale*Math.max(0,w)*row.components[key]/total]);
    if(scale===65) values.push(['foundation',row.score-values.reduce((s,[,n])=>s+n,0)]);
    return values;
  }
  const rival=other?Object.fromEntries(points(other)):{};
  const items=points(current).sort((a,b)=>b[1]-a[1]).map(([key,n])=>{
    const delta=n-(rival[key]??0);
    return `<span>${key} <b>${n.toFixed(1)}</b> ${other?'('+(delta>0?'+':'')+delta.toFixed(1)+')':''}</span>`;
  });
  return `<p>Original ranking #${index+1} · ${current.score.toFixed(1)} pts
    ${other?' · differences vs '+escape(other.veteran.name)+' #'+other.veteran.id+' ('+other.score.toFixed(1)+')':''}</p>
    <div class="fit-breakdown">${items.join('')}</div>`;
}

export function mountFit(root,veterans,v,settings) {
  const pref = profile(settings);
  root.innerHTML = `<h3>Why this veteran?</h3>${compare(v,settings)}
    <div class="fit-controls">
      <label>Strategy<select name="style">${options([0,210,220,230,240],pref.style)}</select></label>
      <label>Distance<select name="distance">${options([0,310,320,330,340],pref.distance)}</select></label>
      <label>Compare<select name="scope">
        <option value="ownFactors">Own · grandparent</option>
        <option value="activeFactors" ${['parent','active','great','foundation'].includes(settings?.role)?'selected':''}>Line · veteran + parents</option>
      </select></label>
    </div><div class="fit-content"></div>`;
  function render(){
    const scope = root.querySelector('[name=scope]').value;
    const fit = whiteFit(v[scope],pref);
    const rank = 1+veterans.filter(x=>whiteFit(x[scope],pref).total>fit.total+1e-8).length;
    const groups = new Map();
    for (const [node,factors] of [['Own',v.ownFactors],['Left',v.lineage[10].factors],['Right',v.lineage[20].factors]]) {
      if (scope==='ownFactors' && node!=='Own') continue;
      for(const f of factors.filter(f=>f.category==='skill')){
        if (!groups.has(f.baseId)) groups.set(f.baseId,[]);
        groups.get(f.baseId).push(node+' '+f.stars+'★');
      }
    }
    const unique = new Map();
    for(const w of fit.skills) {
      if(!unique.has(w.f.baseId)) unique.set(w.f.baseId,{...w,value:0});
      unique.get(w.f.baseId).value+=w.value;
    }
    const skills = [...unique.values()].sort((a,b)=>b.value-a.value);
    const counted=skills.filter(w=>w.value>0);
    const excluded=skills.filter(w=>!w.value);
    const chip = w=>`<div><b>${escape(w.f.name)} · ${w.value.toFixed(2)}</b>
      <small>${escape(w.reason)} · ${groups.get(w.f.baseId).join(' + ')}</small></div>`;
    const skillTotal = counted.reduce((sum,w)=>sum+w.value,0);
    const repeated = counted.filter(w=>groups.get(w.f.baseId).length>1);
    root.querySelector('.fit-content').innerHTML=`
      <p><strong>White fit #${rank} / ${veterans.length}</strong> · ${fit.total.toFixed(2)} points
      (${skillTotal.toFixed(2)} skills + ${(fit.total-skillTotal).toFixed(2)} race & scenario)
      · ${v.wins.length} own G1</p>
      <p>${counted.length} useful skill types · ${repeated.length} repeated · ${excluded.length} zero weight
      ${fit.mixed ? `<b class="fit-warning"> · ${fit.mixed} off-style copies · −${Math.round(fit.penalty*100)}% skill points</b>` : ''}</p>
      <div class="fit-list">${counted.slice(0,4).map(chip).join('') || 'No matching skills'}</div>
      ${excluded.length?`<h4>Zero weight</h4><div class="fit-list fit-zero">${excluded.map(chip).join('')}</div>`:''}
      <details><summary>All counted skills and scoring</summary>
        <div class="fit-list">${counted.map(chip).join('')}</div>
        <p>White fit ranks only white sparks. Overall rankings also use other factors. Each copy contributes weight × 0.6 / 0.8 / 1 for 1 / 2 / 3★.
        Each off-style copy cuts skill points by 7%, capped at 35%. Any strategy counts single-style skills outside the dominant style as mixed.
        Pace prioritizes Uma Stan, Nimble Navigator and Racing Spirit: Stamina. Prudent Positioning and Ignited Spirit WIT score zero by preference. These weights are heuristics.
        Changes here preview this veteran only.</p>
      </details>`;
  }
  root.onchange=e=>{if(e.target.name!=='scope')pref[e.target.name]=Number(e.target.value);render();};
  render();
}
