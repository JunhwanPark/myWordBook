import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState,shanghaiDate,dailyIds,searchWords,record,latestResult} from '../core.js';
test('Shanghai midnight boundary',()=>{
 assert.equal(shanghaiDate(new Date('2026-12-26T15:59:59Z')),'2026-12-26');
 assert.equal(shanghaiDate(new Date('2026-12-26T16:00:00Z')),'2026-12-27');
});
test('daily selection stays fixed after additions, reviews, serialization',()=>{
 const state=initialState();const ids=[...dailyIds(state,'2026-12-27')];
 assert.equal(ids.length,5);assert.equal(new Set(ids).size,5);
 state.words.push({id:'new',hanzi:'新',pinyin:'xīn',meaning:'새롭다'});
 ids.forEach(id=>record(state,id,'remember','daily'));
 assert.deepEqual(dailyIds(JSON.parse(JSON.stringify(state)),'2026-12-27'),ids);
 assert.deepEqual(dailyIds(initialState(),'2026-12-27'),ids);
});
test('small and empty collections are stable',()=>{
 const state=initialState();state.words=state.words.slice(0,3);
 assert.equal(dailyIds(state,'2026-12-27').length,3);
 state.words=[];assert.deepEqual(dailyIds(state,'2026-12-28'),[]);
 state.words=initialState().words;assert.deepEqual(dailyIds(state,'2026-12-28'),[]);
});
test('Chinese, Korean and toneless pinyin find same word',()=>{
 for(const query of ['완화','缓解','huanjie','HUǍNJIĚ'])assert.deepEqual(searchWords(initialState().words,query).map(w=>w.id),['sample-1']);
});
test('free review records results without changing daily order',()=>{
 const state=initialState();const ids=[...dailyIds(state,'2026-12-27')];
 record(state,'sample-1','again','free');assert.equal(latestResult(state,'sample-1'),'again');
 record(state,'sample-1','remember','free');assert.equal(latestResult(state,'sample-1'),'remember');
 assert.deepEqual(state.daily['2026-12-27'],ids);assert.equal(state.history.length,2);
});
