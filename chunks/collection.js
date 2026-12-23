import {whiteFit} from './skill-fit.js';
import {plans} from './tachyon.js';
import {c as labels} from './constants.js';

const distances = [310,320,330,340];
// Exact outfits matter. This is a hand-curated shortlist, not a live tier list.
export const targets = [
  [105101,'Nishino Flower','Budding Blossom',[310,320],'Pace · acceleration when final corner timing fits'],
  [101401,'El Condor Pasa','Victoria por plancha ☆',[310,320],'Front / Pace · enter the final straight near the lead'],
  [106102,'King Halo (Cheer)','Louder! Tracen Cheer!',[310,320],'Late / End · especially straight finishes'],
  [101001,'Taiki Shuttle','Shooting for Victory!',[320],'Pace · check the second half of the final corner'],
  [102001,'Seiun Sky','Angling and Scheming',[320,330],'Front · lead on a final-leg corner'],
  [102701,'Mejiro Ryan',"Let’s Pump Some Iron!",[320,330],'Late / End · narrow position window on a corner'],
  [105901,'Mejiro Dober','Moving Past, and Beyond',[320,330],'Late / End · final-leg corner and position dependent'],
  [106802,'Kitasan Black (New Year)','Bring on the Banquet!',[330],'Front · Medium tracks with a suitable corner'],
  [106801,'Kitasan Black','Victory Cheer!',[340],'Front · long tracks with a straight at final-leg entry'],
  [100601,'Oguri Cap','Triumphant Pulse',[320,330,340],'General finishing speed · check position at 200 m remaining']
];

function distinct(list) {
  const seen = new Set();
  return list.filter(v => {
    if (seen.has(v.baseCharacterId)) return false;
    seen.add(v.baseCharacterId);
    return true;
  });
}
const ownStars = (v,id) => v.mainPink?.baseId === id ? v.mainPink.stars : 0;
const lineStars = (v,id) => v.activeFactors.reduce((sum,f)=>sum+(f.baseId===id ? f.stars : 0),0);
const ready = v => v.mainBlue?.stars>=2 && v.ownMetrics.whiteCount>=10 && v.wins.length>=18;
const shared = (a,b) => a.wins.filter(id => b.wins.includes(id)).length;

export function coverage(veterans) {
  return distances.map(id => {
    const own = veterans.filter(v=>ownStars(v,id)>0);
    const good = own.filter(v=>ownStars(v,id)>=2 && ready(v));
    const strong = veterans.filter(v=>lineStars(v,id)>=4);
    const deep = strong.filter(v=>lineStars(v,id)>=7);
    const breadth = distinct(good).length;
    const depth = distinct(strong).length;
    const level = breadth < 2 || depth < 2 ? 'Gap' : breadth < 4 || depth < 4 ? 'Thin' : 'Broad';
    return {id,name:labels[id],own,good,strong,deep,breadth,depth,level,
      priority:Math.min(breadth,depth)*10 + Math.min(9,breadth+depth)};
  });
}

function affinityOf(a,b,data) {
  const x = data?.index?.get(a), y = data?.index?.get(b);
  return x == null || y == null ? null : data.aff2[x*data.chars.length+y] ?? null;
}

// Compare six edges within four distinct characters. No assumption about a future trainee.
export function loopIdeas(pool, scores, data, prefs={}) {
  const shortlist = distinct(pool).slice(0,18);
  const skillMaps = shortlist.map(v=>new Map(whiteFit(v.ownFactors,prefs).skills
    .filter(w=>w.value>0).map(w=>[w.f.baseId,w.value])));
  const edges = shortlist.map((a,i)=>shortlist.map((b,j)=>{
    let repeated=0,weight=0;
    for(const [id,value] of skillMaps[i]) if(skillMaps[j].has(id)) {
      repeated++;
      weight+=Math.min(value,skillMaps[j].get(id));
    }
    return {base:affinityOf(a.baseCharacterId,b.baseCharacterId,data),wins:shared(a,b),repeated,weight};
  }));
  const options = [];
  for(let i=0;i<shortlist.length;i++) for(let j=i+1;j<shortlist.length;j++)
    for(let k=j+1;k<shortlist.length;k++) for(let l=k+1;l<shortlist.length;l++) {
      const group = [i,j,k,l].map(n=>shortlist[n]);
      const pairs = [edges[i][j],edges[i][k],edges[i][l],edges[j][k],edges[j][l],edges[k][l]];
      const avg = key => pairs.reduce((s,p)=>s+p[key],0)/6;
      const base = pairs.every(p=>p.base!=null) ? avg('base') : null;
      const wins = avg('wins'), repeats = avg('repeated');
      const score = group.reduce((s,v)=>s+scores.get(v),0)/4 + (base ?? 0) + 2*wins + 3*avg("weight");
      options.push({group,score,base,wins,repeats});
    }
  const picks = [];
  for(const idea of options.sort((a,b)=>b.score-a.score)) {
    if(picks.every(p=>p.group.filter(v=>idea.group.includes(v)).length<=2)) picks.push(idea);
    if(picks.length===2) break;
  }
  return picks;
}

export function focus(veterans,id,data,style=0) {
  const scores = new Map(veterans.map(v=>[v,plans(v,{role:'own',distance:id,style,browse:1,ignoreUses:1})[0].quality]));
  const pool = [...veterans].sort((a,b)=>scores.get(b)-scores.get(a));
  const donors = distinct(pool.filter(v=>ownStars(v,id)>=2).sort((a,b)=>
    scores.get(b)+15*ownStars(b,id)-scores.get(a)-15*ownStars(a,id)));
  const lines = distinct(pool.filter(v=>lineStars(v,id)>0).sort((a,b)=>
    lineStars(b,id)-lineStars(a,id) || scores.get(b)-scores.get(a)))
    .slice(0,3).map(v=>({v,stars:lineStars(v,id)}));
  const goals = targets.filter(t=>t[3].includes(id)).map(([card,name,skill,_,reason])=>{
    const char = Math.floor(card/100);
    const copies = pool.filter(v=>v.cardId===card);
    const match = copies.find(v=>v.ownFactors.some(f=>f.category==='green') &&
      ownStars(v,id)>=2 && ready(v));
    const available = donors.filter(v=>v.baseCharacterId!==char);
    // Only the two parents' own pinks survive on the next active line.
    const pairs = [];
    for(const [i,a] of available.entries()) for(const b of available.slice(i+1)) {
      const stars = ownStars(a,id)+ownStars(b,id);
      const score = scores.get(a)+scores.get(b)+stars*15+shared(a,b)
        +(affinityOf(char,a.baseCharacterId,data)??0)+(affinityOf(char,b.baseCharacterId,data)??0);
      pairs.push({parents:[a,b],stars,score});
    }
    const pair = pairs.sort((a,b)=>b.score-a.score)[0];
    const donor = available[0];
    return {card,name,skill,reason,match,seen:copies.length,parents:pair?.parents ?? (donor?[donor]:[]),
      stars:pair?.stars ?? (donor ? ownStars(donor,id) : 0)};
  }).sort((a,b)=>Number(!!a.match)-Number(!!b.match) || Number(!!b.seen)-Number(!!a.seen));
  const specialist = pool.filter(v=>ownStars(v,id)>=2);
  const general = distinct(specialist).length < 4;
  const loops = loopIdeas(general ? pool : specialist,scores,data,{distance:id,style});
  return {goals,lines,loops,general};
}
