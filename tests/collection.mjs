import test from 'node:test';
import assert from 'node:assert/strict';
import {coverage,focus} from '../chunks/collection.js';

function sample(cardId,stars=2,extra=0) {
  const mainPink = {baseId:310,stars,category:'pink'};
  const mainBlue = {baseId:10,stars:2,category:'blue'};
  const ownFactors = [mainPink,mainBlue,{baseId:cardId*10,category:'green',stars:1}];
  const inherited = extra ? [{...mainPink,stars:extra}] : [];
  return {cardId,baseCharacterId:Math.floor(cardId/100),raw:{},mainPink,mainBlue,ownFactors,
    activeFactors:[...ownFactors,...inherited],ownMetrics:{whiteCount:10},
    wins:Array.from({length:18},(_,i)=>10+i),lineage:{10:{factors:inherited},20:{factors:[]}}};
}
test('counts duplicate outfits once for breadth and separates own and line stars',()=>{
  const [row] = coverage([sample(105101,2,2),sample(105102,3)]);
  assert.equal(row.breadth,1);
  assert.equal(row.strong.length,1);
  assert.equal(row.level,'Gap');
});
test('future line counts own pinks only and excludes all target outfits',()=>{
  const v = [sample(105102,3),sample(101401,2,2),sample(100601,3,2)];
  const goal = focus(v,310).goals.find(g=>g.card===105101);
  assert.equal(goal.stars,5);
  assert.equal(goal.seen,0);
  assert.ok(goal.parents.every(p=>p.baseCharacterId!==1051));
});
test('four independent characters, six edges and missing affinity fallback',()=>{
  const v = [100101,100102,100201,100301,100401].map(id=>sample(id));
  const {loops,general} = focus(v,310);
  assert.equal(general,false);
  assert.equal(loops.length,1);
  assert.equal(loops[0].wins,18);
  assert.equal(loops[0].base,null);
  assert.equal(new Set(loops[0].group.map(p=>p.baseCharacterId)).size,4);
  assert.equal(focus(v.slice(0,4),310).loops.length,0);
});
test('available exact outfit with missing green is not a ready unique',()=>{
  const v = sample(105101);
  v.ownFactors.pop();
  assert.equal(focus([v],310).goals.find(g=>g.card===105101).match,undefined);
});
