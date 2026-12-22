import test from 'node:test';import assert from 'node:assert/strict';import {findSkills,findCgpa,score} from '../public/match.js';
test('finds skills',()=>assert.deepEqual(findSkills('Strong in C, C++, Java and SQL. Data structures.').sort(),['C','C++','Data structures and algorithms','Java','SQL'].sort()));
test('no false skills',()=>assert.deepEqual(findSkills('JavaScript developer who excels, will go far. Series C startup. React to change. Spring 2027. We trust swift action.'),['JavaScript']));
test('cgpa',()=>{assert.equal(findCgpa('Minimum CGPA of 7.5 required'),7.5);assert.equal(findCgpa('8 CGPA and above'),8);assert.equal(findCgpa('GPA 3.5/4'),null);assert.equal(findCgpa('10 years'),null)});
const now=new Date().toISOString().slice(0,10),j={skills:['Java','SQL','AWS','Git'],level:'confirmed',posted:now,cgpa:7};
test('scores',()=>{assert.equal(score(j,{skills:[]}),null);let s=score(j,{skills:['Java','SQL','Git'],cgpa:8});assert.equal(s.pct,75);assert.equal(s.chance,'High');assert.deepEqual(s.miss,['AWS']);
 assert.equal(score(j,{skills:['Java','SQL','Git'],cgpa:6}).chance,'Low');assert.equal(score({...j,level:'check'},{skills:j.skills}).chance,'Medium');assert.equal(score({...j,skills:['Java']},{skills:['Java']}).chance,null)});
