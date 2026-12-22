import test from 'node:test';import assert from 'node:assert/strict';import {normalise,safeUrl,tips,TEMPLATES} from '../public/resume.js';
test('old profile notes are kept',()=>{const p=normalise({skills:['Java'],projects:'Built a bot',cgpa:8});assert.equal(p.projects[0].bullets,'Built a bot');assert.equal(p.cgpa,8);assert.equal(p.template,'jake')});
test('links are safe',()=>{assert.equal(safeUrl('github.com/a'),'https://github.com/a');assert.equal(safeUrl('javascript:alert(1)'),null);assert.equal(safeUrl(''),null)});
test('tips spot weak points',()=>{const t=tips(normalise({projects:[{name:'A',bullets:'I made an app'}]})).join(' ');for(const w of ['email','2 projects','real numbers','action'])assert.match(t,new RegExp(w))});
test('every template explains itself',()=>{for(const t of Object.values(TEMPLATES))for(const k of ['name','best','good','care','ats','by'])assert.ok(t[k])});
