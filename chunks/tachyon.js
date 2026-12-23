import {whiteFit} from './skill-fit.js';
import {dirtG1, g1Wins} from './g1.js';
// Heuristic utility units, not inheritance probabilities.
export const colors = ['blue', 'pink', 'green'];
export function uses(v) {
  const n = v.raw.succession_num;
  return n != null && n !== '' && Number.isSafeInteger(+n) && +n >= 0 ? +n : null;
}

function starValue(f, prefs) {
  if (f.category === 'green') return 2;
  if (f.category === 'blue') return f.baseId === 40 ? 4 : 6;
  if (f.baseId === prefs.distance || f.baseId === prefs.style) return 10;
  if (f.baseId >= 310) return prefs.distance ? 1 : 8;
  if (f.baseId >= 210) return prefs.style ? 1 : 5;
  return 6;
}

export function dirtSteps(stars) {
  return [1,4,7,10].filter(n => stars >= n).length;
}

function repeatedWhites(nodes, prefs) {
  const groups = new Map();
  for (const node of nodes) {
    const seen = new Set();
    for (const {f,value} of whiteFit(node,prefs).entries) {
      if (!value || seen.has(f.baseId)) continue;
      seen.add(f.baseId);
      if (!groups.has(f.baseId)) groups.set(f.baseId,{f, copies:0, stars:0, value:0});
      const w = groups.get(f.baseId);
      w.copies++;
      w.stars += f.stars;
      w.value += value;
    }
  }
  return [...groups.values()].filter(w => w.copies > 1)
    .sort((a,b) => b.value * (b.copies-1) - a.value * (a.copies-1));
}

export function plans(v, prefs) {
  const own = v.ownFactors.filter(f => colors.includes(f.category) && [1,2,3].includes(f.stars));
  if (['blue','pink'].some(key => prefs[key] &&
    !own.some(f => f.category === key && f.baseId === prefs[key]))) return [];
  const great = prefs.role === 'great', donor = prefs.role === 'dirt';
  const repeats = repeatedWhites(prefs.role === 'own' ? [v.ownFactors] :
    [v.ownFactors,v.lineage[10].factors,v.lineage[20].factors],prefs);
  const overlap = repeats.reduce((sum,w) => sum + (w.copies - 1) * w.value,0);
  const wins = g1Wins(v.wins);
  const dirtWins = wins.filter(id => dirtG1.has(id)).length;
  const g1 = wins.length;
  const shared = [10,20].reduce((total,pos) =>
    total + g1Wins(v.lineage[pos].wins).filter(id => wins.includes(id)).length,0);
  const racePoints = great ? 0.5*g1 : donor ? g1+dirtWins : 1.5*g1 + (prefs.role === 'active' ? 0.5*shared : 0);
  const coverage = 0.5 + 0.5 * Math.min(g1/24,1);
  const dirt = v.activeFactors.filter(f => f.baseId === 120).reduce((sum,f) => sum + f.stars,0);
  if (donor && !dirt) return [];
  const other = prefs.other ?? 0;
  const parents = prefs.role === 'own' ? [] : [...v.lineage[10].factors, ...v.lineage[20].factors];
  const fit = whiteFit(v.ownFactors,prefs);
  const whites = fit.entries.filter(w=>w.value);
  const ownWhite = fit.total;
  const line = parents.reduce((sum,f) => sum + (colors.includes(f.category)
    ? starValue(f,prefs) * f.stars : 0), whiteFit(parents,prefs).total);
  const popularity = prefs.ignoreUses ? 0 : Math.min(6, 1.5 * Math.log10(1 + (uses(v) ?? 0)));
  const main = own.reduce((sum,f) => sum + starValue(f,prefs) * f.stars, 0);
  const whitePoints = (great ? 1 : 1.5) * ownWhite;
  const parentPoints = (great ? 0.1 : 0.25) * line;
  let quality = main + whitePoints + parentPoints + popularity;
  if (great) quality = 0.2 * main + whitePoints + parentPoints + 4 * overlap + popularity;
  if (donor) quality = 8*dirt + 12*dirtSteps(dirt+other) + popularity;
  quality += racePoints;
  const options = own.filter(f => !prefs.color || f.category === prefs.color);
  const best = [];
  function visit(index, cost, gain, changes) {
    if (prefs.browse || index === options.length || cost === prefs.budget) {
      if (!cost && !prefs.browse) return;
      // Favor upgrades on reusable lines. Compare allocations by total added value.
      const benefit = gain * (1 + (quality + gain) / 100) * coverage;
      if (!best[cost] || best[cost].benefit < benefit) {
        best[cost] = {v, own, fit, whites, ownWhite, whitePoints, parentPoints, popularity, quality, changes,
          repeats, overlap, dirt, dirtWins, g1, shared, racePoints, coverage,
          cost, gain, benefit, perBook:cost ? benefit / cost : 0, after:quality + gain, uses:uses(v)};
      }
      return;
    }
    const f = options[index];
    visit(index + 1, cost, gain, changes);
    if (donor && f.baseId !== 120) return;
    for (let n = 1; n <= Math.min(3 - f.stars, prefs.budget - cost); n++) {
      const end = f.stars + n;
      const extra = donor ? 8*n + 12*(dirtSteps(dirt+other+n) - dirtSteps(dirt+other))
        : starValue(f,prefs) * n * (great ? 0.2 : 1);
      visit(index + 1, cost + n, gain + extra, [...changes, {f,end}]);
    }
  }
  visit(0, 0, 0, []);
  return best.filter(Boolean);
}

// Multiple-choice knapsack. Each veteran may contribute at most one plan.
export function allocate(groups, budget) {
  let dp = Array.from({length:budget + 1}, () => ({benefit:0, picks:[]}));
  for (const group of groups) {
    const next = dp.slice();
    for (const plan of group) {
      for (let i = plan.cost; i <= budget; i++) {
        const prev = dp[i - plan.cost];
        const benefit = prev.benefit + plan.benefit;
        if (benefit > next[i].benefit) next[i] = {benefit, picks:[...prev.picks, plan]};
      }
    }
    dp = next;
  }
  return dp[budget].picks;
}
