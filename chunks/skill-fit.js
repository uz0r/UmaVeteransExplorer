import {c as labels, D as distances, d as strategies} from './constants.js';

// Factor base IDs, not purchased skill IDs. Restrictions checked against
// uma.moe/resources/current/skills.json. Multiple values within a dimension are OR.
const rules = new Map();
function group(targets, ...ids) {
  for (const id of ids) rules.set(id,targets);
}
for(let i=0;i<4;i++){
  const style = 210+i*10, distance = 310+i*10;
  for(let j=0;j<7;j++){
    group([style],201240+i*70+j*10);
    group([distance],200960+i*70+j*10);
    if(j<3){
      group([style],200530+i*30+j*10);
      group([distance],200650+i*30+j*10);
    }
  }
  group([style],201520+i*10);
}
group([210],202390,202460);
group([220],201900,202370,202410);
group([230],201690,202120,202150,202450,202540);
group([240],202020,202380,202490);
group([310],202040);
group([320],202110,202500);
group([330],201700,202080,202090,202100,202130);
group([340],202010,202070,202560);
group([220,340],202190,202480);
group([230,340],202420);
group([220,330],202430);
group([310,320],202400);
group([220,230],202470);
group([330,340],202520);
group([320,330],202530);

const paceCore = new Set([201590,200490,210090,210150]);
const paceZero = new Set([200450,210050,210250]);
const premium = new Set([200010,200020,200170,200180,200190,200200,200330,
  200360,200460,200510,201590,201610,201650,201660,202370]);
export function profile(p={}) {
  return {style:p.style || strategies[p.strategy] || 0,
    distance:distances[p.distance] || Number(p.distance) || 0,white:p.white || 0};
}

export function evaluate(f,p) {
  const id = f.baseId;
  const tags = rules.get(id) ?? [];
  const styles = tags.filter(t=>t<300);
  const distances = tags.filter(t=>t>300);
  const styleMiss = !!(p.style && styles.length && !styles.includes(p.style));
  const distanceMiss = !!(p.distance && distances.length && !distances.includes(p.distance));
  let weight = 0, reason = '';
  if (styleMiss || distanceMiss) reason = tags.map(t=>labels[t]).join(' / ');
  else if (p.style===220 && paceZero.has(id)) reason = 'Pace preference';
  else if (p.style===220 && paceCore.has(id)) {weight=4; reason='Pace priority';}
  else if (p.style===210 && [201600,200530,200430].includes(id)) {weight=4;reason='Front priority';}
  else if (p.style===240 && id===200640) {weight=4;reason='End priority';}
  else if (tags.includes(p.style) || tags.includes(p.distance)) {weight=2.6;reason='Profile match';}
  else if (premium.has(id)) {weight=2;reason='General priority';}
  else if (f.category==='skill') {weight=tags.length ? 1.2 : 0.8;reason='Other skill';}
  else if (f.category==='scenario') {weight=2.3;reason='Scenario';}
  else if (f.category==='race') {weight=0.35;reason='Race';}
  if (weight && p.white===id) {weight+=5;reason+=' + selected';}
  return {f,reason,styles,styleMiss,distanceMiss,value:weight*(0.4+0.2*f.stars)};
}

export function whiteFit(factors,p) {
  const entries = factors.filter(f=>['skill','scenario','race'].includes(f.category))
    .map(f=>evaluate(f,p)).sort((a,b)=>b.value-a.value);
  const skills = entries.filter(w=>w.f.category==='skill');
  const off = skills.filter(w=>w.styleMiss).length;
  const counts = new Map();
  for(const w of skills) if(w.styles.length===1) {
    const key=w.styles[0];
    counts.set(key,(counts.get(key)??0)+1);
  }
  const single = [...counts.values()].reduce((sum,n)=>sum+n,0);
  const mixed = p.style ? off : single - Math.max(0,...counts.values());
  // Apply only to skills. Race and scenario factors cannot dilute the penalty.
  const penalty = Math.min(0.35, mixed*0.07);
  let total=0;
  for(const w of entries) {
    if(w.f.category==='skill') w.value*=1-penalty;
    total+=w.value;
  }
  return {entries,skills,total,penalty,mixed};
}

export function topSkills(fit) {
  const groups = new Map();
  for (const {f,value} of fit.skills) {
    if (!value) continue;
    if (!groups.has(f.baseId)) groups.set(f.baseId,{name:f.name,count:0,sum:0});
    const row = groups.get(f.baseId);
    row.count++;
    row.sum+=value;
  }
  return [...groups.values()].sort((a,b)=>b.sum-a.sum).slice(0,3)
    .map(row=>row.name+(row.count>1?' ×'+row.count:'')).join(' · ');
}
