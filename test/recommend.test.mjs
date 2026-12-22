import test from 'node:test';import assert from 'node:assert/strict';import {recommend} from '../public/resume.js';
const k=(title,group,p={})=>recommend({title,group},p).key;
test('coding role gets Jake',()=>{assert.equal(k('Software Engineer','product'),'jake');assert.equal(k('Data Engineer I','finance'),'jake')});
test('coding role with contests gets AlgoUniversity',()=>{assert.equal(k('SDE Intern','startup',{achievements:'Rank 12'}),'algo');assert.equal(k('Junior Quant Researcher','finance',{coding:'leetcode.com/u/a'}),'algo')});
test('analyst, consulting and business roles get Harvard',()=>{assert.equal(k('Technology Analyst','finance'),'harvard');assert.equal(k('Associate Technology Consultant','product',{achievements:'x'}),'harvard');assert.equal(k('Product Management Intern','product'),'harvard')});
test('risky layouts are never suggested for portals',()=>{for(const t of ['Intern','Analyst','SDE','Trainee'])for(const g of ['product','finance','startup','mass'])assert.ok(!['deedy','awesome'].includes(k(t,g)))});
test('vague and management titles',()=>{assert.equal(recommend({title:'Intern',group:'finance',skills:['Python','SQL','Linux']},{}).key,'jake');assert.equal(k('IN_Bosch_Graduate Management Traninee_Engineering','product',{coding:'x.com'}),'harvard');assert.equal(k('Systems Engr I','product',{coding:'x.com'}),'algo')});
