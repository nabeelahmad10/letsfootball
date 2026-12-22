import test from 'node:test';import assert from 'node:assert/strict';import {close,tidy} from '../src/collect.mjs';
const j={id:'a:1',company:'A',title:'Intern',firstSeen:'2026-12-01T00:00:00Z'};
test('a closed job is remembered, then forgotten after 60 days',()=>{const c={};close(c,j,'2026-12-20T00:00:00Z');assert.equal(tidy(c,{},Date.parse('2026-12-25'))['a:1'].title,'Intern');assert.deepEqual(tidy(c,{},Date.parse('2027-03-01')),{})});
test('a job that comes back is not shown as closed',()=>{const c={};close(c,j,'2026-12-20T00:00:00Z');assert.deepEqual(tidy(c,{'a:1':j},Date.parse('2026-12-21')),{})});
