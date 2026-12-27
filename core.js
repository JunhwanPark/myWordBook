export const KEY = 'mywordbook.v1';
const rows = [
 ['缓解','huǎnjiě','완화하다, 누그러뜨리다'],['招儿','zhāor','방법, 수'],
 ['繁荣','fánróng','번영하다, 번창하다'],['体现','tǐxiàn','드러내다, 반영하다'],
 ['拥挤','yōngjǐ','붐비다, 비좁다'],['家常','jiācháng','집안의 일상'],
 ['面积','miànjī','면적, 넓이'],['宽','kuān','넓다'],['主观','zhǔguān','주관적이다'],
 ['扩大','kuòdà','확대하다, 넓히다'],['根治','gēnzhì','근본적으로 치료하다, 뿌리 뽑다'],['不妨','bùfáng','~해 보는 것도 좋다']
];
export function shanghaiDate(now = new Date()) {
 const p = new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
 const get = type => p.find(v=>v.type===type).value;
 return `${get('year')}-${get('month')}-${get('day')}`;
}
export function initialState() {
 return {version:1,words:rows.map(([hanzi,pinyin,meaning],i)=>({id:`sample-${i+1}`,hanzi,pinyin,meaning,lessonDate:null})),daily:{},history:[]};
}
export function dailyIds(state, date) {
 if (Object.hasOwn(state.daily,date)) return state.daily[date];
 let seed = [...date].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,0);
 const ids=state.words.map(w=>w.id).sort();
 for(let i=ids.length-1;i>0;i--) {
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const j=seed%(i+1); [ids[i],ids[j]]=[ids[j],ids[i]];
 }
 return state.daily[date]=ids.slice(0,5);
}
export const normalize = value => value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s/g,'');
export function searchWords(words, query) {
 const q=normalize(query);
 return words.filter(w=>[w.hanzi,w.pinyin,w.meaning].some(v=>normalize(v).includes(q)));
}
export function latestResult(state,id) {return state.history.findLast(h=>h.wordId===id)?.result;}
export function record(state, wordId, result, mode, date=shanghaiDate()) {
 state.history.push({wordId,result,mode,date,at:new Date().toISOString()});
}
