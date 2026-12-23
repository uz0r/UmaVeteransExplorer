import test from 'node:test';
import assert from 'node:assert/strict';
import {plans, allocate, uses, dirtSteps} from '../chunks/tachyon.js';

const blue = stars => ({baseId:10,category:'blue',stars});
const pink = (stars,baseId=330) => ({baseId,category:'pink',stars});
const white = {baseId:201590,category:'skill',stars:2};
function veteran(ownFactors, left=[], right=[]) {
  return {raw:{}, wins:[], ownFactors, activeFactors:[...ownFactors,...left,...right],
    lineage:{10:{factors:left},20:{factors:right}}};
}
const prefs = {budget:3,role:'own'};
test('only existing own colored sparks can change and source data stays intact',()=>{
  const v = veteran([blue(1),pink(2),white],[blue(1)]);
  const snapshot = structuredClone(v);
  assert.deepEqual(plans(v,prefs).map(p=>p.cost),[1,2,3]);
  assert.equal(plans(v,prefs)[2].changes.length,2);
  assert.deepEqual(v,snapshot);
  assert.equal(plans(v,{...prefs,color:'green'}).length,0);
  assert.equal(plans(veteran([blue(3),pink(3),white]),prefs).length,0);
  assert.equal(plans(veteran([{category:'green',stars:2}]),prefs)[0].changes[0].end,3);
});
test('grandparent ignores ancestors, great-grandparent rewards distinct copies',()=>{
  const v = veteran([blue(2),white],[white,white],[white]);
  const plain = veteran(v.ownFactors);
  assert.equal(plans(v,prefs)[0].quality,plans(plain,prefs)[0].quality);
  const great = {...prefs,role:'great'};
  assert.equal(plans(v,great)[0].repeats[0].copies,3);
  assert.ok(plans(v,great)[0].quality > plans(plain,great)[0].quality);
});
test('Dirt thresholds, second line and G1 results',()=>{
  assert.deepEqual([0,1,3,4,7,10,18].map(dirtSteps),[0,1,1,2,3,4,4]);
  const v = veteran([pink(2,120),blue(1)],[pink(1,120)]);
  v.wins = [1,10,29,29,90];
  const dirt = {...prefs,role:'dirt'};
  const [p] = plans(v,dirt);
  assert.equal(p.g1,2);
  assert.equal(p.dirtWins,1);
  assert.equal(p.gain,20);
  assert.equal(plans(v,{...dirt,other:1})[0].gain,8);
  const inherited = veteran([blue(1)],[pink(3,120)]);
  assert.equal(plans(inherited,dirt).length,0);
  assert.equal(plans(inherited,{...dirt,browse:1})[0].dirt,3);
});
test('allocation can split or stack without double counting a veteran',()=>{
  const groups = [[{cost:1,benefit:5},{cost:2,benefit:9}],[{cost:1,benefit:3}]];
  assert.deepEqual(allocate(groups,2),[groups[0][1]]);
  assert.deepEqual(allocate(groups,3),[groups[0][1],groups[1][0]]);
});
test('missing uses differs from zero, popularity is capped and optional',()=>{
  const v = veteran([blue(1)]);
  assert.equal(uses(v),null);
  v.raw.succession_num = 0;
  assert.equal(uses(v),0);
  v.raw.succession_num = 50000;
  assert.equal(plans(v,prefs)[0].popularity,6);
  assert.equal(plans(v,{...prefs,ignoreUses:1})[0].popularity,0);
});
import {cleanupPool} from '../chunks/cleanup.js';
test('G1 affects report recommendations and duplicate or lower grade wins do not count',()=>{
  const v = veteran([blue(2)]);
  const before = plans(v,prefs)[0];
  v.wins = [10,10,11,1,90];
  const after = plans(v,prefs)[0];
  assert.equal(after.g1,2);
  assert.ok(after.perBook > before.perBook);
});
test('cleanup includes locked veterans and protects specialists',()=>{
  const weak = veteran([blue(1)]);
  const donor = veteran([pink(3,120)],[pink(3,120)]);
  weak.raw = {is_locked:1,succession_num:0};
  donor.raw = {is_locked:0,succession_num:200};
  const pool = cleanupPool([donor,weak]);
  assert.equal(pool.length,2);
  assert.equal(pool[0].v,weak);
  assert.ok(pool[0].locked);
  assert.ok(pool[1].ranks.dirt);
});
