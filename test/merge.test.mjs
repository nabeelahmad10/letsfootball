import test from 'node:test';import assert from 'node:assert/strict';import {merge} from '../src/merge.mjs';
const L={health:{a:{name:'A',lastOk:'2026-12-22T01:00:00Z'},b:{name:'B',lastOk:'2026-12-22T05:00:00Z'}},jobs:{a1:{id:'a1',src:'a'},b1:{id:'b1',src:'b'}},skipped:{},closed:{b2:{id:'b2'}}};
const R={health:[{key:'a',name:'A',lastOk:'2026-12-22T04:00:00Z'},{key:'b',name:'B',ok:false,lastOk:null}],jobs:[{id:'a2',src:'a'}],skipped:{},closed:{a1:{id:'a1'},b1:{id:'b1'}}};
test('each company comes from the newer copy, and an open job is never shown as closed',()=>{const m=merge(L,R);assert.deepEqual(m.jobs.map(j=>j.id).sort(),['a2','b1']);assert.deepEqual(Object.keys(m.closed).sort(),['a1','b2']);assert.equal(m.health.length,2)});
test('works with no internet',()=>assert.deepEqual(merge(L,null).jobs.map(j=>j.id),['a1','b1']));
