import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,profile,whiteFit} from '../chunks/skill-fit.js';
import {plans} from '../chunks/tachyon.js';
const pace = profile({strategy:'pace',distance:'medium'});
const skill = baseId => ({baseId,stars:2,category:'skill'});
test('Pace priorities and zero-weight preferences use IDs even offline',()=>{
  for(const id of [201590,200490,210090]) assert.equal(evaluate(skill(id),pace).value,3.2);
  for(const id of [200450,210050,201380,202390,201030]) assert.equal(evaluate(skill(id),pace).value,0);
  assert.ok(evaluate(skill(202390),{style:210}).value>0);
});
test('mixed strategies lower skill points without changing race weights',()=>{
  const factors=[skill(201590),skill(201310),{baseId:100010,category:'race',stars:1}];
  const clean=whiteFit(factors,pace);
  const mixed=whiteFit([...factors,skill(201380),skill(202390)],pace);
  assert.ok(mixed.total<clean.total);
  assert.equal(mixed.penalty,0.14);
  assert.equal(whiteFit(Array(9).fill(skill(202390)),pace).penalty,0.35);
});
test('both requirements and either-distance conditions work',()=>{
  assert.ok(evaluate(skill(202430),pace).value>0);
  assert.equal(evaluate(skill(202430),{...pace,distance:340}).value,0);
  assert.equal(evaluate(skill(202430),{...pace,style:210}).value,0);
  for(const distance of [310,320]) assert.ok(evaluate(skill(202400),{distance}).value>0);
});
test('great-grandparents get no repeated white bonus for mismatched skills',()=>{
  const ownFactors=[skill(210050),skill(202390),skill(201590)];
  const v={ownFactors,activeFactors:ownFactors,lineage:{10:{factors:ownFactors},20:{factors:ownFactors}},wins:[],raw:{}};
  const [plan]=plans(v,{...pace,role:'great',browse:1});
  assert.deepEqual(plan.repeats.map(w=>w.f.baseId),[201590]);
  assert.equal(plan.repeats[0].copies,3);
});
